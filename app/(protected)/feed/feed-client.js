'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import BrandMark from '@/components/brand-mark';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Heart, MessageCircle, Send, Bookmark, MoreHorizontal,
  Plus, Calendar, MapPin, Megaphone, X,
  BookmarkCheck, Flag, ArrowRight, Pencil, Trash2, Loader2, CalendarDays,
  ChevronLeft, ChevronRight
} from 'lucide-react';

function timeAgo(date) {
  const seconds = Math.floor((new Date() - new Date(date)) / 1000);
  if (seconds < 60) return 'just now';
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d`;
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function StoryBar({ storyUsers, currentUser }) {
  return (
    <section aria-label="Community stories" className="rounded-3xl border border-[#e8ede8] bg-white p-5 shadow-[0_8px_28px_rgba(27,57,38,0.04)] dark:border-[#27332c] dark:bg-[#151d19] dark:shadow-none sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#bd873b]">Around the village</p>
          <h2 className="mt-1 text-base font-semibold text-[#20372a] dark:text-[#e8efea] sm:text-lg">Stories</h2>
        </div>
        <span className="text-xs font-medium text-[#8a948c] dark:text-[#8fa096]">Recent</span>
      </div>
      <div className="flex gap-5 overflow-x-auto hide-scrollbar">
        <Link href="/create?type=story" title="Add to your story" className="flex shrink-0 flex-col items-center gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vc-green">
          <div className="relative">
            <div className="flex h-[68px] w-[68px] items-center justify-center overflow-hidden rounded-full bg-[#f3f5f2] dark:bg-[#1c2822]">
              {currentUser.image ? (
                <Image src={currentUser.image} alt="" width={68} height={68} className="rounded-full object-cover" />
              ) : (
                <span className="text-xl font-semibold text-gray-400 dark:text-[#7d8f84]">{currentUser.name?.[0]}</span>
              )}
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-vc-green ring-2 ring-white dark:ring-[#151d19]">
              <Plus size={14} className="text-white" />
            </div>
          </div>
          <span className="max-w-[76px] truncate text-xs font-medium text-[#526258] dark:text-[#a9b8b0]">Your story</span>
        </Link>

        {storyUsers.map(user => (
          <Link key={user.id} href={`/stories/${(user.stories.find((story) => !story.viewed) || user.stories[0])?.id}`} title={`${user.name}'s story`} className="flex shrink-0 flex-col items-center gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vc-green">
            <div className={user.allViewed ? 'rounded-full p-[2px] bg-gray-300 dark:bg-[#3a4a41]' : 'story-ring'}>
              <div className="story-ring-inner">
                <div className="relative h-[60px] w-[60px] overflow-hidden rounded-full">
                  {user.image ? (
                    <Image src={user.image} alt="" width={60} height={60} className="rounded-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-vc-green/10 flex items-center justify-center text-vc-green font-semibold dark:text-[#8fd0ab]">
                      {user.name?.[0]}
                    </div>
                  )}
                  {user.stories.length > 1 && (
                    <span className="absolute bottom-0 right-0 grid h-5 min-w-5 place-items-center rounded-full border-2 border-white bg-[#173c2b] px-1 text-[9px] font-bold text-white dark:border-[#151d19]">
                      {user.stories.length}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <span className="max-w-[76px] truncate text-xs font-medium text-[#526258] dark:text-[#a9b8b0]">{user.name?.split(' ')[0]}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function EventTicker({ events }) {
  if (!events.length) return null;

  const renderEvent = (event) => {
    const date = new Date(`${String(event.date).slice(0, 10)}T12:00:00`);
    return (
      <Link
        key={event.id}
        href="/events"
        className="flex h-[88px] min-w-[min(100%,520px)] snap-start items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.07] px-4 transition-colors hover:bg-white/[0.12] sm:px-5"
      >
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#f4c27e] text-[#173c2b] shadow-sm">
          <span className="text-[9px] font-bold uppercase tracking-[0.12em]">{date.toLocaleDateString('en-US', { month: 'short' })}</span>
          <span className="text-xl font-bold leading-5">{date.getDate()}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[9px] font-semibold uppercase tracking-[0.18em] text-[#f4c27e]">Coming up in the village</span>
          <span className="mt-1 block truncate text-sm font-semibold text-white sm:text-base">{event.title}</span>
          <span className="mt-1 block truncate text-xs text-white/65">{event.location || event.description || 'Join your community for an upcoming event.'}</span>
        </span>
        <ArrowRight size={17} className="shrink-0 text-white/70" aria-hidden="true" />
      </Link>
    );
  };

  return (
    <section aria-label="Upcoming village events" className="relative isolate mb-6 overflow-hidden rounded-3xl bg-[#173c2b] p-4 text-white shadow-[0_16px_40px_rgba(23,60,43,0.12)] dark:bg-[#132a1f] dark:shadow-none sm:p-5">
      <div className="pointer-events-none absolute -right-12 -top-20 -z-10 h-48 w-48 rounded-full border border-white/10" aria-hidden="true" />
      <div className="mb-3 flex items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2.5">
          <CalendarDays size={16} className="text-[#f4c27e]" aria-hidden="true" />
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/80">Village noticeboard</h2>
        </div>
        <Link href="/events" className="text-xs font-semibold text-[#f4c27e] transition hover:text-white">All events</Link>
      </div>
      <div className="flex snap-x gap-2 overflow-x-auto rounded-2xl">
        {events.map(renderEvent)}
      </div>
    </section>
  );
}

export function PostCard({ post, currentUser }) {
  const [liked, setLiked] = useState(post.liked);
  const [likesCount, setLikesCount] = useState(post.likes_count);
  const [saved, setSaved] = useState(post.saved);
  const [postContent, setPostContent] = useState(post.content || '');
  const [showComments, setShowComments] = useState(false);
  const [comment, setComment] = useState('');
  const [comments, setComments] = useState([]);
  const [commentsCount, setCommentsCount] = useState(Number(post.comments_count) || 0);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentError, setCommentError] = useState('');
  const [showMenu, setShowMenu] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [editContent, setEditContent] = useState(post.content || '');
  const [manageBusy, setManageBusy] = useState(false);
  const [manageError, setManageError] = useState('');
  const [deleted, setDeleted] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportCategory, setReportCategory] = useState('inappropriate_content');
  const [reportDescription, setReportDescription] = useState('');
  const [reportError, setReportError] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [mediaPlaybackNotice, setMediaPlaybackNotice] = useState('');
  const [likeBusy, setLikeBusy] = useState(false);
  const [saveBusy, setSaveBusy] = useState(false);
  const [chatBusy, setChatBusy] = useState(false);
  const [reported, setReported] = useState(false);
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const router = useRouter();
  const media = typeof post.media === 'string' ? JSON.parse(post.media) : post.media;
  const canManage = Boolean(post.can_manage || post.author_id === currentUser.id);

  useEffect(() => {
    if (!showComments) return undefined;
    const controller = new AbortController();
    async function loadComments() {
      setLoadingComments(true);
      setCommentError('');
      try {
        const response = await fetch(`/api/comments?postId=${encodeURIComponent(post.id)}`, { signal: controller.signal, cache: 'no-store' });
        const payload = await response.json();
        if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not load comments.');
        setComments(payload.data);
      } catch (reason) {
        if (reason.name !== 'AbortError') setCommentError(reason.message || 'Could not load comments.');
      } finally {
        if (!controller.signal.aborted) setLoadingComments(false);
      }
    }
    loadComments();
    return () => controller.abort();
  }, [showComments, post.id]);

  const toggleLike = async () => {
    if (likeBusy) return;
    setLikeBusy(true);
    setActionError('');
    try {
      const response = await fetch('/api/posts/like', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId: post.id }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not update your like.');
      setLiked(payload.liked);
      setLikesCount(Number(payload.likesCount));
    } catch (reason) {
      setActionError(reason.message || 'Could not update your like.');
    } finally {
      setLikeBusy(false);
    }
  };

  const toggleSave = async () => {
    if (saveBusy) return;
    setSaveBusy(true);
    setActionError('');
    try {
      const response = await fetch('/api/posts/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId: post.id }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not update your saved posts.');
      setSaved(payload.saved);
    } catch (reason) {
      setActionError(reason.message || 'Could not update your saved posts.');
    } finally {
      setSaveBusy(false);
    }
  };

  const submitComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setCommentError('');
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId: post.id, content: comment }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Could not post your comment.');
      setComments((previous) => [...previous, { ...data.data, user_name: currentUser.name, user_image: currentUser.image }]);
      setCommentsCount((count) => count + 1);
      setComment('');
    } catch (reason) {
      setCommentError(reason.message || 'Could not post your comment.');
    }
  };

  const startConversation = async () => {
    setChatBusy(true);
    setActionError('');
    try {
      const response = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: post.author_id }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not start a conversation.');
      router.push(`/messages?chat=${payload.data.id}`);
    } catch (reason) {
      setActionError(reason.message || 'Could not start a conversation.');
    } finally {
      setChatBusy(false);
    }
  };

  const submitReport = async (event) => {
    event.preventDefault();
    if (!reportDescription.trim()) {
      setReportError('Please tell the moderators what concerns you about this post.');
      return;
    }
    setReportBusy(true);
    setReportError('');
    try {
      const response = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportedUserId: post.author_id,
          category: reportCategory,
          description: reportDescription.trim(),
          contentType: 'post',
          contentId: post.id,
        }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not send this report.');
      setReported(true);
      setShowReport(false);
    } catch (reason) {
      setReportError(reason.message || 'Could not send this report.');
    } finally {
      setReportBusy(false);
    }
  };

  const savePostEdit = async (event) => {
    event.preventDefault();
    setManageBusy(true);
    setManageError('');
    try {
      const response = await fetch(`/api/posts/${post.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: editContent }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not update this post.');
      setPostContent(payload.data.content || '');
      setShowEdit(false);
    } catch (reason) {
      setManageError(reason.message || 'Could not update this post.');
    } finally {
      setManageBusy(false);
    }
  };

  const removePost = async () => {
    setManageBusy(true);
    setManageError('');
    try {
      const response = await fetch(`/api/posts/${post.id}`, { method: 'DELETE' });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not delete this post.');
      setDeleted(true);
    } catch (reason) {
      setManageError(reason.message || 'Could not delete this post.');
    } finally {
      setManageBusy(false);
    }
  };

  if (deleted) return null;

  return (
    <article className="post-card overflow-hidden rounded-3xl border border-[#e8ede8] bg-white shadow-[0_8px_32px_rgba(27,57,38,0.045)] transition-shadow duration-300 hover:shadow-[0_14px_42px_rgba(27,57,38,0.08)] dark:border-[#27332c] dark:bg-[#151d19] dark:shadow-none dark:hover:shadow-none">
      {/* Header */}
      <div className="flex items-center justify-between p-5 sm:px-6">
        <Link href={`/profile/${post.author_id}`} className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full overflow-hidden bg-vc-green/10 dark:bg-[#498160]/20">
            {post.author_image ? (
              <Image src={post.author_image} alt="" width={40} height={40} className="rounded-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-vc-green font-semibold dark:text-[#8fd0ab]">
                {post.author_name?.[0]}
              </div>
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-[#20372a] dark:text-[#e8efea] sm:text-base">{post.author_name}</p>
              {post.department_name && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-vc-green/10 text-vc-green font-medium dark:bg-[#498160]/20 dark:text-[#8fd0ab]">
                  {post.department_name}
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 dark:text-[#8fa096]">{timeAgo(post.created_at)}</p>
          </div>
        </Link>
        <div className="relative">
          <button onClick={() => setShowMenu(!showMenu)} className="p-1 hover:bg-gray-100 rounded-full transition-colors dark:hover:bg-[#1b241f]">
            <MoreHorizontal size={20} className="text-gray-500 dark:text-[#8fa096]" />
          </button>
          {showMenu && (
            <div className="absolute right-0 top-full mt-1 bg-white rounded-xl shadow-xl border border-gray-100 py-1 min-w-[160px] z-10 animate-fade-in dark:border-[#27332c] dark:bg-[#1b241f]">
              {canManage && (
                <>
                  <button type="button" onClick={() => { setEditContent(postContent); setShowEdit(true); setShowMenu(false); setManageError(''); }}
                    className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 dark:text-[#c3cfc8] dark:hover:bg-[#212b26]">
                    <Pencil size={16} /> Edit post
                  </button>
                  <button type="button" onClick={() => { setShowDeleteConfirm(true); setShowMenu(false); setManageError(''); }}
                    className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10">
                    <Trash2 size={16} /> Delete post
                  </button>
                  <div className="my-1 border-t border-gray-100 dark:border-[#27332c]" />
                </>
              )}
              <button type="button" onClick={() => { toggleSave(); setShowMenu(false); }} disabled={saveBusy}
                className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 dark:text-[#c3cfc8] dark:hover:bg-[#212b26]">
                <Bookmark size={16} /> {saved ? 'Unsave' : 'Save Post'}
              </button>
              {post.author_id !== currentUser.id && (
                <button type="button" onClick={() => { setShowReport(true); setShowMenu(false); }} disabled={reported} className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-500/10">
                  <Flag size={16} /> {reported ? 'Reported' : 'Report'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Media */}
      {media && media.length > 0 && media[0]?.media_url && (
        <div className="relative overflow-hidden bg-[#101a14]">
          {media[activeMediaIndex]?.media_type === 'video' ? (
            <video key={media[activeMediaIndex].media_url} src={media[activeMediaIndex].media_url} controls muted playsInline preload="metadata"
              onMouseEnter={(event) => {
                event.currentTarget.play().then(() => setMediaPlaybackNotice('')).catch(() => {
                  setMediaPlaybackNotice('Use the video controls to start playback.');
                });
              }}
              onMouseLeave={(event) => event.currentTarget.pause()}
              className="mx-auto max-h-[min(78svh,720px)] w-full object-contain" />
          ) : (
            <Image src={media[activeMediaIndex]?.media_url} alt="" width={media[activeMediaIndex]?.width || 800} height={media[activeMediaIndex]?.height || 800}
              unoptimized sizes="(max-width: 740px) 100vw, 740px"
              className="mx-auto h-auto max-h-[min(78svh,720px)] w-full object-contain" />
          )}
          {mediaPlaybackNotice && media[activeMediaIndex]?.media_type === 'video' && (
            <p role="status" className="absolute left-4 right-4 top-4 rounded-xl bg-[#10291d]/75 px-3 py-2 text-center text-xs font-medium text-white backdrop-blur">
              {mediaPlaybackNotice}
            </p>
          )}
          {media.length > 1 && (
            <>
              <span aria-live="polite" className="absolute right-4 top-4 rounded-full bg-[#10291d]/75 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur">
                {activeMediaIndex + 1} / {media.length}
              </span>
              <button type="button" onClick={() => setActiveMediaIndex((index) => (index - 1 + media.length) % media.length)}
                aria-label="Show previous photo or video" className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-[#10291d]/70 text-white shadow-lg transition hover:bg-[#10291d]/90">
                <ChevronLeft size={22} />
              </button>
              <button type="button" onClick={() => setActiveMediaIndex((index) => (index + 1) % media.length)}
                aria-label="Show next photo or video" className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-[#10291d]/70 text-white shadow-lg transition hover:bg-[#10291d]/90">
                <ChevronRight size={22} />
              </button>
              <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[#10291d]/65 px-2.5 py-1.5" aria-label={`${media.length} photos and videos`}>
                {media.map((item, index) => (
                  <button key={item.id || item.media_url} type="button" onClick={() => setActiveMediaIndex(index)}
                    aria-label={`Show media ${index + 1}`} aria-current={activeMediaIndex === index ? 'true' : undefined}
                    className={`h-1.5 rounded-full transition-all ${activeMediaIndex === index ? 'w-5 bg-white' : 'w-1.5 bg-white/55 hover:bg-white/85'}`} />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="p-5 sm:px-6 sm:py-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button type="button" onClick={toggleLike} disabled={likeBusy} aria-label={liked ? 'Unlike post' : 'Like post'} className="group disabled:opacity-60">
              <Heart size={24} className={`transition-all ${liked ? 'fill-red-500 text-red-500 scale-110' : 'text-gray-700 hover:text-gray-900 dark:text-[#c3cfc8] dark:hover:text-white'}`}
                strokeWidth={liked ? 0 : 1.5} />
            </button>
            <button type="button" onClick={() => setShowComments(!showComments)} aria-label={showComments ? 'Hide comments' : 'Show comments'}>
              <MessageCircle size={24} className="text-gray-700 hover:text-gray-900 transition-colors dark:text-[#c3cfc8] dark:hover:text-white" strokeWidth={1.5} />
            </button>
            <button type="button" onClick={startConversation} disabled={chatBusy} aria-label={`Message ${post.author_name}`} className="disabled:opacity-60">
              <Send size={22} className="text-gray-700 hover:text-gray-900 transition-colors dark:text-[#c3cfc8] dark:hover:text-white" strokeWidth={1.5} />
            </button>
          </div>
          <button type="button" onClick={toggleSave} disabled={saveBusy} aria-label={saved ? 'Remove saved post' : 'Save post'} className="disabled:opacity-60">
            {saved ? (
              <BookmarkCheck size={24} className="text-vc-green fill-vc-green dark:text-[#8fd0ab] dark:fill-[#8fd0ab]" strokeWidth={0} />
            ) : (
              <Bookmark size={24} className="text-gray-700 hover:text-gray-900 transition-colors dark:text-[#c3cfc8] dark:hover:text-white" strokeWidth={1.5} />
            )}
          </button>
        </div>

        {likesCount > 0 && (
          <p className="mt-3 text-sm font-semibold text-[#26372c] dark:text-[#e2eae4]">{likesCount.toLocaleString()} {likesCount === 1 ? 'like' : 'likes'}</p>
        )}

        {postContent && (
          <p className="mt-2 text-sm leading-6 text-[#354139] dark:text-[#dfe8e1] sm:text-base">
            <Link href={`/profile/${post.author_id}`} className="font-semibold mr-1">{post.author_name}</Link>
            {postContent}
          </p>
        )}

        {commentsCount > 0 && (
          <button onClick={() => setShowComments(!showComments)}
            className="mt-2 text-sm text-gray-500 hover:text-gray-700 dark:text-[#8fa096] dark:hover:text-[#c3cfc8]">
            {showComments ? 'Hide comments' : `View all ${commentsCount} comments`}
          </button>
        )}

        <form onSubmit={submitComment} className="mt-3 flex items-center gap-2 border-t border-gray-100 pt-3 dark:border-[#27332c]">
          <input
            type="text"
            placeholder="Add a comment..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="flex-1 text-sm bg-transparent outline-none text-[#354139] placeholder:text-gray-400 dark:text-[#dfe8e1] dark:placeholder:text-[#7d8f84]"
          />
          {comment.trim() && (
            <button type="submit" className="text-vc-green font-semibold text-sm hover:text-vc-green-dark dark:text-[#8fd0ab] dark:hover:text-[#a6dcbd]">
              Post
            </button>
          )}
        </form>

        {actionError && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-500/10 dark:text-red-300">{actionError}</p>}
        {commentError && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-500/10 dark:text-red-300">{commentError}</p>}
        {showComments && (
          <div className="mt-3 space-y-3 border-t border-gray-100 pt-3 dark:border-[#27332c]">
            {loadingComments && <p role="status" className="text-xs text-gray-500 dark:text-[#8fa096]">Loading comments…</p>}
            {!loadingComments && comments.map((item) => (
              <div key={item.id} className="flex items-start gap-2.5">
                <div className="h-7 w-7 shrink-0 overflow-hidden rounded-full bg-vc-green/10 dark:bg-[#498160]/20">
                  {item.user_image ? <Image src={item.user_image} alt="" width={28} height={28} className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center text-xs font-semibold text-vc-green dark:text-[#8fd0ab]">{item.user_name?.[0] || '?'}</span>}
                </div>
                <p className="min-w-0 flex-1 text-sm leading-5 text-gray-700 dark:text-[#c3cfc8]"><span className="mr-1 font-semibold text-gray-900 dark:text-[#e8efea]">{item.user_name}</span>{item.content}</p>
              </div>
            ))}
            {!loadingComments && !comments.length && <p className="text-xs text-gray-500 dark:text-[#8fa096]">No comments yet. Start the conversation.</p>}
          </div>
        )}
      </div>

      {showReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10291d]/45 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowReport(false); }}>
          <form onSubmit={submitReport} role="dialog" aria-modal="true" aria-labelledby={`report-title-${post.id}`} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl dark:bg-[#151d19]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id={`report-title-${post.id}`} className="text-lg font-semibold text-gray-900 dark:text-[#e8efea]">Report this post</h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-[#8fa096]">Your report will be reviewed by the moderation team.</p>
              </div>
              <button type="button" aria-label="Close report form" onClick={() => setShowReport(false)} className="rounded-full p-2 text-gray-500 hover:bg-gray-100 dark:text-[#8fa096] dark:hover:bg-[#1b241f]"><X size={17} /></button>
            </div>
            <label htmlFor={`report-category-${post.id}`} className="mt-5 block text-sm font-medium text-gray-700 dark:text-[#c3cfc8]">Reason</label>
            <select id={`report-category-${post.id}`} value={reportCategory} onChange={(event) => setReportCategory(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-700 dark:border-[#27332c] dark:bg-[#111815] dark:text-[#dfe8e1]">
              <option value="inappropriate_content">Inappropriate content</option>
              <option value="bullying">Bullying</option>
              <option value="harassment">Harassment</option>
              <option value="impersonation">Impersonation</option>
              <option value="media_misuse">Media misuse</option>
              <option value="suspicious_activity">Suspicious activity</option>
              <option value="other">Other</option>
            </select>
            <label htmlFor={`report-description-${post.id}`} className="mt-4 block text-sm font-medium text-gray-700 dark:text-[#c3cfc8]">What should moderators know?</label>
            <textarea id={`report-description-${post.id}`} value={reportDescription} onChange={(event) => setReportDescription(event.target.value)} maxLength={2000} rows={4} className="mt-2 w-full resize-y rounded-xl border border-gray-200 p-3 text-sm outline-none text-[#354139] focus:border-vc-green dark:border-[#27332c] dark:bg-[#111815] dark:text-[#dfe8e1]" />
            {reportError && <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">{reportError}</p>}
            <button type="submit" disabled={reportBusy} className="mt-5 w-full rounded-xl bg-[#9d4f32] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#82402a] disabled:opacity-60">{reportBusy ? 'Sending report…' : 'Send report'}</button>
          </form>
        </div>
      )}
      {showEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10291d]/45 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !manageBusy) setShowEdit(false); }}>
          <form onSubmit={savePostEdit} role="dialog" aria-modal="true" aria-labelledby={`edit-title-${post.id}`} className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl dark:bg-[#151d19]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id={`edit-title-${post.id}`} className="text-lg font-semibold text-[#20372a] dark:text-[#e8efea]">Edit post</h2>
                <p className="mt-1 text-sm text-[#77827a] dark:text-[#a9b8b0]">Update the caption shown with this post.</p>
              </div>
              <button type="button" aria-label="Close edit form" onClick={() => setShowEdit(false)} disabled={manageBusy} className="rounded-full p-2 text-gray-500 hover:bg-gray-100 dark:text-[#8fa096] dark:hover:bg-[#1b241f]"><X size={17} /></button>
            </div>
            <textarea autoFocus value={editContent} onChange={(event) => setEditContent(event.target.value)} maxLength={5000} rows={6}
              className="mt-5 w-full resize-y rounded-xl border border-[#dfe7df] p-3 text-sm leading-6 text-[#354139] outline-none focus:border-[#498160] focus:ring-2 focus:ring-[#498160]/10 dark:border-[#27332c] dark:bg-[#111815] dark:text-[#dfe8e1]" />
            {manageError && <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">{manageError}</p>}
            <div className="mt-5 flex justify-end gap-3">
              <button type="button" onClick={() => setShowEdit(false)} disabled={manageBusy} className="rounded-xl border border-[#dfe7df] px-4 py-2.5 text-sm font-semibold text-[#526258] hover:bg-[#f4f7f3] dark:border-[#27332c] dark:text-[#c3cfc8] dark:hover:bg-[#1b241f]">Cancel</button>
              <button type="submit" disabled={manageBusy} className="inline-flex items-center gap-2 rounded-xl bg-[#326447] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#244e36] disabled:opacity-60">
                {manageBusy ? <Loader2 size={16} className="animate-spin" /> : <Pencil size={16} />}
                {manageBusy ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
      )}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10291d]/45 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !manageBusy) setShowDeleteConfirm(false); }}>
          <div role="dialog" aria-modal="true" aria-labelledby={`delete-title-${post.id}`} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl dark:bg-[#151d19]">
            <h2 id={`delete-title-${post.id}`} className="text-lg font-semibold text-[#20372a] dark:text-[#e8efea]">Remove this post?</h2>
            <p className="mt-2 text-sm leading-6 text-[#77827a] dark:text-[#a9b8b0]">It will no longer appear in the community feed. This action can’t be undone from here.</p>
            {manageError && <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">{manageError}</p>}
            <div className="mt-5 flex justify-end gap-3">
              <button type="button" onClick={() => setShowDeleteConfirm(false)} disabled={manageBusy} className="rounded-xl border border-[#dfe7df] px-4 py-2.5 text-sm font-semibold text-[#526258] hover:bg-[#f4f7f3] dark:border-[#27332c] dark:text-[#c3cfc8] dark:hover:bg-[#1b241f]">Keep post</button>
              <button type="button" onClick={removePost} disabled={manageBusy} className="inline-flex items-center gap-2 rounded-xl bg-[#a74734] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#873b2d] disabled:opacity-60">
                {manageBusy ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                {manageBusy ? 'Removing…' : 'Remove post'}
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

function RightSidebar({ announcements, events, suggestedUsers, currentUser }) {
  return (
    <div className="space-y-5">
      <section className="rounded-3xl border border-[#e8ede8] bg-white p-5 shadow-[0_8px_28px_rgba(27,57,38,0.04)] dark:border-[#27332c] dark:bg-[#151d19] dark:shadow-none">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-vc-green/10 dark:bg-[#498160]/20">
            {currentUser.image ? (
              <Image src={currentUser.image} alt="" width={48} height={48} className="h-full w-full object-cover" />
            ) : (
              <span className="flex h-full items-center justify-center font-semibold text-vc-green dark:text-[#8fd0ab]">{currentUser.name?.[0] || '?'}</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-[#26372c] dark:text-[#e2eae4]">{currentUser.name}</p>
            <p className="mt-0.5 truncate text-xs text-[#8a948c] dark:text-[#8fa096]">@{currentUser.username || 'village member'}</p>
          </div>
          <Link href={`/profile/${currentUser.id}`} className="text-xs font-semibold text-[#498160] hover:underline dark:text-[#8fd0ab]">Profile</Link>
        </div>
      </section>

      {/* Announcements */}
      {announcements.length > 0 && (
        <section className="rounded-3xl border border-gray-100 bg-white p-5 dark:border-[#27332c] dark:bg-[#151d19]">
          <div className="mb-4 flex items-center gap-2">
            <Megaphone size={18} className="text-vc-orange" />
            <h3 className="text-sm font-semibold text-gray-900 dark:text-[#e8efea]">Announcements</h3>
          </div>
          <div className="space-y-3">
            {announcements.map(a => (
              <div key={a.id} className="p-3 rounded-xl bg-vc-orange/5 border border-vc-orange/10">
                <p className="font-semibold text-sm text-gray-900 dark:text-[#e8efea]">{a.title}</p>
                <p className="text-xs text-gray-500 mt-1 line-clamp-2 dark:text-[#8fa096]">{a.content}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Upcoming Events */}
      {events.length > 0 && (
        <section className="rounded-3xl border border-gray-100 bg-white p-5 dark:border-[#27332c] dark:bg-[#151d19]">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar size={18} className="text-vc-green" />
              <h3 className="font-semibold text-sm text-gray-900 dark:text-[#e8efea]">Upcoming Events</h3>
            </div>
            <Link href="/events" className="text-xs text-vc-green font-medium hover:underline dark:text-[#8fd0ab]">See All</Link>
          </div>
          <div className="space-y-3">
            {events.map(e => (
              <Link key={e.id} href={`/events`} className="flex items-start gap-3 p-2 rounded-lg hover:bg-gray-50 transition-colors dark:hover:bg-[#1b241f]">
                <div className="w-11 h-11 rounded-xl bg-vc-green/10 flex flex-col items-center justify-center shrink-0 dark:bg-[#498160]/20">
                  <span className="text-[10px] text-vc-green font-semibold uppercase dark:text-[#8fd0ab]">
                    {new Date(e.date).toLocaleDateString('en-US', { month: 'short' })}
                  </span>
                  <span className="text-sm font-bold text-vc-green-dark leading-none dark:text-[#8fd0ab]">
                    {new Date(e.date).getDate()}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-gray-900 truncate dark:text-[#e8efea]">{e.title}</p>
                  {e.location && (
                    <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5 dark:text-[#8fa096]">
                      <MapPin size={12} /> {e.location}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Suggested Users */}
      {suggestedUsers.length > 0 ? (
        <section className="rounded-3xl border border-gray-100 bg-white p-5 dark:border-[#27332c] dark:bg-[#151d19]">
          <div className="mb-5 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-[#e8efea]">People to discover</h3>
            <Link href="/search" className="text-xs font-semibold text-vc-green hover:underline dark:text-[#8fd0ab]">See all</Link>
          </div>
          <div className="space-y-4">
            {suggestedUsers.map(u => (
              <div key={u.id} className="flex items-center justify-between">
                <Link href={`/profile/${u.id}`} className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full overflow-hidden bg-vc-green/10 shrink-0 dark:bg-[#498160]/20">
                    {u.image ? (
                      <Image src={u.image} alt="" width={36} height={36} className="rounded-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-vc-green text-sm font-semibold dark:text-[#8fd0ab]">
                        {u.name?.[0]}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate dark:text-[#e8efea]">{u.name}</p>
                    <p className="text-xs text-gray-500 truncate dark:text-[#8fa096]">{u.position || u.account_type}</p>
                  </div>
                </Link>
                <FollowButton userId={u.id} />
              </div>
            ))}
          </div>
        </section>
      ) : (
        <section className="rounded-3xl border border-[#e8ede8] bg-white p-5 dark:border-[#27332c] dark:bg-[#151d19]">
          <p className="text-sm font-semibold text-[#26372c] dark:text-[#e2eae4]">Meet more of your village</p>
          <p className="mt-2 text-xs leading-5 text-[#77827a] dark:text-[#a9b8b0]">Find friends, classmates, and staff from across the community.</p>
          <Link href="/search" className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-vc-green hover:underline dark:text-[#8fd0ab]">
            Discover members <ArrowRight size={14} />
          </Link>
        </section>
      )}
    </div>
  );
}

function FollowButton({ userId }) {
  const [following, setFollowing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const toggle = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/users/follow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not update follow.');
      setFollowing(payload.following);
    } catch (reason) {
      setError(reason.message || 'Could not update follow.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <button onClick={toggle} disabled={busy} aria-label={error || (following ? 'Unfollow member' : 'Follow member')} title={error || undefined}
      className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-all ${
        following ? 'bg-gray-100 text-gray-700 dark:bg-[#1b241f] dark:text-[#c3cfc8]' : 'bg-vc-green text-white hover:bg-vc-green-dark'
      } disabled:opacity-60`}>
      {busy ? '…' : following ? 'Following' : 'Follow'}
    </button>
  );
}

