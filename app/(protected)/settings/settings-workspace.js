'use client';

import { useState } from 'react';
import Link from 'next/link';
import { signOut } from 'next-auth/react';
import { ArrowUpRight, Check, LockKeyhole, LogOut, Mail, ShieldCheck, UserRound } from 'lucide-react';
import { Avatar, InlineNotice, MemberPage } from '@/components/member-ui';

export default function SettingsWorkspace({ user }) {
  const [name, setName] = useState(user.name || '');
  const [username, setUsername] = useState(user.username || '');
  const [bio, setBio] = useState(user.bio || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function saveProfile(event) {
    event.preventDefault();
    setError('');
    setSaved(false);
    if (!name.trim()) {
      setError('Your name is required.');
      return;
    }
    if (username && !/^[a-zA-Z0-9._]{3,30}$/.test(username)) {
      setError('Username must be 3–30 characters and use letters, numbers, dots, or underscores.');
      return;
    }
    if (bio.length > 500) {
      setError('Your bio must be 500 characters or fewer.');
      return;
    }

    setBusy(true);
    try {
      const response = await fetch(`/api/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), username: username.trim(), bio: bio.trim() }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not save your profile.');
      setSaved(true);
    } catch (reason) {
      setError(reason.message || 'Could not save your profile.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <MemberPage eyebrow="Your account" title="Settings" description="Keep your profile up to date and review how your account is protected." className="max-w-4xl">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <form onSubmit={saveProfile} className="rounded-3xl border border-[#e5ebe4] bg-white p-5 shadow-sm sm:p-7">
          <div className="flex items-center gap-3 border-b border-[#edf0ed] pb-5">
            <Avatar src={user.image} name={name} size={48} />
            <div>
              <h2 className="font-semibold text-[#26372c]">Profile details</h2>
              <p className="text-xs text-[#8a948c]">The information other community members can see</p>
            </div>
          </div>

          <label htmlFor="settings-name" className="mt-5 block text-sm font-medium text-[#526258]">Display name</label>
          <input id="settings-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={120} required className="mt-2 h-12 w-full rounded-xl border border-[#dfe7df] bg-[#fcfdfb] px-3.5 text-sm text-[#354139] outline-none focus:border-[#78a889] focus:ring-4 focus:ring-[#498160]/10" />

          <label htmlFor="settings-username" className="mt-5 block text-sm font-medium text-[#526258]">Username</label>
          <div className="mt-2 flex h-12 items-center rounded-xl border border-[#dfe7df] bg-[#fcfdfb] px-3.5 focus-within:border-[#78a889] focus-within:ring-4 focus-within:ring-[#498160]/10">
            <span className="text-sm text-[#9aa39b]">@</span>
            <input id="settings-username" value={username} onChange={(event) => setUsername(event.target.value)} maxLength={30} autoComplete="username" className="h-full min-w-0 flex-1 bg-transparent pl-1 text-sm text-[#354139] outline-none" />
          </div>

          <label htmlFor="settings-bio" className="mt-5 block text-sm font-medium text-[#526258]">About you</label>
          <textarea id="settings-bio" value={bio} onChange={(event) => setBio(event.target.value)} maxLength={500} rows={4} className="mt-2 w-full resize-y rounded-xl border border-[#dfe7df] bg-[#fcfdfb] p-3.5 text-sm leading-6 text-[#354139] outline-none focus:border-[#78a889] focus:ring-4 focus:ring-[#498160]/10" />
          <p className="mt-1 text-right text-xs text-[#9aa39b]">{bio.length}/500</p>

          {error && <div className="mt-4"><InlineNotice>{error}</InlineNotice></div>}
          {saved && <div className="mt-4"><InlineNotice tone="success"><span className="inline-flex items-center gap-2"><Check size={15} /> Your profile was saved.</span></InlineNotice></div>}

          <div className="mt-5 flex flex-col-reverse gap-3 border-t border-[#edf0ed] pt-5 sm:flex-row sm:items-center sm:justify-between">
            <Link href={`/profile/${user.id}`} className="inline-flex items-center gap-2 text-sm font-medium text-[#498160] hover:underline">View your profile <ArrowUpRight size={15} /></Link>
            <button type="submit" disabled={busy} className="rounded-full bg-[#326447] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#244e36] disabled:opacity-60">{busy ? 'Saving…' : 'Save changes'}</button>
          </div>
        </form>

        <aside className="space-y-4">
          <section className="rounded-3xl border border-[#e5ebe4] bg-white p-5">
            <div className="flex items-center gap-2 text-[#498160]"><ShieldCheck size={18} /><h2 className="text-sm font-semibold text-[#354139]">Account security</h2></div>
            <p className="mt-3 text-sm leading-6 text-[#77827a]">VillageConnect is a private, invitation-only community. Your Google account is used to sign in securely.</p>
            <div className="mt-4 space-y-3 border-t border-[#edf0ed] pt-4">
              <p className="flex items-center gap-2 break-all text-xs text-[#68746b]"><Mail size={14} className="shrink-0 text-[#9aa39b]" /> {user.email}</p>
              <p className="flex items-center gap-2 text-xs text-[#68746b]"><LockKeyhole size={14} className="text-[#9aa39b]" /> Approved member access</p>
              <p className="flex items-center gap-2 text-xs text-[#68746b]"><UserRound size={14} className="text-[#9aa39b]" /> {user.accountType || user.account_type || 'Village member'}</p>
            </div>
          </section>
          <button type="button" onClick={() => signOut({ callbackUrl: '/' })} className="flex w-full items-center justify-between rounded-2xl border border-[#f0dfd7] bg-[#fff9f6] p-4 text-left text-sm font-semibold text-[#9d4f32] transition hover:bg-[#fff1e9]">
            <span className="flex items-center gap-2"><LogOut size={17} /> Sign out</span>
            <ArrowUpRight size={15} />
          </button>
        </aside>
      </div>
    </MemberPage>
  );
}
