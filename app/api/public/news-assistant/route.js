import { query } from '@/lib/db/db';

// A lightweight, dependency-free news assistant.
// It answers simple questions about village news (upcoming and recent events,
// public announcements, and active department advertisements) by scoring the
// question against a small corpus built from public data. No external model or
// API key is required.

const STOPWORDS = new Set([
  'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'any', 'can', 'her', 'his', 'him',
  'she', 'was', 'were', 'will', 'with', 'this', 'that', 'these', 'those', 'from', 'they',
  'them', 'then', 'when', 'what', 'where', 'which', 'who', 'why', 'how', 'about', 'tell',
  'give', 'show', 'there', 'here', 'have', 'has', 'had', 'does', 'did', 'doing', 'into',
  'out', 'our', 'your', 'their', 'its', 'been', 'being', 'just', 'some', 'more', 'most',
  'please', 'know', 'want', 'like', 'would', 'should', 'could', 'village', 'villageconnect',
]);

const EVENT_HINTS = ['event', 'events', 'happening', 'upcoming', 'next', 'schedule', 'calendar', 'happens', 'coming'];
const AD_HINTS = ['advert', 'advertisement', 'advertising', 'offer', 'offering', 'product', 'products', 'service', 'services', 'price', 'buy', 'sale', 'market', 'shop'];
const ANNOUNCE_HINTS = ['announce', 'announcement', 'announcements', 'notice', 'news', 'update', 'updates'];

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOPWORDS.has(word));
}

