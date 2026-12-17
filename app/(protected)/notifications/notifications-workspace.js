'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, CalendarDays, Check, Heart, MessageCircle, RefreshCw, UserRound, Users } from 'lucide-react';
import { Avatar, EmptyState, InlineNotice, MemberPage } from '@/components/member-ui';

const icons = {
  comment: MessageCircle,
  like: Heart,
  follow: UserRound,
  message: MessageCircle,
  event: CalendarDays,
};

function notificationHref(item) {
  if (item.reference_type === 'user' && item.actor_id) return `/profile/${item.actor_id}`;
  if (item.reference_type === 'conversation') return '/messages';
  if (item.reference_type === 'post') return '/feed';
  return '/feed';
}

export default function NotificationsWorkspace() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function loadNotifications() {
    try {
      const response = await fetch('/api/notifications', { cache: 'no-store' });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not load notifications.');
      setError('');
      setNotifications(payload.data);
      setUnreadCount(Number(payload.unreadCount) || 0);
    } catch (reason) {
      setError(reason.message || 'Could not load notifications.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function loadInitialNotifications() {
      try {
        const response = await fetch('/api/notifications', { cache: 'no-store' });
        const payload = await response.json();
        if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not load notifications.');
        if (active) {
          setNotifications(payload.data);
          setUnreadCount(Number(payload.unreadCount) || 0);
          setError('');
        }
      } catch (reason) {
        if (active) setError(reason.message || 'Could not load notifications.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadInitialNotifications();
    return () => { active = false; };
  }, []);

  async function markRead(item) {
    if (item.read) return;
    try {
      const response = await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationId: item.id }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not update notification.');
      setNotifications((current) => current.map((notification) => notification.id === item.id ? { ...notification, read: true } : notification));
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (reason) {
      setError(reason.message || 'Could not update notification.');
    }
  }

  async function markAllRead() {
    setSaving(true);
    setError('');
    try {
      const response = await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAll: true }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not mark notifications as read.');
      setNotifications((current) => current.map((notification) => ({ ...notification, read: true })));
      setUnreadCount(0);
    } catch (reason) {
      setError(reason.message || 'Could not mark notifications as read.');
    } finally {
      setSaving(false);
    }
  }

  const visible = filter === 'unread' ? notifications.filter((item) => !item.read) : notifications;

  return (
    <MemberPage
      eyebrow="Stay in the loop"
      title="Notifications"
      description={unreadCount ? `You have ${unreadCount} unread ${unreadCount === 1 ? 'update' : 'updates'}.` : 'The latest activity from your village will show up here.'}
      action={
        <div className="flex gap-2">
          <button type="button" onClick={() => { setLoading(true); loadNotifications(); }} disabled={loading} aria-label="Refresh notifications" className="grid h-10 w-10 place-items-center rounded-full border border-[#dfe7df] bg-white text-[#526258] hover:bg-[#f4f7f3] disabled:opacity-60"><RefreshCw size={16} className={loading ? 'animate-spin' : ''} /></button>
          <button type="button" onClick={markAllRead} disabled={!unreadCount || saving} className="inline-flex items-center gap-2 rounded-full border border-[#dfe7df] bg-white px-4 py-2.5 text-sm font-medium text-[#526258] transition hover:bg-[#f4f7f3] disabled:cursor-not-allowed disabled:opacity-50"><Check size={15} /> Mark all read</button>
        </div>
      }
    >
      {error && <div className="mb-5"><InlineNotice>{error}</InlineNotice></div>}
      <div className="mb-4 flex gap-2" role="tablist" aria-label="Notification filter">
        {[
          { value: 'all', label: 'All activity' },
          { value: 'unread', label: `Unread${unreadCount ? ` · ${unreadCount}` : ''}` },
        ].map((item) => (
          <button key={item.value} type="button" role="tab" aria-selected={filter === item.value} onClick={() => setFilter(item.value)} className={`rounded-full px-4 py-2 text-sm font-medium transition ${filter === item.value ? 'bg-[#326447] text-white' : 'bg-white text-[#66736a] hover:bg-[#edf5ef]'}`}>{item.label}</button>
        ))}
      </div>

      {loading && !notifications.length ? (
        <p role="status" className="rounded-2xl bg-white p-8 text-center text-sm text-[#77827a]">Loading notifications…</p>
      ) : visible.length ? (
        <div className="overflow-hidden rounded-3xl border border-[#e6ebe5] bg-white">
          {visible.map((item) => {
            const Icon = icons[item.type] || Users;
            return (
              <Link
                key={item.id}
                href={notificationHref(item)}
                onClick={() => markRead(item)}
                className={`flex items-start gap-3 border-b border-[#edf0ed] p-4 transition last:border-b-0 sm:gap-4 sm:p-5 ${item.read ? 'bg-white hover:bg-[#fbfcfa]' : 'bg-[#f5f9f5] hover:bg-[#eff6ef]'}`}
              >
                <span className="relative shrink-0">
                  <Avatar src={item.actor_image} name={item.actor_name || 'VillageConnect'} size={44} />
                  <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full border-2 border-white bg-[#edf5ef] text-[#498160]"><Icon size={10} /></span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm leading-6 text-[#354139]">
                    <strong className="font-semibold">{item.actor_name || 'VillageConnect'}</strong>
                    {item.content ? ` ${item.content.replace(item.actor_name || '', '').trim()}` : ' shared an update with you.'}
                  </span>
                  <span className="mt-1 block text-xs text-[#8a948c]">{new Date(item.created_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</span>
                </span>
                {!item.read && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-[#498160]" aria-label="Unread" />}
              </Link>
            );
          })}
        </div>
      ) : (
        <EmptyState icon={Bell} title={filter === 'unread' ? 'You’re all caught up' : 'Your village is quiet for now'} description={filter === 'unread' ? 'There are no unread notifications.' : 'When someone follows you, messages you, or interacts with your posts, you’ll see it here.'} />
      )}
    </MemberPage>
  );
}
