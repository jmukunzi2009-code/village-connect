import Link from 'next/link';
import {
  Activity, ArrowRight, ArrowUpRight, Building2, CalendarDays, Clapperboard, ClipboardList, Layers, PenLine, ShieldCheck, Sparkles, Users, UserPlus,
} from 'lucide-react';

const cards = [
  { key: 'active_members', label: 'Active members', detail: 'Accounts able to participate', icon: Users, tone: 'green' },
  { key: 'pending_invitations', label: 'Pending invitations', detail: 'Waiting for first sign-in', icon: UserPlus, tone: 'orange' },
  { key: 'departments', label: 'Active departments', detail: 'Visible to the community', icon: ClipboardList, tone: 'gold' },
  { key: 'posts_this_week', label: 'Posts this week', detail: 'Published in the last seven days', icon: Activity, tone: 'blue' },
];

const tones = {
  green: 'bg-[#edf5ef] text-[#3d7552]',
  orange: 'bg-[#fff3e7] text-[#d47c2e]',
  gold: 'bg-[#fbf6e5] text-[#9b7a24]',
  blue: 'bg-[#edf3f8] text-[#55758f]',
};

const quickActions = [
  { href: '/admin/students', label: 'Manage students', hint: 'Invitations & access', icon: UserPlus, gradient: 'from-[#498160] to-[#2f6046]' },
  { href: '/admin/departments', label: 'Departments', hint: 'Create, edit or remove', icon: Layers, gradient: 'from-[#b8893f] to-[#8f6828]' },
  { href: '/admin/department-access', label: 'Department access', hint: 'Assign publishers', icon: Building2, gradient: 'from-[#4b6f8c] to-[#33526b]' },
  { href: '/reels', label: 'Community reels', hint: 'Moments in motion', icon: Clapperboard, gradient: 'from-[#c2703a] to-[#9c5122]' },
];

function activityLabel(item) {
  const action = item.action.replaceAll('_', ' ');
  const resource = item.resource.replaceAll('_', ' ');
  return `${action} · ${resource}`;
}