function EmptyFeed() {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center dark:border-[#27332c] dark:bg-[#151d19]">
      <div className="w-20 h-20 mx-auto rounded-full bg-vc-green/10 flex items-center justify-center mb-4 dark:bg-[#498160]/20">
        <BrandMark size={48} className="text-[#498160] dark:text-[#6fae8b]" />
      </div>
      <h3 className="text-xl font-bold text-gray-900 dark:text-[#e8efea]">Welcome to VillageConnect!</h3>
      <p className="mt-2 text-gray-500 max-w-sm mx-auto dark:text-[#8fa096]">
        Your feed is waiting for content. Create your first post or follow community members to see their posts here.
      </p>
      <Link href="/create"
        className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-xl bg-vc-green px-6 py-3 font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-vc-green-dark hover:shadow-lg">
        <Plus size={18} /> Create Post
      </Link>
    </div>
  );
}

export default function FeedClient({ initialPosts, storyUsers, announcements, events, suggestedUsers, currentUser, canCreateEvent }) {
  return (
    <div className="mx-auto w-full max-w-[1180px] px-4 py-7 sm:px-6 sm:py-9">
      <div className="grid gap-8 min-[1400px]:grid-cols-[minmax(0,740px)_320px] min-[1400px]:justify-center">
        <div className="mx-auto w-full max-w-[740px] min-w-0 min-[1400px]:mx-0">
          <header className="admin-enter relative isolate mb-7 overflow-hidden rounded-3xl bg-[#173c2b] px-5 py-6 text-white shadow-[0_20px_50px_rgba(23,60,43,0.18)] sm:px-7 sm:py-8 dark:bg-[#0f2318]">
            <div className="pointer-events-none absolute -right-16 -top-24 -z-10 h-64 w-64 rounded-full border border-white/[0.08]" aria-hidden="true" />
            <div className="pointer-events-none absolute -right-6 -top-12 -z-10 h-44 w-44 rounded-full border border-white/[0.08]" aria-hidden="true" />
            <div className="pointer-events-none absolute -bottom-24 left-1/3 -z-10 h-56 w-56 rounded-full bg-[#d8b040]/15 blur-[80px]" aria-hidden="true" />
            <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_10%_0%,rgba(106,157,120,0.28),transparent_50%)]" aria-hidden="true" />
            <div className="relative flex flex-wrap items-end justify-between gap-5">
              <div className="max-w-xl">
                <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/85">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#8dd09f]" />
                  Home · ASYV community
                </p>
                <h1 className="mt-4 font-serif text-3xl leading-tight tracking-tight text-white sm:text-4xl">Your village, in the moment</h1>
                <p className="mt-2 text-sm leading-6 text-white/75 sm:text-base">Stories and updates from people who make this place home.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {canCreateEvent && (
                  <Link href="/events?create=1" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/[0.08] px-4 py-2.5 text-sm font-semibold text-white transition hover:border-white/50 hover:bg-white/15">
                    <Calendar size={16} /> Add event
                  </Link>
                )}
                <Link href="/create" className="group inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#f4c27e] px-4 py-2.5 text-sm font-semibold text-[#173c2b] shadow-[0_8px_20px_rgba(0,0,0,0.18)] transition hover:-translate-y-0.5 hover:bg-white">
                  <Plus size={17} /> Share a moment <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            </div>
          </header>
          <EventTicker events={events} />
          <div className="space-y-6">
            <StoryBar storyUsers={storyUsers} currentUser={currentUser} />

          {initialPosts.length === 0 ? (
            <EmptyFeed />
          ) : (
            initialPosts.map(post => (
              <PostCard key={post.id} post={post} currentUser={currentUser} />
            ))
          )}
          </div>
        </div>

        <aside className="hidden min-[1400px]:block">
          <div className="sticky top-6">
            <RightSidebar announcements={announcements} events={events} suggestedUsers={suggestedUsers} currentUser={currentUser} />
          </div>
        </aside>
      </div>
    </div>
  );
}
