'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  ArrowLeft, Building2, Check, LoaderCircle, LockKeyhole, Plus, Search, ShieldCheck, Trash2, Users,
} from 'lucide-react';

export default function DepartmentAccessClient({ initialDepartments, initialUsers, initialAssignments }) {
  const [departments] = useState(initialDepartments);
  const [users] = useState(initialUsers);
  const [assignments, setAssignments] = useState(initialAssignments);
  const [userId, setUserId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [busy, setBusy] = useState(false);
  const [busyAssignment, setBusyAssignment] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const visibleAssignments = useMemo(() => {
    const term = search.trim().toLowerCase();
    return assignments.filter((assignment) => {
      const matchesDepartment = !departmentFilter || assignment.department_id === departmentFilter;
      const matchesSearch = !term || [
        assignment.user_name,
        assignment.user_email,
        assignment.department_name,
        assignment.account_type,
      ].some((value) => value?.toLowerCase().includes(term));
      return matchesDepartment && matchesSearch;
    });
  }, [assignments, departmentFilter, search]);

  async function assignContributor(event) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setBusy(true);

    try {
      const response = await fetch('/api/admin/department-access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, departmentId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not grant publishing access.');

      setAssignments((current) => [...current, result.data].sort((a, b) =>
        a.department_name.localeCompare(b.department_name) ||
        (a.user_name || a.user_email).localeCompare(b.user_name || b.user_email)
      ));
      setUserId('');
      setSuccess('Contributor access granted. This member can now publish to the selected department.');
    } catch (requestError) {
      setError(requestError.message || 'Could not grant publishing access.');
    } finally {
      setBusy(false);
    }
  }

  async function removeContributor(assignment) {
    setError('');
    setSuccess('');
    setBusyAssignment(assignment.id);

    try {
      const response = await fetch('/api/admin/department-access', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: assignment.user_id, departmentId: assignment.department_id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not remove publishing access.');

      setAssignments((current) => current.filter((item) => item.id !== assignment.id));
      setSuccess(`Publishing access removed for ${assignment.user_name || assignment.user_email}.`);
    } catch (requestError) {
      setError(requestError.message || 'Could not remove publishing access.');
    } finally {
      setBusyAssignment('');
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
                <ShieldCheck size={14} className="text-[#f4c27e]" /> Department publishing controls
              </span>
              <h1 className="mt-5 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
                Give the right people a voice.
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-white/75 sm:text-base">
                Assign a student or staff member to a department as a contributor. They can then publish department posts without receiving administrator access.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-white/15 bg-white/[0.08] px-5 py-4">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#f4c27e]/15 text-[#f4c27e]"><Users size={20} /></span>
              <span>
                <span className="block text-2xl font-semibold">{assignments.length.toLocaleString()}</span>
                <span className="block text-xs text-white/70">active publishers</span>
              </span>
            </div>
          </div>
        </header>

        <div className="mt-7 grid items-start gap-6 xl:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]">
          <section className="rounded-3xl border border-[#e6ebe5] bg-white p-5 shadow-[0_10px_30px_rgba(29,48,35,0.045)] sm:p-7 lg:p-8">
            <div className="flex items-start gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#edf5ef] text-[#3d7552]"><Building2 size={22} /></span>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#bd873b]">Grant access</p>
                <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#202923]">Assign a contributor</h2>
                <p className="mt-2 text-sm leading-6 text-[#7a857c]">Only active members can be assigned. They will be able to publish to this department.</p>
              </div>
            </div>

            {users.length && departments.length ? (
              <form onSubmit={assignContributor} className="mt-6 space-y-4">
                <label className="block text-sm font-medium text-[#4c5a50]">
                  Member
                  <select
                    required
                    value={userId}
                    onChange={(event) => setUserId(event.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#e1e8e0] bg-white px-3.5 py-3 text-sm text-[#354139] outline-none transition focus:border-[#498160] focus:ring-2 focus:ring-[#498160]/10"
                  >
                    <option value="">Choose an active member</option>
                    {users.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.name || user.email} · {user.account_type === 'STAFF' ? 'Staff' : user.class_or_grade || 'Student'}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-sm font-medium text-[#4c5a50]">
                  Department
                  <select
                    required
                    value={departmentId}
                    onChange={(event) => setDepartmentId(event.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#e1e8e0] bg-white px-3.5 py-3 text-sm text-[#354139] outline-none transition focus:border-[#498160] focus:ring-2 focus:ring-[#498160]/10"
                  >
                    <option value="">Choose a department</option>
                    {departments.map((department) => (
                      <option key={department.id} value={department.id}>{department.name}</option>
                    ))}
                  </select>
                </label>

                <div className="flex items-start gap-3 rounded-2xl bg-[#f4f7f3] p-4">
                  <LockKeyhole size={18} className="mt-0.5 shrink-0 text-[#498160]" />
                  <p className="text-xs leading-5 text-[#68746b]">This grants publishing access only for the selected department. It does not grant administrator permissions.</p>
                </div>

                {error && <p role="alert" className="rounded-xl bg-[#fff0e8] px-3.5 py-3 text-sm text-[#a94f2f]">{error}</p>}
                {success && <p role="status" className="flex gap-2 rounded-xl bg-[#eaf4ed] px-3.5 py-3 text-sm text-[#3d7552]"><Check size={17} className="shrink-0" />{success}</p>}

                <button
                  type="submit"
                  disabled={busy || !userId || !departmentId}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#498160] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3a6b4e] disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#498160]"
                >
                  {busy ? <LoaderCircle size={17} className="animate-spin" /> : <Plus size={17} />}
                  {busy ? 'Granting access…' : 'Grant contributor access'}
                </button>
              </form>
            ) : (
              <div className="mt-6 rounded-2xl border border-dashed border-[#dfe8df] bg-[#fbfcfa] px-5 py-8 text-center">
                <p className="font-semibold text-[#354139]">{users.length ? 'No active departments yet' : 'No active members yet'}</p>
                <p className="mt-2 text-sm leading-6 text-[#8a948c]">{users.length ? 'Create or activate a department before assigning contributors.' : 'Students and staff appear here after their first authorized sign-in.'}</p>
              </div>
            )}
          </section>

          <section className="min-w-0 overflow-hidden rounded-3xl border border-[#e6ebe5] bg-white shadow-[0_10px_30px_rgba(29,48,35,0.045)]">
            <div className="flex flex-col gap-4 border-b border-[#edf0ed] p-5 sm:flex-row sm:items-center sm:justify-between sm:px-7 sm:py-6">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#bd873b]">Current access</p>
                <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#202923]">Department publishers</h2>
                <p className="mt-1 text-sm text-[#8a948c]">Department heads and assigned contributors.</p>
              </div>
              <span className="inline-flex w-fit items-center gap-2 rounded-full bg-[#edf5ef] px-3 py-1.5 text-xs font-semibold text-[#3d7552]">
                <ShieldCheck size={14} /> {assignments.length} with access
              </span>
            </div>

            <div className="grid gap-3 border-b border-[#edf0ed] bg-[#fbfcfa] p-4 sm:grid-cols-[minmax(0,1fr)_220px] sm:px-7">
              <label className="relative block">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#98a199]" />
                <span className="sr-only">Search publishers</span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search a member or department"
                  className="w-full rounded-xl border border-[#e1e8e0] bg-white py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-[#498160] focus:ring-2 focus:ring-[#498160]/10"
                />
              </label>
              <label>
                <span className="sr-only">Filter by department</span>
                <select
                  value={departmentFilter}
                  onChange={(event) => setDepartmentFilter(event.target.value)}
                  className="w-full rounded-xl border border-[#e1e8e0] bg-white px-3 py-2.5 text-sm text-[#526258] outline-none focus:border-[#498160]"
                >
                  <option value="">All departments</option>
                  {departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}
                </select>
              </label>
            </div>

            {visibleAssignments.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px] text-left text-sm">
                  <thead className="bg-white text-[10px] uppercase tracking-[0.14em] text-[#849087]">
                    <tr>
                      <th className="px-6 py-3.5 font-semibold sm:px-7">Member</th>
                      <th className="px-5 py-3.5 font-semibold">Department</th>
                      <th className="px-5 py-3.5 font-semibold">Role</th>
                      <th className="px-5 py-3.5 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef1ee]">
                    {visibleAssignments.map((assignment) => (
                      <tr key={assignment.id} className="transition hover:bg-[#fbfcfb]">
                        <td className="px-6 py-4 sm:px-7">
                          <p className="font-semibold text-[#354139]">{assignment.user_name || 'Name not provided'}</p>
                          <p className="mt-1 text-xs text-[#849087]">{assignment.user_email}</p>
                        </td>
                        <td className="px-5 py-4 text-[#526258]">{assignment.department_name}</td>
                        <td className="px-5 py-4">
                          <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${assignment.role === 'head' ? 'bg-[#fbf6e5] text-[#94721b]' : 'bg-[#eaf4ed] text-[#3d7552]'}`}>
                            {assignment.role === 'head' ? 'Department head' : 'Contributor'}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          {assignment.role === 'head' ? (
                            <span className="text-xs text-[#9aa39b]">Managed by department</span>
                          ) : (
                            <button
                              type="button"
                              disabled={busyAssignment === assignment.id}
                              onClick={() => removeContributor(assignment)}
                              aria-label={`Remove ${assignment.user_name || assignment.user_email} from ${assignment.department_name}`}
                              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#f1ddd5] px-3 text-xs font-semibold text-[#a94f2f] transition hover:bg-[#fff0e8] disabled:opacity-55"
                            >
                              {busyAssignment === assignment.id ? <LoaderCircle size={14} className="animate-spin" /> : <Trash2 size={14} />}
                              Remove
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="flex min-h-64 flex-col items-center justify-center px-6 py-12 text-center">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[#edf5ef] text-[#498160]"><Users size={23} /></span>
                <p className="mt-4 font-semibold text-[#354139]">{search || departmentFilter ? 'No matching publishers' : 'No contributors assigned yet'}</p>
                <p className="mt-2 max-w-sm text-sm leading-6 text-[#8a948c]">
                  {search || departmentFilter ? 'Try another search or department.' : 'Choose an active member and department to give them publishing access.'}
                </p>
              </div>
            )}
          </section>
        </div>

      </div>
    </main>
  );
}
