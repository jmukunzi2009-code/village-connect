'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  ArrowLeft, Building2, Check, Globe2, Layers, LoaderCircle, Lock, Plus, Search, Tag, Trash2, UserCog, Users, X,
} from 'lucide-react';

const visibilityMeta = {
  public: { label: 'Public', icon: Globe2, tone: 'bg-[#eaf4ed] text-[#3d7552]' },
  members_only: { label: 'Members only', icon: Users, tone: 'bg-[#fbf6e5] text-[#94721b]' },
  private: { label: 'Private', icon: Lock, tone: 'bg-[#f1eff7] text-[#5b4b8a]' },
};

export default function DepartmentsClient({ initialDepartments, users }) {
  const [departments, setDepartments] = useState(initialDepartments);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [removingId, setRemovingId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [headId, setHeadId] = useState('');
  const [visibility, setVisibility] = useState('public');

  const visibleDepartments = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return departments;
    return departments.filter((department) =>
      [department.name, department.slug, department.head_name]
        .some((value) => value?.toLowerCase().includes(term))
    );
  }, [departments, search]);

  const activeCount = departments.filter((department) => department.status === 'active').length;
  const totalMembers = departments.reduce((sum, department) => sum + Number(department.member_count || 0), 0);
  const totalPromotions = departments.reduce((sum, department) => sum + Number(department.promotion_count || 0), 0);

  function resetForm() {
    setName('');
    setDescription('');
    setHeadId('');
    setVisibility('public');
    setFormOpen(false);
  }

  async function createDepartment(event) {
    event.preventDefault();
    if (busy) return;
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      const response = await fetch('/api/admin/departments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), description: description.trim(), headId: headId || null, visibility }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || 'Could not create department.');
      setDepartments((current) => [...current, result.data].sort((a, b) => (a.status || '').localeCompare(b.status || '') || a.name.localeCompare(b.name)));
      setSuccess(`${result.data.name} was created${result.data.head_name ? ` with ${result.data.head_name} as head` : ''}.`);
      resetForm();
    } catch (requestError) {
      setError(requestError.message || 'Could not create department.');
    } finally {
      setBusy(false);
    }
  }

  async function removeDepartment(department) {
    if (removingId) return;
    const confirmed = window.confirm(`Delete “${department.name}”?\n\nIts member assignments and advertisements will be removed and posts will keep existing without the department tag. This cannot be undone.`);
    if (!confirmed) return;
    setError('');
    setSuccess('');
    setRemovingId(department.id);
    try {
      const response = await fetch(`/api/admin/departments?id=${encodeURIComponent(department.id)}`, { method: 'DELETE' });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || 'Could not delete department.');
      setDepartments((current) => current.filter((item) => item.id !== department.id));
      setSuccess(`${department.name} was deleted.`);
    } catch (requestError) {
      setError(requestError.message || 'Could not delete department.');
    } finally {
      setRemovingId('');
    }
  }

  return (
    <main className="min-h-screen bg-[#f5f7f3] px-5 py-8 sm:px-8 lg:px-14 lg:py-11 xl:px-16">
      <div className="mx-auto max-w-[1600px]">
        <Link href="/admin" className="inline-flex items-center gap-2 text-sm font-medium text-[#68746b] transition hover:text-[#3d7552]">
          <ArrowLeft size={16} /> Administration overview
        </Link>

        <header className="admin-enter relative isolate mt-5 overflow-hidden rounded-[2rem] bg-[#173c2b] px-6 py-8 text-white shadow-[0_24px_60px_rgba(23,60,43,0.16)] sm:px-9 sm:py-10 lg:px-12 lg:py-12">
          <div className="pointer-events-none absolute -right-20 -top-28 -z-10 h-80 w-80 rounded-full border border-white/10" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-28 right-1/4 -z-10 h-64 w-64 rounded-full bg-[#d8b040]/15 blur-3xl" aria-hidden="true" />
          <div className="relative flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.17em] text-white/85">
                <Layers size={14} className="text-[#f4c27e]" /> Village structure
              </span>
              <h1 className="mt-5 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
                Build the departments that power the village.
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-white/75 sm:text-base">
                Create new departments, appoint a head, and keep the community organized. Deleting a department removes its assignments and advertisements.
              </p>
            </div>
            <div className="grid shrink-0 grid-cols-3 gap-3">
              {[
                { label: 'Active', value: activeCount },
                { label: 'Members', value: totalMembers },
                { label: 'Ads', value: totalPromotions },
              ].map((stat) => (
                <div key={stat.label} className="rounded-2xl border border-white/15 bg-white/[0.08] px-4 py-3 text-center">
                  <span className="block text-2xl font-semibold">{stat.value.toLocaleString()}</span>
                  <span className="block text-[11px] text-white/70">{stat.label}</span>
                </div>
              ))}
            </div>
          </div>
        </header>

        <div className="mt-7 grid items-start gap-6 xl:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]">
          <section className="rounded-3xl border border-[#e6ebe5] bg-white p-5 shadow-[0_10px_30px_rgba(29,48,35,0.045)] sm:p-7 lg:p-8">
            <div className="flex items-start gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#edf5ef] text-[#3d7552]"><Building2 size={22} /></span>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#bd873b]">New department</p>
                <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#202923]">Add a department</h2>
                <p className="mt-2 text-sm leading-6 text-[#7a857c]">Give it a clear name. A URL slug is generated automatically.</p>
              </div>
            </div>

            {error && <p role="alert" className="mt-5 rounded-xl bg-[#fff0e8] px-3.5 py-3 text-sm text-[#a94f2f]">{error}</p>}
            {success && <p role="status" className="mt-5 flex gap-2 rounded-xl bg-[#eaf4ed] px-3.5 py-3 text-sm text-[#3d7552]"><Check size={17} className="shrink-0" />{success}</p>}

            {formOpen ? (
              <form onSubmit={createDepartment} className="mt-6 space-y-4">
                <label className="block text-sm font-medium text-[#4c5a50]">
                  Department name
                  <input
                    required
                    maxLength={255}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="e.g. Culinary Arts"
                    className="mt-1.5 w-full rounded-xl border border-[#e1e8e0] bg-white px-3.5 py-3 text-sm text-[#354139] outline-none transition focus:border-[#498160] focus:ring-2 focus:ring-[#498160]/10"
                  />
                </label>

                <label className="block text-sm font-medium text-[#4c5a50]">
                  Description
                  <textarea
                    rows={3}
                    maxLength={5000}
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="What does this department do?"
                    className="mt-1.5 w-full resize-y rounded-xl border border-[#e1e8e0] bg-white px-3.5 py-3 text-sm leading-6 text-[#354139] outline-none transition focus:border-[#498160] focus:ring-2 focus:ring-[#498160]/10"
                  />
                </label>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium text-[#4c5a50]">
                    Department head
                    <select
                      value={headId}
                      onChange={(event) => setHeadId(event.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#e1e8e0] bg-white px-3.5 py-3 text-sm text-[#354139] outline-none transition focus:border-[#498160]"
                    >
                      <option value="">Choose later</option>
                      {users.map((user) => (
                        <option key={user.id} value={user.id}>
                          {user.name || user.email} · {user.account_type === 'STAFF' ? 'Staff' : user.class_or_grade || 'Student'}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block text-sm font-medium text-[#4c5a50]">
                    Visibility
                    <select
                      value={visibility}
                      onChange={(event) => setVisibility(event.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#e1e8e0] bg-white px-3.5 py-3 text-sm text-[#354139] outline-none transition focus:border-[#498160]"
                    >
                      <option value="public">Public — everyone</option>
                      <option value="members_only">Members only</option>
                      <option value="private">Private</option>
                    </select>
                  </label>
                </div>

                <div className="flex gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={busy || !name.trim()}
                    className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#498160] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3a6b4e] disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    {busy ? <LoaderCircle size={17} className="animate-spin" /> : <Plus size={17} />}
                    {busy ? 'Creating…' : 'Create department'}
                  </button>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#e1e8e0] px-4 py-3 text-sm font-semibold text-[#68746b] transition hover:bg-[#f6f8f6]"
                  >
                    <X size={16} /> Cancel
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => { setFormOpen(true); setError(''); setSuccess(''); }}
                className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#498160] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3a6b4e]"
              >
                <Plus size={17} /> Add a new department
              </button>
            )}
          </section>

          <section className="min-w-0 overflow-hidden rounded-3xl border border-[#e6ebe5] bg-white shadow-[0_10px_30px_rgba(29,48,35,0.045)]">
            <div className="flex flex-col gap-4 border-b border-[#edf0ed] p-5 sm:flex-row sm:items-center sm:justify-between sm:px-7 sm:py-6">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#bd873b]">All departments</p>
                <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#202923]">{departments.length} department{departments.length === 1 ? '' : 's'}</h2>
                <p className="mt-1 text-sm text-[#8a948c]">Heads get publishing access automatically.</p>
              </div>
              <label className="relative block w-full sm:w-64">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#98a199]" />
                <span className="sr-only">Search departments</span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search departments"
                  className="w-full rounded-xl border border-[#e1e8e0] bg-white py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-[#498160] focus:ring-2 focus:ring-[#498160]/10"
                />
              </label>
            </div>

            {visibleDepartments.length ? (
              <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-7">
                {visibleDepartments.map((department) => {
                  const meta = visibilityMeta[department.visibility] || visibilityMeta.public;
                  const VisibilityIcon = meta.icon;
                  return (
                    <article key={department.id} className="group relative flex flex-col rounded-2xl border border-[#e8ece4] bg-[#fbfcf9] p-5 transition hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(28,66,42,0.12)]">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#498160] to-[#25a66a] text-white">
                            <Building2 size={19} />
                          </span>
                          <div>
                            <h3 className="font-semibold text-[#22372b]">{department.name}</h3>
                            <p className="mt-0.5 text-xs text-[#8a948c]">/{department.slug}</p>
                          </div>
                        </div>
                        {department.status !== 'active' && (
                          <span className="rounded-full bg-[#f1f1ef] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#8a948c]">Inactive</span>
                        )}
                      </div>

                      <p className="mt-3 line-clamp-2 flex-1 text-sm leading-6 text-[#68746b]">
                        {department.description || 'No description yet.'}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${meta.tone}`}>
                          <VisibilityIcon size={12} /> {meta.label}
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f1f5f1] px-2.5 py-1 text-[11px] font-semibold text-[#526258]">
                          <Users size={12} /> {Number(department.member_count).toLocaleString()}
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f1f5f1] px-2.5 py-1 text-[11px] font-semibold text-[#526258]">
                          <Tag size={12} /> {Number(department.promotion_count || 0)}
                        </span>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#edf0ed] pt-4">
                        <span className="inline-flex min-w-0 items-center gap-2 text-xs text-[#77827a]">
                          <UserCog size={14} className="shrink-0 text-[#bd873b]" />
                          <span className="truncate">{department.head_name || 'No head assigned'}</span>
                        </span>
                        <button
                          type="button"
                          disabled={removingId === department.id}
                          onClick={() => removeDepartment(department)}
                          aria-label={`Delete ${department.name}`}
                          className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[#f1ddd5] px-3 text-xs font-semibold text-[#a94f2f] transition hover:bg-[#fff0e8] disabled:opacity-55"
                        >
                          {removingId === department.id ? <LoaderCircle size={14} className="animate-spin" /> : <Trash2 size={14} />}
                          Delete
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="flex min-h-64 flex-col items-center justify-center px-6 py-12 text-center">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[#edf5ef] text-[#498160]"><Building2 size={23} /></span>
                <p className="mt-4 font-semibold text-[#354139]">{search ? 'No matching departments' : 'No departments yet'}</p>
                <p className="mt-2 max-w-sm text-sm leading-6 text-[#8a948c]">
                  {search ? 'Try a different search term.' : 'Create your first department to start organizing the village.'}
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
