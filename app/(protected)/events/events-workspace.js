'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarDays, Clock3, MapPin, Plus, RefreshCw, Users, X } from 'lucide-react';
import { EmptyState, InlineNotice, MemberPage } from '@/components/member-ui';

function eventDate(value) {
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  return {
    month: date.toLocaleDateString(undefined, { month: 'short' }),
    day: date.toLocaleDateString(undefined, { day: '2-digit' }),
    full: date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }),
  };
}

export default function EventsWorkspace() {
  const [events, setEvents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [canCreateEvent, setCanCreateEvent] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyEvent, setBusyEvent] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({
    title: '',
    description: '',
    date: '',
    time: '',
    location: '',
    departmentId: '',
    maxAttendees: '',
  });

  async function loadEvents() {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/events', { cache: 'no-store' });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not load events.');
      setEvents(payload.data);
      setDepartments(payload.departments || []);
      setCanCreateEvent(Boolean(payload.canCreateEvent));
      setIsAdmin(Boolean(payload.isAdmin));
    } catch (reason) {
      setError(reason.message || 'Could not load events.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function loadInitialEvents() {
      try {
        const response = await fetch('/api/events', { cache: 'no-store' });
        const payload = await response.json();
        if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not load events.');
        if (active) {
          setEvents(payload.data);
          setDepartments(payload.departments || []);
          setCanCreateEvent(Boolean(payload.canCreateEvent));
          setIsAdmin(Boolean(payload.isAdmin));
          setShowCreate(new URLSearchParams(window.location.search).get('create') === '1' && Boolean(payload.canCreateEvent));
        }
      } catch (reason) {
        if (active) setError(reason.message || 'Could not load events.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadInitialEvents();
    return () => { active = false; };
  }, []);

  async function toggleRegistration(event) {
    setBusyEvent(event.id);
    setError('');
    try {
      const response = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId: event.id, action: event.registered ? 'cancel' : 'register' }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not update your registration.');
      await loadEvents();
    } catch (reason) {
      setError(reason.message || 'Could not update your registration.');
    } finally {
      setBusyEvent('');
    }
  }

  async function submitEvent(event) {
    event.preventDefault();
    setCreating(true);
    setError('');
    setSuccess('');
    try {
      const response = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, action: 'create' }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not publish event.');
      setForm({ title: '', description: '', date: '', time: '', location: '', departmentId: '', maxAttendees: '' });
      setShowCreate(false);
      setSuccess('Your event is published and visible to its selected audience.');
      await loadEvents();
    } catch (reason) {
      setError(reason.message || 'Could not publish event.');
    } finally {
      setCreating(false);
    }
  }

  return (
    <MemberPage
      eyebrow="Save the date"
      title="Events at the village"
      description="Gather, celebrate, learn, and make new memories together."
      action={<div className="flex flex-wrap gap-2">
        {canCreateEvent && <button type="button" onClick={() => { setShowCreate((value) => !value); setError(''); }}
          className="inline-flex items-center gap-2 rounded-full bg-[#326447] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#244e36]">
          {showCreate ? <X size={15} /> : <Plus size={15} />} {showCreate ? 'Close form' : 'Add event'}
        </button>}
        <button type="button" onClick={loadEvents} disabled={loading} className="inline-flex items-center gap-2 rounded-full border border-[#dfe7df] bg-white px-4 py-2.5 text-sm font-medium text-[#526258] transition hover:bg-[#f4f7f3] disabled:opacity-60"><RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Refresh</button>
      </div>}
    >
      {error && <div className="mb-5"><InlineNotice>{error}</InlineNotice></div>}
      {success && <div className="mb-5"><InlineNotice tone="success">{success}</InlineNotice></div>}
      {showCreate && canCreateEvent && (
        <form onSubmit={submitEvent} className="mb-7 rounded-3xl border border-[#dfe8df] bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#bd873b]">Publish to your community</p>
            <h2 className="mt-1 text-xl font-semibold text-[#20372a]">Create an event</h2>
            <p className="mt-1 text-sm text-[#77827a]">Events are published immediately to the audience you choose.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-[#526258] sm:col-span-2">
              Event title
              <input required maxLength={180} value={form.title} onChange={(event) => setForm((value) => ({ ...value, title: event.target.value }))}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#dfe7df] px-3 text-sm text-[#26372c] outline-none focus:border-[#498160] focus:ring-2 focus:ring-[#498160]/10" />
            </label>
            <label className="text-sm font-medium text-[#526258]">
              Date
              <input required type="date" value={form.date} onChange={(event) => setForm((value) => ({ ...value, date: event.target.value }))}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#dfe7df] bg-white px-3 text-sm text-[#26372c] outline-none focus:border-[#498160] focus:ring-2 focus:ring-[#498160]/10" />
            </label>
            <label className="text-sm font-medium text-[#526258]">
              Time
              <input type="time" value={form.time} onChange={(event) => setForm((value) => ({ ...value, time: event.target.value }))}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#dfe7df] bg-white px-3 text-sm text-[#26372c] outline-none focus:border-[#498160] focus:ring-2 focus:ring-[#498160]/10" />
            </label>
            <label className="text-sm font-medium text-[#526258]">
              Audience
              <select required={!isAdmin} value={form.departmentId} onChange={(event) => setForm((value) => ({ ...value, departmentId: event.target.value }))}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#dfe7df] bg-white px-3 text-sm text-[#26372c] outline-none focus:border-[#498160] focus:ring-2 focus:ring-[#498160]/10">
                {isAdmin && <option value="">Entire community</option>}
                {!isAdmin && <option value="">Choose your department</option>}
                {departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}
              </select>
            </label>
            <label className="text-sm font-medium text-[#526258]">
              Location
              <input maxLength={255} value={form.location} onChange={(event) => setForm((value) => ({ ...value, location: event.target.value }))}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#dfe7df] px-3 text-sm text-[#26372c] outline-none focus:border-[#498160] focus:ring-2 focus:ring-[#498160]/10" />
            </label>
            <label className="text-sm font-medium text-[#526258]">
              Attendance limit <span className="font-normal text-[#8a948c]">(optional)</span>
              <input type="number" min="1" max="50000" value={form.maxAttendees} onChange={(event) => setForm((value) => ({ ...value, maxAttendees: event.target.value }))}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#dfe7df] px-3 text-sm text-[#26372c] outline-none focus:border-[#498160] focus:ring-2 focus:ring-[#498160]/10" />
            </label>
            <label className="text-sm font-medium text-[#526258] sm:col-span-2">
              Description
              <textarea rows={3} maxLength={5000} value={form.description} onChange={(event) => setForm((value) => ({ ...value, description: event.target.value }))}
                className="mt-1.5 w-full resize-y rounded-xl border border-[#dfe7df] p-3 text-sm leading-6 text-[#26372c] outline-none focus:border-[#498160] focus:ring-2 focus:ring-[#498160]/10" />
            </label>
          </div>
          <div className="mt-5 flex justify-end">
            <button type="submit" disabled={creating} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#326447] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#244e36] disabled:cursor-not-allowed disabled:opacity-60">
              <Plus size={16} /> {creating ? 'Publishing…' : 'Publish event'}
            </button>
          </div>
        </form>
      )}
      {loading && !events.length ? (
        <p role="status" className="rounded-2xl bg-white p-8 text-center text-sm text-[#77827a]">Loading upcoming events…</p>
      ) : events.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {events.map((event) => {
            const date = eventDate(event.date);
            const atCapacity = event.max_attendees && Number(event.registrations_count) >= Number(event.max_attendees);
            return (
              <article key={event.id} className="overflow-hidden rounded-3xl border border-[#e6ebe5] bg-white shadow-sm">
                <div className="flex gap-4 p-5 sm:gap-5 sm:p-6">
                  <div className="flex h-[76px] w-[68px] shrink-0 flex-col items-center justify-center rounded-2xl bg-[#edf5ef] text-[#3d7552]">
                    <span className="text-xs font-bold uppercase tracking-wider">{date.month}</span>
                    <span className="mt-0.5 text-2xl font-semibold leading-none">{date.day}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#f3f6f1] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#607365]">{event.status}</span>
                      {event.department_name && <span className="rounded-full bg-[#fff3e7] px-2.5 py-1 text-[10px] font-semibold text-[#a56530]">{event.department_name}</span>}
                    </div>
                    <h2 className="mt-3 text-lg font-semibold text-[#26372c]">{event.title}</h2>
                    <p className="mt-2 flex items-center gap-2 text-xs text-[#77827a]"><CalendarDays size={14} /> {date.full}</p>
                    {event.time && <p className="mt-1.5 flex items-center gap-2 text-xs text-[#77827a]"><Clock3 size={14} /> {String(event.time).slice(0, 5)}</p>}
                    {event.location && <p className="mt-1.5 flex items-center gap-2 text-xs text-[#77827a]"><MapPin size={14} /> {event.location}</p>}
                    <p className="mt-2 text-xs text-[#8a948c]">
                      Added by <span className="font-semibold text-[#526258]">{event.organizer_name || 'VillageConnect administrator'}</span>
                    </p>
                  </div>
                </div>
                {event.description && <p className="px-5 pb-5 text-sm leading-6 text-[#68746b] sm:px-6">{event.description}</p>}
                <div className="flex flex-col gap-3 border-t border-[#edf0ed] bg-[#fcfdfb] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <p className="flex items-center gap-2 text-xs text-[#77827a]"><Users size={14} /> {Number(event.registrations_count).toLocaleString()} registered{event.max_attendees ? ` · ${event.max_attendees} spots` : ''}</p>
                  <button
                    type="button"
                    onClick={() => toggleRegistration(event)}
                    disabled={busyEvent === event.id || (!event.registered && atCapacity)}
                    className={`rounded-full px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                      event.registered ? 'border border-[#dce5dd] bg-white text-[#526258] hover:bg-[#fff7f2] hover:text-[#9d4f32]' : 'bg-[#326447] text-white hover:bg-[#244e36]'
                    }`}
                  >
                    {busyEvent === event.id ? 'Saving…' : event.registered ? 'Cancel registration' : atCapacity ? 'Event is full' : 'Register'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState icon={CalendarDays} title="No upcoming events yet" description="When new village events are announced, you’ll find them here." action={<Link href="/notifications" className="text-sm font-semibold text-[#498160] hover:underline">Check community updates</Link>} />
      )}
    </MemberPage>
  );
}