function formatDate(value) {
  if (!value) return '';
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function formatTime(value) {
  if (!value) return '';
  const [hourPart, minutePart] = String(value).split(':');
  const hour = Number(hourPart);
  if (!Number.isFinite(hour)) return '';
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${minutePart || '00'} ${suffix}`;
}

function scoreItem(questionTokens, haystack) {
  const tokens = tokenize(haystack);
  if (!tokens.length) return 0;
  const pool = new Set(tokens);
  let score = 0;
  for (const token of questionTokens) {
    if (pool.has(token)) score += 2;
    else if ([...pool].some((word) => word.startsWith(token) || token.startsWith(word))) score += 1;
  }
  return score;
}

function eventAnswer(event) {
  const date = formatDate(event.date);
  const time = formatTime(event.time);
  const detail = [date, time].filter(Boolean).join(' at ');
  const where = event.location ? ` at ${event.location}` : '';
  return `${event.title} is coming up on ${detail}${where}${event.description ? `.\n\n${String(event.description).slice(0, 240)}` : '.'}`;
}

function announcementAnswer(announcement) {
  return `${announcement.title}\n\n${String(announcement.content || '').slice(0, 320)}`;
}

function promotionAnswer(promotion) {
  const who = promotion.department_name ? ` from ${promotion.department_name}` : '';
  const price = promotion.price_label ? ` (${promotion.price_label})` : '';
  return `${promotion.title}${who}${price}\n\n${String(promotion.description || '').slice(0, 300)}`;
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const question = typeof body?.question === 'string' ? body.question.trim().slice(0, 400) : '';
  if (question.length < 2) {
    return Response.json({ error: 'Ask a question about village news.' }, { status: 400 });
  }

  try {
    const [events, announcements, promotions] = await Promise.all([
      query(`
        SELECT title, description, date, time, location, status
        FROM events
        WHERE visibility IN ('public', 'all', 'members_only')
          AND status IN ('upcoming', 'ongoing', 'completed')
        ORDER BY ABS(EXTRACT(EPOCH FROM (date - CURRENT_DATE))) ASC
        LIMIT 30
      `),
      query(`
        SELECT title, content, published_at
        FROM announcements
        WHERE status = 'published' AND visibility = 'public'
          AND (expires_at IS NULL OR expires_at > NOW())
        ORDER BY COALESCE(published_at, created_at) DESC
        LIMIT 15
      `),
      query(`
        SELECT dp.title, dp.description, dp.kind, dp.price_label, d.name AS department_name
        FROM department_promotions dp
        JOIN departments d ON dp.department_id = d.id
        WHERE dp.status = 'active' AND d.status = 'active'
        ORDER BY dp.created_at DESC
        LIMIT 15
      `),
    ]);

    const eventRows = events.rows;
    const announcementRows = announcements.rows;
    const promotionRows = promotions.rows;

    const upcoming = eventRows
      .filter((event) => event.status === 'upcoming' || event.status === 'ongoing')
      .sort((a, b) => new Date(a.date) - new Date(b.date));

    const normalized = question.toLowerCase();
    const lower = tokenize(question);

    // Quick intents for broad questions.
    const wantsEvents = EVENT_HINTS.some((hint) => normalized.includes(hint));
    const wantsAds = AD_HINTS.some((hint) => normalized.includes(hint));
    const wantsAnnouncements = ANNOUNCE_HINTS.some((hint) => normalized.includes(hint));

    const candidates = [
      ...eventRows.map((event) => ({
        kind: 'event',
        title: event.title,
        text: `${event.title} ${event.location || ''} ${event.description || ''} ${formatDate(event.date)}`,
        answer: () => eventAnswer(event),
        weight: 0,
      })),
      ...announcementRows.map((announcement) => ({
        kind: 'announcement',
        title: announcement.title,
        text: `${announcement.title} ${announcement.content || ''}`,
        answer: () => announcementAnswer(announcement),
        weight: 0,
      })),
      ...promotionRows.map((promotion) => ({
        kind: 'promotion',
        title: promotion.title,
        text: `${promotion.title} ${promotion.description || ''} ${promotion.department_name || ''} ${promotion.price_label || ''}`,
        answer: () => promotionAnswer(promotion),
        weight: 0,
      })),
    ];

    for (const candidate of candidates) {
      candidate.weight = scoreItem(lower, candidate.text);
      if (wantsEvents && candidate.kind === 'event') candidate.weight += 2;
      if (wantsAds && candidate.kind === 'promotion') candidate.weight += 2;
      if (wantsAnnouncements && candidate.kind === 'announcement') candidate.weight += 2;
    }

    candidates.sort((a, b) => b.weight - a.weight);
    const best = candidates[0];

    let answer;
    if (best && best.weight >= 3) {
      answer = best.answer();
    } else if (wantsAds && promotionRows.length) {
      answer = `Here is what the village is advertising right now:\n\n${promotionRows.slice(0, 3).map((promotion) => {
        const price = promotion.price_label ? ` — ${promotion.price_label}` : '';
        const who = promotion.department_name ? ` (${promotion.department_name})` : '';
        return `• ${promotion.title}${who}${price}`;
      }).join('\n')}`;
    } else if (upcoming.length) {
      answer = `Here is what is coming up in the village:\n\n${upcoming.slice(0, 3).map((event) => {
        const when = [formatDate(event.date), formatTime(event.time)].filter(Boolean).join(' at ');
        const where = event.location ? ` · ${event.location}` : '';
        return `• ${event.title} — ${when}${where}`;
      }).join('\n')}`;
    } else if (announcementRows.length) {
      answer = `${announcementRows[0].title}\n\n${String(announcementRows[0].content || '').slice(0, 320)}`;
    } else if (promotionRows.length) {
      answer = `${promotionRows[0].title}\n\n${String(promotionRows[0].description || '').slice(0, 300)}`;
    } else {
      answer = 'I do not have village news to share just yet. Check back soon — events, announcements, and advertisements will appear here.';
    }

    return Response.json({ success: true, data: { answer, topic: best?.weight >= 3 ? best.kind : 'overview' } });
  } catch (error) {
    console.error('News assistant failed:', error);
    return Response.json({ error: 'The assistant is unavailable right now. Please try again.' }, { status: 500 });
  }
}
