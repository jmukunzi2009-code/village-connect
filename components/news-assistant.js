'use client';

import { useEffect, useRef, useState } from 'react';
import { LoaderCircle, Send, Sparkles, X } from 'lucide-react';

const SUGGESTIONS = [
  'What is happening this week?',
  'Any upcoming events?',
  'What are departments advertising?',
  'Latest village news?',
];

function AssistantMark({ className = 'h-6 w-6' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <path d="M12 3v3M12 18v3M4.2 7.2l2.1 2.1M17.7 14.7l2.1 2.1M3 12h3M18 12h3M4.2 16.8l2.1-2.1M17.7 9.3l2.1-2.1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="12" cy="12" r="3.4" fill="currentColor" />
    </svg>
  );
}

export default function NewsAssistant() {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hi! I am the VillageConnect news assistant. Ask me about upcoming events, announcements, or what departments are advertising.',
    },
  ]);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, open]);

  async function ask(rawQuestion) {
    const value = (rawQuestion ?? question).trim();
    if (!value || busy) return;
    setMessages((current) => [...current, { id: `u-${Date.now()}`, role: 'user', text: value }]);
    setQuestion('');
    setBusy(true);
    try {
      const response = await fetch('/api/public/news-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: value }),
      });
      const payload = await response.json();
      const answer = response.ok && payload.success
        ? payload.data.answer
        : payload.error || 'Sorry, I could not find an answer right now.';
      setMessages((current) => [...current, { id: `a-${Date.now()}`, role: 'assistant', text: answer }]);
    } catch {
      setMessages((current) => [...current, { id: `e-${Date.now()}`, role: 'assistant', text: 'The assistant is unavailable right now. Please try again in a moment.' }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-[60] flex flex-col items-end gap-3 sm:bottom-7 sm:right-7">
      {open && (
        <div className="animate-fade-in flex h-[min(70vh,540px)] w-[min(92vw,380px)] flex-col overflow-hidden rounded-3xl border border-[#e2e9e2] bg-white shadow-[0_28px_70px_rgba(20,48,32,0.28)] dark:border-[#27332c] dark:bg-[#111815]">
          <header className="relative isolate overflow-hidden bg-[#173c2b] px-4 py-3.5 text-white">
            <div className="pointer-events-none absolute -right-8 -top-10 -z-10 h-28 w-28 rounded-full bg-[#f4a052]/25 blur-2xl" aria-hidden="true" />
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/12 text-[#f4c27e]">
                <AssistantMark className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold leading-5">Village news assistant</p>
                <p className="text-[11px] text-white/70">Ask about events, news &amp; adverts</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close assistant"
                className="grid h-8 w-8 place-items-center rounded-lg text-white/80 transition hover:bg-white/15 hover:text-white">
                <X size={17} />
              </button>
            </div>
          </header>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-[#f7faf7] px-4 py-4 dark:bg-[#0e1512]">
            {messages.map((message) => (
              <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <p className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm leading-6 ${
                  message.role === 'user'
                    ? 'rounded-br-md bg-[#498160] text-white'
                    : 'rounded-bl-md border border-[#e5ebe4] bg-white text-[#354139] dark:border-[#27332c] dark:bg-[#151d19] dark:text-[#dfe8e1]'
                }`}>
                  {message.text}
                </p>
              </div>
            ))}
            {busy && (
              <div className="flex justify-start">
                <p className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md border border-[#e5ebe4] bg-white px-3.5 py-2.5 text-sm text-[#77827a] dark:border-[#27332c] dark:bg-[#151d19] dark:text-[#8fa096]">
                  <LoaderCircle size={15} className="animate-spin" /> Checking the village news…
                </p>
              </div>
            )}
          </div>

          <div className="border-t border-[#edf0ed] bg-white px-3 pb-3 pt-2.5 dark:border-[#27332c] dark:bg-[#111815]">
            <div className="mb-2 flex gap-2 overflow-x-auto pb-1 hide-scrollbar">
              {SUGGESTIONS.map((suggestion) => (
                <button key={suggestion} type="button" onClick={() => ask(suggestion)} disabled={busy}
                  className="shrink-0 rounded-full border border-[#e1e8e0] bg-[#f7faf7] px-3 py-1.5 text-[11px] font-medium text-[#526258] transition hover:border-[#cbdacb] hover:bg-white disabled:opacity-50 dark:border-[#27332c] dark:bg-[#151d19] dark:text-[#a9b8b0] dark:hover:bg-[#1b241f]">
                  {suggestion}
                </button>
              ))}
            </div>
            <form onSubmit={(event) => { event.preventDefault(); ask(); }} className="flex items-center gap-2">
              <input
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                maxLength={400}
                placeholder="Ask about village news…"
                aria-label="Ask the news assistant"
                className="min-w-0 flex-1 rounded-xl border border-[#e1e8e0] bg-[#f9fbf9] px-3.5 py-2.5 text-sm text-[#354139] outline-none transition focus:border-[#498160] focus:ring-2 focus:ring-[#498160]/10 dark:border-[#27332c] dark:bg-[#151d19] dark:text-[#dfe8e1]"
              />
              <button type="submit" disabled={busy || !question.trim()} aria-label="Send question"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#498160] text-white transition hover:bg-[#3a6b4e] disabled:opacity-50">
                {busy ? <LoaderCircle size={17} className="animate-spin" /> : <Send size={17} />}
              </button>
            </form>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? 'Close village news assistant' : 'Ask about village news'}
        className="group inline-flex items-center gap-2.5 rounded-full bg-[#173c2b] py-3 pl-3.5 pr-5 text-sm font-semibold text-white shadow-[0_16px_40px_rgba(20,48,32,0.32)] transition hover:-translate-y-0.5 hover:bg-[#245139] dark:bg-[#3a7a55] dark:hover:bg-[#458c63]"
      >
        <span className="relative grid h-8 w-8 place-items-center rounded-full bg-[#f4c27e] text-[#173c2b]">
          <Sparkles size={16} />
          <span className="absolute inset-0 rounded-full bg-[#f4c27e] animate-vc-pulse-ring" aria-hidden="true" />
        </span>
        <span className="hidden sm:inline">Ask the news assistant</span>
        <span className="sm:hidden">Ask AI</span>
      </button>
    </div>
  );
}
