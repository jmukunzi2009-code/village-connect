'use client';

import Link from 'next/link';
import { useState } from 'react';
import Image from 'next/image';
import {
  ArrowLeft, Ban, Building2, Check, LoaderCircle, MailPlus,
  Pencil, RotateCcw, Save, Search, ShieldAlert, Trash2, Users, X,
} from 'lucide-react';

function statusFor(student) {
  if (student.invitation_status === 'revoked') return ['Revoked', 'bg-[#fff0e8] text-[#b65d2d]'];
  if (student.user_status === 'suspended') return ['Suspended', 'bg-[#fff0e8] text-[#b65d2d]'];
  if (student.user_status === 'deactivated') return ['Deactivated', 'bg-[#f1f2f1] text-[#68746b]'];
  if (student.user_id) return ['Active member', 'bg-[#eaf4ed] text-[#3d7552]'];
  if (student.invitation_status === 'used') return ['Signed in', 'bg-[#edf3f8] text-[#55758f]'];
  return ['Invitation sent', 'bg-[#fbf6e5] text-[#94721b]'];
}

export default function StudentsClient({ initialStudents, departments }) {
  const [students, setStudents] = useState(initialStudents);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ name: '', email: '', classOrGrade: '', studentId: '', departmentId: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editingStudentId, setEditingStudentId] = useState(null);
  const [emailDraft, setEmailDraft] = useState('');
  const [actionStudentId, setActionStudentId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const filteredStudents = students.filter((student) => {
    const term = search.trim().toLowerCase();
    return !term || [student.name, student.email, student.class_or_grade, student.student_id]
      .some((value) => value?.toLowerCase().includes(term));
  });

  async function addStudent(event) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      const response = await fetch('/api/admin/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not create the invitation.');

      const departmentName = departments.find((department) => department.id === form.departmentId)?.name || null;
      setStudents((current) => [{
        ...result.data,
        invitation_status: result.data.status,
        department_name: departmentName,
      }, ...current]);
      setForm({ name: '', email: '', classOrGrade: '', studentId: '', departmentId: '' });
      setSuccess('Invitation created. The student can now sign in with this Google email.');
    } catch (requestError) {
      setError(requestError.message || 'The invitation could not be created.');
    } finally {
      setSubmitting(false);
    }
  }

  async function updateStudent(student, action, departmentId = null) {
    if (action === 'revoke' && !window.confirm(`Revoke access for ${student.name || student.email}? They will no longer be able to use the community.`)) {
      return;
    }

    setActionStudentId(student.id);
    setActionError('');
    setActionSuccess('');
    try {
      const response = await fetch(`/api/admin/students/${student.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(action === 'update_email'
          ? { action, email: emailDraft }
          : action === 'update_department'
            ? { action, departmentId }
            : { action }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || 'Could not update this student.');

      setStudents((current) => current.map((item) => item.id === student.id
        ? { ...item, ...result.data }
        : item));
      if (action === 'update_email') {
        setEditingStudentId(null);
        setActionSuccess('Student email updated.');
      } else if (action === 'suspend') {
        setActionSuccess('Student account suspended.');
      } else if (action === 'reactivate') {
        setActionSuccess('Student account reactivated.');
      } else if (action === 'update_department') {
        setActionSuccess(`${student.name || 'Student'}'s department updated.`);
      } else {
        setActionSuccess('Student access revoked.');
      }
    } catch (requestError) {
      setActionError(requestError.message || 'Could not update this student.');
    } finally {
      setActionStudentId(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f8f6] px-5 py-8 sm:px-8 lg:px-14 lg:py-11 xl:px-16">
      <div className="mx-auto max-w-[1600px]">
        <Link href="/admin" className="inline-flex items-center gap-2 text-sm font-medium text-[#68746b] transition hover:text-[#3d7552]">
          <ArrowLeft size={16} /> Administration overview
        </Link>
        <header className="mt-5 flex flex-col gap-3 border-b border-[#e7ebe7] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#498160]">Member access</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#202923] sm:text-4xl">Students & invitations</h1>
            <p className="mt-2 text-sm leading-6 text-[#68746b]">Only invited email addresses can join this private community.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#4c5a50] ring-1 ring-[#e9ede9]">
              <Users size={16} className="text-[#498160]" /> {students.length.toLocaleString()} records
            </div>
            {students.some((student) => Number(student.pending_reports) > 0) && (
              <div className="inline-flex items-center gap-2 rounded-full bg-[#fff0e8] px-4 py-2 text-sm font-semibold text-[#a94f2f]">
                <ShieldAlert size={16} /> {students.reduce((total, student) => total + Number(student.pending_reports || 0), 0).toLocaleString()} open reports
              </div>
            )}
          </div>
        </header>

        {(actionError || actionSuccess) && (
          <p role={actionError ? 'alert' : 'status'} className={`mt-5 rounded-xl border px-4 py-3 text-sm ${actionError ? 'border-[#f2d4c7] bg-[#fff7f2] text-[#9d4f32]' : 'border-[#cfe3d3] bg-[#f1f8f2] text-[#326447]'}`}>
            {actionError || actionSuccess}
          </p>
        )}

        <div className="mt-7 grid items-start gap-7 xl:grid-cols-[minmax(0,1.5fr)_minmax(360px,0.65fr)]">
          <section className="overflow-hidden rounded-2xl border border-[#e9ede9] bg-white shadow-[0_6px_24px_rgba(29,48,35,0.035)]">
            <div className="flex flex-col gap-4 border-b border-[#eef1ee] p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-semibold text-[#202923]">Authorized students</h2>
                <p className="mt-1 text-sm text-[#8a948c]">Edit emails, review open reports, and manage account access.</p>
              </div>
              <label className="relative block sm:w-64">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#98a199]" />
                <span className="sr-only">Search students</span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search students"
                  className="w-full rounded-xl border border-[#e5eae5] bg-[#fbfcfb] py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-[#498160] focus:ring-2 focus:ring-[#498160]/10"
                />
              </label>
            </div>

            {filteredStudents.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] text-left text-sm">
                  <thead className="bg-[#fafbfa] text-xs uppercase tracking-wide text-[#849087]">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Student</th>
                      <th className="px-5 py-3 font-semibold">Class / grade</th>
                      <th className="px-5 py-3 font-semibold">Department</th>
                      <th className="px-5 py-3 font-semibold">Reports</th>
                      <th className="px-5 py-3 font-semibold">Access</th>
                      <th className="px-5 py-3 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef1ee]">
                    {filteredStudents.map((student) => {
                      const [label, style] = statusFor(student);
                      return (
                        <tr key={student.id} className="transition hover:bg-[#fbfcfb]">
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-[#edf5ef] text-sm font-semibold text-[#498160]">
                                {student.user_image
                                  ? <Image src={student.user_image} alt="" width={40} height={40} unoptimized className="h-full w-full object-cover" />
                                  : student.name?.[0]?.toUpperCase() || '?'}
                              </span>
                              <div className="min-w-0">
                                <p className="font-semibold text-[#354139]">{student.name || 'Name not provided'}</p>
                                {editingStudentId === student.id ? (
                                  <form onSubmit={(event) => { event.preventDefault(); updateStudent(student, 'update_email'); }} className="mt-1 flex items-center gap-1.5">
                                    <input
                                      type="email"
                                      required
                                      maxLength={254}
                                      autoFocus
                                      aria-label={`New email for ${student.name || 'student'}`}
                                      value={emailDraft}
                                      onChange={(event) => setEmailDraft(event.target.value)}
                                      className="min-w-0 rounded-lg border border-[#dfe7df] px-2 py-1 text-xs outline-none focus:border-[#498160]"
                                    />
                                    <button type="submit" disabled={actionStudentId === student.id} aria-label="Save email" title="Save email" className="rounded-md p-1.5 text-[#3d7552] hover:bg-[#edf5ef] disabled:opacity-50">
                                      {actionStudentId === student.id ? <LoaderCircle size={15} className="animate-spin" /> : <Save size={15} />}
                                    </button>
                                    <button type="button" onClick={() => setEditingStudentId(null)} aria-label="Cancel email edit" title="Cancel" className="rounded-md p-1.5 text-[#849087] hover:bg-[#f1f2f1]">
                                      <X size={15} />
                                    </button>
                                  </form>
                                ) : (
                                  <p className="mt-1 text-xs text-[#849087]">{student.email}</p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4 text-[#68746b]">{student.class_or_grade || '—'}</td>
                          <td className="px-5 py-4">
                            <select
                              value={student.department_id || ''}
                              disabled={actionStudentId === student.id}
                              onChange={(event) => updateStudent(student, 'update_department', event.target.value)}
                              aria-label={`Change department for ${student.name || student.email}`}
                              className="max-w-[190px] rounded-lg border border-[#e5eae5] bg-white px-2.5 py-2 text-xs text-[#526258] outline-none focus:border-[#498160] disabled:opacity-60"
                            >
                              <option value="">No department</option>
                              {departments.map((department) => (
                                <option key={department.id} value={department.id}>{department.name}</option>
                              ))}
                            </select>
                          </td>
                          <td className="px-5 py-4">
                            {Number(student.pending_reports) > 0
                              ? <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff0e8] px-2.5 py-1 text-xs font-semibold text-[#a94f2f]"><ShieldAlert size={13} /> {student.pending_reports} open</span>
                              : <span className="text-xs text-[#9aa39b]">None</span>}
                          </td>
                          <td className="px-5 py-4">
                            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${style}`}>{label}</span>
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={actionStudentId === student.id}
                                onClick={() => { setEditingStudentId(student.id); setEmailDraft(student.email); setActionError(''); }}
                                aria-label={`Edit ${student.name || 'student'} email`}
                                title="Edit email"
                                className="rounded-lg border border-[#e5eae5] p-2 text-[#526258] transition hover:bg-[#f4f7f3] disabled:opacity-50"
                              >
                                <Pencil size={15} />
                              </button>
                              {student.user_id && student.user_status !== 'suspended' && student.invitation_status !== 'revoked' && (
                                <button
                                  type="button"
                                  disabled={actionStudentId === student.id}
                                  onClick={() => updateStudent(student, 'suspend')}
                                  aria-label={`Suspend ${student.name || 'student'}`}
                                  title={Number(student.pending_reports) > 0 ? 'Suspend reported student' : 'Suspend account'}
                                  className="rounded-lg border border-[#f2d4c7] p-2 text-[#a94f2f] transition hover:bg-[#fff7f2] disabled:opacity-50"
                                >
                                  <Ban size={15} />
                                </button>
                              )}
                              {student.user_id && student.user_status !== 'active' && student.invitation_status !== 'revoked' && (
                                <button
                                  type="button"
                                  disabled={actionStudentId === student.id}
                                  onClick={() => updateStudent(student, 'reactivate')}
                                  aria-label={`Reactivate ${student.name || 'student'}`}
                                  title="Reactivate account"
                                  className="rounded-lg border border-[#cfe3d3] p-2 text-[#3d7552] transition hover:bg-[#f1f8f2] disabled:opacity-50"
                                >
                                  <RotateCcw size={15} />
                                </button>
                              )}
                              {student.invitation_status !== 'revoked' && (
                                <button
                                  type="button"
                                  disabled={actionStudentId === student.id}
                                  onClick={() => updateStudent(student, 'revoke')}
                                  aria-label={`Revoke access for ${student.name || 'student'}`}
                                  title="Revoke access"
                                  className="rounded-lg border border-[#e5eae5] p-2 text-[#849087] transition hover:border-[#f2d4c7] hover:bg-[#fff7f2] hover:text-[#a94f2f] disabled:opacity-50"
                                >
                                  <Trash2 size={15} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="px-5 py-12 text-center">
                <p className="font-medium text-[#4c5a50]">{search ? 'No matching students' : 'No students authorized yet'}</p>
                <p className="mt-1 text-sm text-[#8a948c]">{search ? 'Try another name, email, or class.' : 'Create the first invitation using the form.'}</p>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[#e9ede9] bg-white p-6 shadow-[0_6px_24px_rgba(29,48,35,0.035)]">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#edf5ef] text-[#3d7552]">
                <MailPlus size={19} />
              </span>
              <div>
                <h2 className="font-semibold text-[#202923]">Authorize a student</h2>
                <p className="mt-1 text-sm leading-5 text-[#7a857c]">Their account is created after their first Google sign-in. Department publishing access is assigned separately.</p>
              </div>
            </div>

            <form onSubmit={addStudent} className="mt-6 space-y-4">
              <label className="block text-sm font-medium text-[#4c5a50]">
                Email address <span className="text-[#c05a42]">*</span>
                <input
                  required
                  type="email"
                  maxLength={254}
                  autoComplete="email"
                  value={form.email}
                  onChange={(event) => setForm({ ...form, email: event.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#e5eae5] px-3.5 py-3 text-sm outline-none focus:border-[#498160] focus:ring-2 focus:ring-[#498160]/10"
                  placeholder="student@example.com"
                />
              </label>
              <label className="block text-sm font-medium text-[#4c5a50]">
                Official name
                <input
                  type="text"
                  maxLength={255}
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#e5eae5] px-3.5 py-3 text-sm outline-none focus:border-[#498160] focus:ring-2 focus:ring-[#498160]/10"
                  placeholder="Leave blank if unknown"
                />
              </label>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                <label className="block text-sm font-medium text-[#4c5a50]">
                  Class / grade
                  <input
                    type="text"
                    maxLength={100}
                    value={form.classOrGrade}
                    onChange={(event) => setForm({ ...form, classOrGrade: event.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-[#e5eae5] px-3.5 py-3 text-sm outline-none focus:border-[#498160] focus:ring-2 focus:ring-[#498160]/10"
                  />
                </label>
                <label className="block text-sm font-medium text-[#4c5a50]">
                  Student ID
                  <input
                    type="text"
                    maxLength={100}
                    value={form.studentId}
                    onChange={(event) => setForm({ ...form, studentId: event.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-[#e5eae5] px-3.5 py-3 text-sm outline-none focus:border-[#498160] focus:ring-2 focus:ring-[#498160]/10"
                  />
                </label>
              </div>
              <label className="block text-sm font-medium text-[#4c5a50]">
                Starting department <span className="font-normal text-[#8a948c]">(optional)</span>
                <select
                  value={form.departmentId}
                  onChange={(event) => setForm({ ...form, departmentId: event.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#e5eae5] bg-white px-3.5 py-3 text-sm outline-none focus:border-[#498160] focus:ring-2 focus:ring-[#498160]/10"
                >
                  <option value="">No department</option>
                  {departments.map((department) => (
                    <option key={department.id} value={department.id}>{department.name}</option>
                  ))}
                </select>
                <span className="mt-1.5 block text-xs font-normal leading-5 text-[#8a948c]">
                  Adds them as a department member after sign-in. To let them publish there, grant contributor access in Department access.
                </span>
              </label>

              {error && <p role="alert" className="rounded-xl bg-[#fff0e8] px-3.5 py-3 text-sm text-[#a94f2f]">{error}</p>}
              {success && <p role="status" className="flex gap-2 rounded-xl bg-[#eaf4ed] px-3.5 py-3 text-sm text-[#3d7552]"><Check size={17} className="shrink-0" />{success}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#498160] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#3a6b4e] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#498160]"
              >
                {submitting ? <LoaderCircle size={17} className="animate-spin" /> : <MailPlus size={17} />}
                {submitting ? 'Creating invitation…' : 'Create invitation'}
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
