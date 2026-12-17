'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, Users, MessageCircle, LoaderCircle } from 'lucide-react';
import { Avatar, EmptyState, MemberPage } from '@/components/member-ui';

const filters = [
  { value: 'all', label: 'Everything' },
  { value: 'users', label: 'People' },
  { value: 'posts', label: 'Posts' },
];

export default function SearchWorkspace() {
  const [term, setTerm] = useState('');
  const [filter, setFilter] = useState('all');
  const [results, setResults] = useState({ users: [], posts: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const value = term.trim();
    if (value.length < 2) return undefined;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(value)}&type=${filter}`, { signal: controller.signal });
        const payload = await response.json();
        if (!response.ok || !payload.success) throw new Error(payload.error || 'Search is unavailable right now.');
        setResults(payload.data);
      } catch (reason) {
        if (reason.name !== 'AbortError') setError(reason.message || 'Search is unavailable right now.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term, filter]);

  const hasResults = results.users.length > 0 || results.posts.length > 0;
  const updateTerm = (value) => {
    setTerm(value);
    if (value.trim().length < 2) {
      setResults({ users: [], posts: [] });
      setLoading(false);
      setError('');
    }
  };

  return (
    <MemberPage eyebrow="Find your people" title="Search the village" description="Discover community members and moments shared by your fellow villagers.">
      <label htmlFor="community-search" className="sr-only">Search people and posts</label>
      <div className="flex items-center gap-3 rounded-2xl border border-[#dfe7df] bg-white px-4 shadow-sm focus-within:border-[#78a889] focus-within:ring-4 focus-within:ring-[#498160]/10">
        <Search size={20} className="shrink-0 text-[#7b8a7e]" aria-hidden="true" />
        <input
          id="community-search"
          type="search"
          value={term}
          onChange={(event) => updateTerm(event.target.value)}
          placeholder="Try a name, username, or topic..."
          className="h-14 min-w-0 flex-1 bg-transparent text-sm text-[#26372c] outline-none placeholder:text-[#9aa39b]"
          autoComplete="off"
        />
        {loading && <LoaderCircle size={18} className="animate-spin text-[#498160]" aria-label="Searching" />}
      </div>

      <div className="mt-5 flex gap-2" role="tablist" aria-label="Search filters">
        {filters.map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={filter === item.value}
            onClick={() => setFilter(item.value)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              filter === item.value ? 'bg-[#326447] text-white' : 'bg-white text-[#66736a] hover:bg-[#edf5ef]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="mt-5 rounded-xl border border-[#f2d4c7] bg-[#fff7f2] px-4 py-3 text-sm text-[#9d4f32]">{error}</p>}

      {term.trim().length < 2 ? (
        <div className="mt-8">
          <EmptyState icon={Search} title="Start with a name or topic" description="Enter at least two characters to search members and public posts." />
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          {(filter === 'all' || filter === 'users') && (
            <section aria-labelledby="people-results">
              <div className="mb-4 flex items-center justify-between">
                <h2 id="people-results" className="text-sm font-semibold text-[#354139]">People</h2>
                <span className="text-xs text-[#8a948c]">{results.users.length} found</span>
              </div>
              <div className="space-y-2">
                {results.users.map((user) => (
                  <Link key={user.id} href={`/profile/${user.id}`} className="flex items-center gap-3 rounded-2xl border border-[#e7ebe7] bg-white p-4 transition hover:border-[#c5d8c8] hover:shadow-sm">
                    <Avatar src={user.image} name={user.name} size={46} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-[#26372c]">{user.name}</span>
                      <span className="mt-0.5 block truncate text-xs text-[#8a948c]">
                        {user.username ? `@${user.username}` : user.position || user.account_type}
                      </span>
                    </span>
                    <Users size={17} className="text-[#9aa39b]" aria-hidden="true" />
                  </Link>
                ))}
                {!loading && !results.users.length && (
                  <p className="rounded-2xl bg-white px-4 py-6 text-sm text-[#8a948c]">No people matched that search.</p>
                )}
              </div>
            </section>
          )}

          {(filter === 'all' || filter === 'posts') && (
            <section aria-labelledby="post-results">
              <div className="mb-4 flex items-center justify-between">
                <h2 id="post-results" className="text-sm font-semibold text-[#354139]">Community posts</h2>
                <span className="text-xs text-[#8a948c]">{results.posts.length} found</span>
              </div>
              <div className="space-y-2">
                {results.posts.map((post) => (
                  <article key={post.id} className="rounded-2xl border border-[#e7ebe7] bg-white p-4">
                    <div className="flex items-center gap-2">
                      <MessageCircle size={15} className="text-[#498160]" aria-hidden="true" />
                      <p className="text-xs font-semibold text-[#526258]">{post.author_name}</p>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#354139]">{post.content}</p>
                    <p className="mt-3 text-xs text-[#9aa39b]">
                      {new Date(post.created_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                    </p>
                  </article>
                ))}
                {!loading && !results.posts.length && (
                  <p className="rounded-2xl bg-white px-4 py-6 text-sm text-[#8a948c]">No posts matched that search.</p>
                )}
              </div>
            </section>
          )}
          {loading && !hasResults && <p role="status" className="text-sm text-[#8a948c]">Searching the community…</p>}
        </div>
      )}
    </MemberPage>
  );
}