export default function AdminDashboard({ summary, weeklyPosts, activity, adminName }) {
  const chart = { width: 720, height: 280, left: 48, right: 20, top: 24, bottom: 56 };
  const plotWidth = chart.width - chart.left - chart.right;
  const plotHeight = chart.height - chart.top - chart.bottom;
  const maxPosts = Math.max(4, ...weeklyPosts.map((item) => Number(item.posts)));
  const hasPostActivity = weeklyPosts.some((item) => Number(item.posts) > 0);
  const yMax = Math.ceil(maxPosts / 4) * 4;
  const yTicks = Array.from({ length: 5 }, (_, index) => (yMax / 4) * index);
  const barWidth = weeklyPosts.length ? Math.min(48, (plotWidth / weeklyPosts.length) * 0.44) : 0;

  return (
    <div className="min-h-screen bg-[#f5f7f3] px-5 py-7 sm:px-8 sm:py-9 lg:px-14 lg:py-12 xl:px-16">
      <div className="mx-auto max-w-[1600px]">
        <header className="admin-enter relative isolate overflow-hidden rounded-[2rem] bg-[#173c2b] px-6 py-8 text-white shadow-[0_28px_70px_rgba(23,60,43,0.18)] sm:px-9 sm:py-10 lg:px-12 lg:py-12">
          <div className="pointer-events-none absolute -right-24 -top-32 -z-10 h-[28rem] w-[28rem] rounded-full border border-white/[0.09]" aria-hidden="true" />
          <div className="pointer-events-none absolute -right-10 -top-20 -z-10 h-[22rem] w-[22rem] rounded-full border border-white/[0.09]" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-36 right-1/4 -z-10 h-80 w-80 rounded-full bg-[#d8b040]/15 blur-[90px]" aria-hidden="true" />
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_12%_0%,rgba(106,157,120,0.24),transparent_48%)]" aria-hidden="true" />

          <div className="relative grid items-end gap-8 xl:grid-cols-[minmax(0,1fr)_300px]">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.17em] text-white/85">
                  <ShieldCheck size={14} className="text-[#f4c27e]" aria-hidden="true" />
                  VillageConnect administration
                </span>
                <span className="inline-flex items-center gap-2 rounded-full bg-[#d8b040]/15 px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#ffce85]">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#8dd09f]" />
                  Connected to Neon
                </span>
              </div>
              <h1 className="mt-7 font-serif text-4xl leading-[1.04] tracking-tight text-white sm:text-5xl lg:text-[3.6rem]">
                Welcome back{adminName ? `, ${adminName.split(' ')[0]}` : ''}.
                <span className="mt-1 block italic text-[#f4c27e]">Your community is growing.</span>
              </h1>
              <p className="mt-5 max-w-2xl text-sm leading-7 text-white/75 sm:text-base">
                A thoughtful view of member access and the moments bringing your village together.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/admin/students"
                  className="group inline-flex min-h-12 items-center justify-center gap-2.5 rounded-xl bg-[#f4c27e] px-5 py-3 text-sm font-semibold text-[#173c2b] shadow-[0_8px_24px_rgba(0,0,0,0.16)] transition duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_12px_28px_rgba(0,0,0,0.2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <UserPlus size={17} /> Invite a student
                  <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                </Link>
                <Link
                  href="/feed"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/[0.06] px-5 py-3 text-sm font-semibold text-white transition hover:border-white/50 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  View community
                </Link>
                <Link
                  href="/create"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/[0.06] px-5 py-3 text-sm font-semibold text-white transition hover:border-white/50 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <PenLine size={16} /> Create a post
                </Link>
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/[0.08] p-5 backdrop-blur-md sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">Community snapshot</p>
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#f4c27e]/15 text-[#f4c27e]">
                  <Sparkles size={19} aria-hidden="true" />
                </span>
              </div>
              <p className="mt-5 text-4xl font-semibold tracking-tight text-white">
                {Number(summary.active_members).toLocaleString()}
              </p>
              <p className="mt-1 text-sm text-white/65">active members in your village</p>
              <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/15 pt-4">
                <span className="text-xs text-white/65">Invitations waiting</span>
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold text-[#ffce85]">
                  {Number(summary.pending_invitations).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </header>

        <section aria-label="Community overview" className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map(({ key, label, detail, icon: Icon, tone }, index) => (
            <article
              key={key}
              className="admin-enter group relative isolate overflow-hidden rounded-2xl border border-[#e8ede7] bg-white p-5 shadow-[0_8px_28px_rgba(29,48,35,0.04)] transition duration-300 hover:-translate-y-1 hover:border-[#d3dfd3] hover:shadow-[0_18px_38px_rgba(29,48,35,0.09)] sm:p-6"
              style={{ '--admin-delay': `${(index + 1) * 75}ms` }}
            >
              <div className="pointer-events-none absolute -right-10 -top-10 -z-10 h-28 w-28 rounded-full bg-[#498160]/[0.035] transition duration-500 group-hover:scale-150 group-hover:bg-[#498160]/[0.07]" aria-hidden="true" />
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-[#68746b]">{label}</p>
                <span className={`grid h-11 w-11 place-items-center rounded-2xl ${tones[tone]} transition duration-300 group-hover:rotate-[-5deg] group-hover:scale-105`}>
                  <Icon size={20} strokeWidth={1.9} />
                </span>
              </div>
              <p className="mt-5 text-4xl font-semibold tracking-[-0.04em] text-[#202923]">
                {Number(summary[key]).toLocaleString()}
              </p>
              <p className="mt-1.5 text-xs leading-5 text-[#8a948c]">{detail}</p>
            </article>
          ))}
        </section>

        <section aria-label="Quick actions" className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {quickActions.map(({ href, label, hint, icon: Icon, gradient }, index) => (
            <Link
              key={href}
              href={href}
              className={`admin-enter group relative isolate overflow-hidden rounded-2xl bg-gradient-to-br ${gradient} p-5 text-white shadow-[0_10px_30px_rgba(29,48,35,0.12)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(29,48,35,0.2)]`}
              style={{ '--admin-delay': `${(index + 1) * 60}ms` }}
            >
              <span className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-white/10 transition duration-500 group-hover:scale-150" aria-hidden="true" />
              <span className="pointer-events-none absolute -bottom-10 -left-6 h-24 w-24 rounded-full bg-black/10 blur-xl" aria-hidden="true" />
              <span className="relative grid h-11 w-11 place-items-center rounded-xl bg-white/15 backdrop-blur-sm">
                <Icon size={20} strokeWidth={1.9} />
              </span>
              <p className="relative mt-5 text-base font-semibold tracking-tight">{label}</p>
              <p className="relative mt-1 text-xs text-white/75">{hint}</p>
              <ArrowUpRight size={17} className="absolute right-5 top-5 text-white/60 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
            </Link>
          ))}
        </section>

        <div className="mt-7 grid min-w-0 items-stretch gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.9fr)]">
          <section className="min-w-0 rounded-3xl border border-[#e8ede7] bg-white p-5 shadow-[0_8px_28px_rgba(29,48,35,0.04)] sm:p-7 lg:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#bd873b]">The village, in motion</p>
                <h2 className="mt-2 text-xl font-semibold tracking-tight text-[#202923] sm:text-2xl">Community activity</h2>
                <p className="mt-1.5 text-sm text-[#7a857c]">Posts shared over the last six weeks</p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#e8ede7] bg-[#f7f9f6] px-3 py-2 text-xs font-semibold text-[#498160]">
                <CalendarDays size={15} aria-hidden="true" /> Six weeks
              </span>
            </div>
            {weeklyPosts.length > 0 && hasPostActivity ? (
              <div className="mt-6 overflow-hidden rounded-2xl border border-[#edf1eb] bg-[linear-gradient(180deg,#fbfcfa_0%,#f7faf6_100%)] px-2 py-4 sm:px-4 sm:py-5">
                <svg
                  viewBox={`0 0 ${chart.width} ${chart.height}`}
                  role="img"
                  aria-label={`Weekly post volume for the last six weeks. ${weeklyPosts.map((item) => `${item.week}: ${item.posts} posts`).join('; ')}`}
                  className="h-auto w-full"
                >
                  <defs>
                    <linearGradient id="weeklyPostBar" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#79a889" />
                      <stop offset="100%" stopColor="#498160" />
                    </linearGradient>
                  </defs>
                  {yTicks.map((tick) => {
                    const y = chart.top + plotHeight - (tick / yMax) * plotHeight;
                    return (
                      <g key={tick}>
                        <line x1={chart.left} x2={chart.width - chart.right} y1={y} y2={y} stroke="#e8ede8" strokeDasharray={tick === 0 ? undefined : '4 6'} />
                        <text x={chart.left - 12} y={y + 4} textAnchor="end" fill="#9aa39b" fontSize="11">{tick}</text>
                      </g>
                    );
                  })}
                  {weeklyPosts.map((item, index) => {
                    const value = Number(item.posts);
                    const step = plotWidth / weeklyPosts.length;
                    const barHeight = Math.max(value ? 5 : 2, (value / yMax) * plotHeight);
                    const x = chart.left + step * index + (step - barWidth) / 2;
                    const y = chart.top + plotHeight - barHeight;
                    const center = x + barWidth / 2;
                    return (
                      <g key={item.week}>
                        <rect
                          x={x}
                          y={y}
                          width={barWidth}
                          height={barHeight}
                          rx="10"
                          fill="url(#weeklyPostBar)"
                          className="admin-chart-bar"
                          style={{ '--admin-delay': `${index * 90}ms` }}
                        />
                        <text x={center} y={Math.max(chart.top + 13, y - 9)} textAnchor="middle" fill="#405a48" fontSize="12" fontWeight="600">{value}</text>
                        <text x={center} y={chart.height - 20} textAnchor="middle" fill="#8a948c" fontSize="11">{item.week}</text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            ) : (
              <div className="mt-6 flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#dfe8df] bg-[#fbfcfa] px-5 py-8 text-center">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[#edf5ef] text-[#498160]"><Activity size={23} aria-hidden="true" /></span>
                <p className="mt-4 font-semibold text-[#354139]">Your community story starts here</p>
                <p className="mt-2 max-w-sm text-sm leading-6 text-[#8a948c]">Weekly post activity will appear here as the community starts sharing.</p>
                {weeklyPosts.length > 0 && (
                  <div className="mt-6 flex w-full max-w-md justify-between gap-2 border-t border-[#e8ede8] pt-4">
                    {weeklyPosts.map((item) => (
                      <span key={item.week} className="text-[10px] font-medium text-[#8a948c] sm:text-xs">{item.week}</span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

          <section className="min-w-0 rounded-3xl border border-[#e8ede7] bg-white p-5 shadow-[0_8px_28px_rgba(29,48,35,0.04)] sm:p-7 lg:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#bd873b]">Keeping things on track</p>
                <h2 className="mt-2 text-xl font-semibold tracking-tight text-[#202923]">Recent activity</h2>
                <p className="mt-1.5 text-sm text-[#7a857c]">The latest changes in your workspace</p>
              </div>
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#fff3e7] text-[#d47c2e]">
                <Activity size={20} aria-hidden="true" />
              </span>
            </div>
            {activity.length ? (
              <ul className="mt-6">
                {activity.map((item, index) => (
                  <li key={`${item.action}-${item.created_at}-${index}`} className="admin-enter flex gap-3.5 border-l border-[#e7ede5] py-3 first:pt-1 last:border-transparent" style={{ '--admin-delay': `${(index + 2) * 65}ms` }}>
                    <span className="-ml-[5px] mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full border-2 border-white bg-[#77a484] shadow-[0_0_0_1px_#b8d2bd]" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold capitalize text-[#354139]">{activityLabel(item)}</p>
                      <p className="mt-1.5 text-xs text-[#8a948c]">
                        {new Date(item.created_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                      </p>
                    </div>
                    <ArrowUpRight size={15} className="mt-1 shrink-0 text-[#9ba49d]" aria-hidden="true" />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-6 flex min-h-[250px] flex-col items-center justify-center rounded-2xl bg-[#f7f9f6] px-5 py-10 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-[#498160] shadow-sm"><ShieldCheck size={21} aria-hidden="true" /></span>
                <p className="mt-4 font-semibold text-[#4c5a50]">All quiet for now</p>
                <p className="mt-1 max-w-xs text-sm leading-6 text-[#8a948c]">Administrative updates will appear here as your team works.</p>
              </div>
            )}
          </section>
        </div>

        <section className="admin-enter relative isolate mt-7 overflow-hidden rounded-3xl border border-[#e3eae1] bg-white p-6 shadow-[0_8px_28px_rgba(29,48,35,0.04)] sm:p-8">
          <div className="pointer-events-none absolute -right-16 -top-20 -z-10 h-64 w-64 rounded-full bg-[#edf5ef] blur-3xl" aria-hidden="true" />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#edf5ef] text-[#3d7552]">
                <Users size={24} aria-hidden="true" />
              </span>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#bd873b]">A warm welcome starts here</p>
                <h2 className="mt-2 text-xl font-semibold tracking-tight text-[#202923] sm:text-2xl">Make room for one more.</h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-[#7a857c]">Invite approved students to join the community. Every account is checked before members can sign in.</p>
              </div>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/admin/department-access" className="group inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#498160] px-5 py-3 text-sm font-semibold text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-[#3a6b4e] hover:shadow-md">
                <Building2 size={16} /> Assign department publishers <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
              </Link>
              <Link href="/admin/students" className="group inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl border border-[#dce7dc] bg-white px-5 py-3 text-sm font-semibold text-[#326447] shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[#326447] hover:bg-[#f5f9f5] hover:shadow-md">
                Manage invitations <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
