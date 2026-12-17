'use client';

import { Suspense, useState, useRef, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { useSession } from 'next-auth/react';
import { Camera, Clapperboard, ImagePlus, Loader2, Send, Shield, Sparkles, X } from 'lucide-react';

const uploadModes = [
  { value: 'post', label: 'Post', icon: ImagePlus },
  { value: 'story', label: 'Story', icon: Camera },
  { value: 'reel', label: 'Video', icon: Clapperboard },
];

const imageTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const videoTypes = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm'];
const quickEmojis = ['✨', '💚', '🙌', '🥰', '🎉', '🌿', '😊', '🫶'];

function CreateComposer({ initialMode }) {
  const { data: session } = useSession();
  const router = useRouter();
  const fileRef = useRef(null);
  const [mode, setMode] = useState(initialMode);
  const [content, setContent] = useState('');
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [students, setStudents] = useState([]);
  const [studentsLoaded, setStudentsLoaded] = useState(false);
  const [departmentsLoaded, setDepartmentsLoaded] = useState(false);
  const [departmentId, setDepartmentId] = useState('');
  const [visibility, setVisibility] = useState('public');
  const [audienceUserIds, setAudienceUserIds] = useState([]);
  const [audienceSearch, setAudienceSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (mode !== 'post') return undefined;
    const controller = new AbortController();
    fetch('/api/departments', { signal: controller.signal })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not load departments.');
        setDepartments(payload.data.filter((department) => department.can_post));
        setDepartmentsLoaded(true);
      })
      .catch((reason) => {
        if (reason.name !== 'AbortError') {
          setError(reason.message || 'Could not load departments.');
          setDepartmentsLoaded(true);
        }
      });
    fetch('/api/members', { signal: controller.signal })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not load students.');
        setStudents(payload.data.filter((person) => person.account_type === 'STUDENT' && person.can_message && person.user_id));
        setStudentsLoaded(true);
      })
      .catch((reason) => {
        if (reason.name !== 'AbortError') {
          setError(reason.message || 'Could not load students.');
          setStudentsLoaded(true);
        }
      });
    return () => controller.abort();
  }, [mode]);

  const changeMode = (nextMode) => {
    previews.forEach((preview) => URL.revokeObjectURL(preview.url));
    setFiles([]);
    setPreviews([]);
    setMode(nextMode);
    setError('');
    if (nextMode === 'post') {
      setDepartmentsLoaded(false);
      setVisibility('public');
      setDepartmentId('');
      setAudienceUserIds([]);
    }
  };

  const handleFiles = (e) => {
    const selected = Array.from(e.target.files);
    e.target.value = '';
    const allowedTypes = mode === 'reel' ? videoTypes : [...imageTypes, ...videoTypes];
    if (selected.some((file) => !allowedTypes.includes(file.type))) {
      setError(mode === 'reel'
        ? 'Reels must be an MP4, MOV, AVI, or WebM video.'
        : 'Choose a JPG, PNG, GIF, WebP, MP4, MOV, AVI, or WebM file.');
      return;
    }
    if (mode !== 'post' && selected.length > 1) {
      setError('Stories and reels can contain one file at a time.');
      return;
    }
    if (mode === 'post' && files.length + selected.length > 5) {
      setError('Choose up to five photos or videos for one post.');
      return;
    }
    if (selected.some((file) => file.size > (file.type.startsWith('video/') ? 100 : 10) * 1024 * 1024)) {
      setError('Photos must be 10 MB or smaller, and videos must be 100 MB or smaller.');
      return;
    }

    setError('');
    setFiles((prev) => [...prev, ...selected]);
    selected.forEach(file => {
      const url = URL.createObjectURL(file);
      setPreviews(prev => [...prev, { url, type: file.type.startsWith('video/') ? 'video' : 'image' }]);
    });
  };

  const removeFile = (index) => {
    const preview = previews[index];
    if (preview) URL.revokeObjectURL(preview.url);
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const addQuickEmoji = (emoji) => {
    const maxLength = mode === 'story' ? 500 : 5000;
    setContent((current) => current.length + emoji.length <= maxLength ? `${current}${emoji}` : current);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (mode === 'post' && !content.trim() && files.length === 0) {
      setError('Add a message or choose at least one photo or video.');
      return;
    }
    if (mode === 'story' && content.trim().length > 500) {
      setError('Story captions must be 500 characters or fewer.');
      return;
    }
    if (mode === 'post' && visibility === 'selected' && !audienceUserIds.length) {
      setError('Choose at least one student who can view this post.');
      return;
    }
    if (mode !== 'post' && files.length === 0) {
      setError(mode === 'story' ? 'Choose a photo or video for your story.' : 'Choose a video for your reel.');
      return;
    }
    setSubmitting(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append(mode === 'post' ? 'content' : 'caption', content.trim());
      if (mode === 'post') {
        formData.append('visibility', visibility);
        if (visibility === 'department' && departmentId) formData.append('departmentId', departmentId);
        if (visibility === 'selected') formData.append('audienceUserIds', JSON.stringify(audienceUserIds));
        files.forEach((file) => formData.append('media', file));
      } else {
        formData.append(mode === 'story' ? 'media' : 'video', files[0]);
      }

      const endpoint = mode === 'post' ? '/api/posts' : `/api/${mode === 'story' ? 'stories' : 'reels'}`;
      const res = await fetch(endpoint, { method: 'POST', body: formData });
      const payload = await res.json();
      if (!res.ok || !payload.success) throw new Error(payload.error || 'Your content could not be published.');
      router.push(mode === 'reel' ? '/reels' : '/feed');
      router.refresh();
    } catch (reason) {
      setError(reason.message || 'Your content could not be published.');
      setSubmitting(false);
    }
  };

  const visibleAudienceStudents = students.filter((student) => !audienceSearch.trim()
    || [student.name, student.username].some((value) => value?.toLowerCase().includes(audienceSearch.trim().toLowerCase())));

  return (
    <div className="mx-auto w-full max-w-[1180px] px-5 py-7 sm:px-8 sm:py-9 lg:px-10 lg:py-11">
      <header className="relative isolate mb-7 overflow-hidden rounded-[1.75rem] bg-[#173c2b] px-6 py-7 text-white shadow-[0_20px_55px_rgba(23,60,43,0.15)] sm:px-8 sm:py-9 lg:px-10">
        <div className="pointer-events-none absolute -right-14 -top-24 -z-10 h-64 w-64 rounded-full border border-white/10" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-2 -top-16 -z-10 h-48 w-48 rounded-full border border-white/10" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-28 right-1/4 -z-10 h-56 w-56 rounded-full bg-[#d8b040]/15 blur-3xl" aria-hidden="true" />
        <p className="relative inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#f4c27e] sm:text-xs">
          <Sparkles size={15} aria-hidden="true" /> Make a memory
        </p>
        <h1 className="relative mt-3 max-w-3xl font-serif text-3xl leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
          Create something to share.
        </h1>
        <p className="relative mt-3 max-w-2xl text-sm leading-6 text-white/75 sm:text-base">
          Your voice and moments make our community feel closer.
        </p>
      </header>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px] xl:gap-7">
      <form onSubmit={submit} className="overflow-hidden rounded-3xl border border-[#e5ebe4] bg-white shadow-sm">
        <div className="p-5">
          <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#f4f6f2] p-1.5" role="tablist" aria-label="Choose what to create">
            {uploadModes.map(({ value, label, icon: Icon }) => (
              <button key={value} type="button" role="tab" aria-selected={mode === value} onClick={() => changeMode(value)}
                className={`flex items-center justify-center gap-2 rounded-xl px-2 py-3 text-sm font-semibold transition ${mode === value ? 'bg-white text-[#326447] shadow-sm' : 'text-[#7a857c] hover:text-[#354139]'}`}>
                <Icon size={17} /> {label}
              </button>
            ))}
          </div>

          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full overflow-hidden bg-vc-green/10 shrink-0">
              {session?.user?.image ? (
                <Image src={session.user.image} alt="" width={40} height={40} className="rounded-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-vc-green font-semibold text-sm">
                  {session?.user?.name?.[0]}
                </div>
              )}
            </div>
            <textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder={mode === 'story' ? 'Add a little context to your story…' : 'Share a thought, a celebration, or a moment from your day…'}
              className="min-h-[150px] flex-1 resize-y rounded-xl border-0 bg-transparent p-2 text-[15px] leading-relaxed text-[#354139] outline-none placeholder:text-[#9aa39b]"
              maxLength={mode === 'story' ? 500 : 5000}
            />
          </div>
          <div className="mt-2 flex items-center justify-between gap-3">
            {mode === 'story' && (
              <div className="flex flex-wrap gap-1" aria-label="Add an emoji">
                {quickEmojis.map((emoji) => (
                  <button key={emoji} type="button" onClick={() => addQuickEmoji(emoji)}
                    aria-label={`Add ${emoji}`} className="grid h-8 w-8 place-items-center rounded-lg text-base transition hover:bg-[#f4f7f3]">
                    {emoji}
                  </button>
                ))}
              </div>
            )}
            <p className="ml-auto shrink-0 text-xs text-[#9aa39b]">{content.length}/{mode === 'story' ? 500 : 5000}</p>
          </div>

          {previews.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-2">
              {previews.map((p, i) => (
                <div key={i} className="relative rounded-xl overflow-hidden bg-gray-100 aspect-square">
                  {p.type === 'video' ? (
                    <video src={p.url} className="h-full w-full object-cover" muted playsInline />
                  ) : (
                    <Image src={p.url} alt="" width={400} height={400} unoptimized className="h-full w-full object-cover" />
                  )}
                  <button type="button" aria-label={`Remove ${files[i]?.name || 'file'}`} onClick={() => removeFile(i)}
                    className="absolute top-2 right-2 w-7 h-7 bg-black/60 rounded-full flex items-center justify-center text-white hover:bg-black/80">
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 border-t border-[#edf0ed] px-5 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <input ref={fileRef} type="file" accept={mode === 'reel' ? 'video/mp4,video/quicktime,video/x-msvideo,video/webm' : 'image/jpeg,image/png,image/gif,image/webp,video/mp4,video/quicktime,video/x-msvideo,video/webm'} multiple={mode === 'post'} onChange={handleFiles} className="sr-only" />
            <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 rounded-xl border border-[#dfe7df] px-3 py-2 text-sm font-medium text-[#526258] transition hover:bg-[#f4f7f3]">
              <ImagePlus size={17} className="text-[#498160]" /> {mode === 'reel' ? 'Choose video' : mode === 'story' ? 'Add photo, GIF or video' : 'Add media'}
            </button>

            {mode === 'post' && (
              <label htmlFor="post-audience" className="flex items-center gap-2 text-xs font-medium text-[#77827a]">
                Audience
                <select id="post-audience" value={visibility} onChange={(event) => {
                  setVisibility(event.target.value);
                  setDepartmentId('');
                  setAudienceUserIds([]);
                }} className="max-w-[190px] rounded-xl border border-[#dfe7df] bg-white px-2.5 py-2 text-xs text-[#526258] outline-none focus:border-[#78a889]">
                  <option value="public">Everyone</option>
                  {departments.length > 0 && <option value="department">A department</option>}
                  <option value="selected">Selected students</option>
                </select>
              </label>
            )}

            {mode === 'post' && visibility === 'department' && departments.length > 0 && (
              <label htmlFor="post-department" className="flex items-center gap-2 text-xs font-medium text-[#77827a]">
                Department
                <select id="post-department" required value={departmentId} onChange={(event) => setDepartmentId(event.target.value)} className="max-w-[190px] rounded-xl border border-[#dfe7df] bg-white px-2.5 py-2 text-xs text-[#526258] outline-none focus:border-[#78a889]">
                  <option value="">Choose one</option>
                  {departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}
                </select>
              </label>
            )}

            {mode === 'post' && visibility === 'selected' && (
              <span className="text-xs font-medium text-[#77827a]">{audienceUserIds.length} students selected</span>
            )}
          </div>

          {mode === 'post' && visibility === 'selected' && (
            <div className="border-t border-[#edf0ed] px-5 py-4">
              <label htmlFor="audience-search" className="mb-2 block text-xs font-semibold text-[#526258]">Choose students who can see this post</label>
              <input id="audience-search" type="search" value={audienceSearch} onChange={(event) => setAudienceSearch(event.target.value)}
                placeholder="Search active students" className="mb-3 w-full rounded-xl border border-[#dfe7df] px-3 py-2.5 text-sm outline-none focus:border-[#78a889]" />
              <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-[#edf0ed] p-2">
                {visibleAudienceStudents.map((student) => (
                    <label key={student.user_id} className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-sm text-[#354139] hover:bg-[#f4f7f3]">
                      <input type="checkbox" checked={audienceUserIds.includes(student.user_id)}
                        onChange={(event) => setAudienceUserIds((current) => event.target.checked
                          ? current.length < 50 ? [...current, student.user_id] : current
                          : current.filter((id) => id !== student.user_id))}
                        disabled={!audienceUserIds.includes(student.user_id) && audienceUserIds.length >= 50}
                        className="h-4 w-4 accent-[#498160]" />
                      <span className="min-w-0 flex-1 truncate">{student.name || 'Student'}</span>
                      <span className="text-xs text-[#8a948c]">{student.username ? `@${student.username}` : ''}</span>
                    </label>
                  ))}
                {!studentsLoaded && <p role="status" className="px-2 py-3 text-xs text-[#8a948c]">Loading active students…</p>}
                {studentsLoaded && !visibleAudienceStudents.length && (
                  <p className="px-2 py-3 text-xs text-[#8a948c]">
                    {students.length ? 'No students match your search.' : 'No active students are available yet.'}
                  </p>
                )}
              </div>
              <p className="mt-2 text-xs text-[#8a948c]">Only the students you select can see this post. Stories remain public to the community.</p>
            </div>
          )}

          {mode === 'post' && visibility === 'department' && departmentsLoaded && departments.length === 0 && (
            <p className="mt-3 text-xs leading-5 text-[#8a948c]">
              Department posts are available to assigned contributors and department heads. You can still share with everyone.
            </p>
          )}

          <button type="submit" disabled={submitting || (!content.trim() && files.length === 0)}
            className="flex items-center gap-2 bg-vc-green text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-vc-green-dark transition-all disabled:opacity-50 disabled:cursor-not-allowed">
            {submitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            {submitting ? 'Publishing…' : `Publish ${mode}`}
          </button>
        </div>

        {error && <div className="px-5 pb-3"><p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p></div>}
      </form>
      <aside className="relative isolate h-fit overflow-hidden rounded-[1.75rem] bg-[#183d2c] p-6 text-white shadow-[0_16px_40px_rgba(23,60,43,0.12)] sm:p-7">
        <div className="pointer-events-none absolute -right-12 -top-12 -z-10 h-40 w-40 rounded-full border border-white/10" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-20 -left-12 -z-10 h-44 w-44 rounded-full bg-[#d8b040]/10 blur-2xl" aria-hidden="true" />
        <p className="relative text-[10px] font-semibold uppercase tracking-[0.18em] text-[#f4b36e]">A little reminder</p>
        <h2 className="relative mt-3 font-serif text-2xl font-semibold">This is our shared home.</h2>
        <p className="mt-3 text-sm leading-6 text-white/75">Share moments you’re happy for your intended audience to see. Stories disappear after 24 hours.</p>
        <p className="mt-5 flex items-center gap-2 text-xs text-white/70"><Shield size={14} className="text-[#f4b36e]" /> Keep our community welcoming.</p>
        <div className="mt-6 flex items-center gap-2 text-sm font-semibold text-[#f7bd78]"><Sparkles size={16} /> One village. One family.</div>
      </aside>
      </div>
    </div>
  );
}

export default function CreatePage() {
  return <Suspense fallback={<div className="p-10 text-center text-sm text-[#77827a]">Loading composer…</div>}><CreateComposerFromQuery /></Suspense>;
}

function CreateComposerFromQuery() {
  const searchParams = useSearchParams();
  const requestedMode = searchParams.get('type');
  const initialMode = uploadModes.some(({ value }) => value === requestedMode) ? requestedMode : 'post';
  return <CreateComposer key={initialMode} initialMode={initialMode} />;
}
