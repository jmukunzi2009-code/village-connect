'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ChevronDown, ChevronUp, Clapperboard, Maximize2, Pause, Play, Plus, RefreshCw,
  Volume2, VolumeX, Heart, Share2, Check, X,
} from 'lucide-react';
import { Avatar, EmptyState, InlineNotice } from '@/components/member-ui';

function timeAgo(value) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function useReelInteractions(reel) {
  const [liked, setLiked] = useState(Boolean(reel.liked));
  const [likes, setLikes] = useState(Number(reel.likes_count || 0));
  const [likeBusy, setLikeBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const toggleLike = useCallback(async () => {
    if (likeBusy) return;
    setLikeBusy(true);
    const nextLiked = !liked;
    const previousLikes = likes;
    setLiked(nextLiked);
    setLikes(Math.max(0, likes + (nextLiked ? 1 : -1)));
    try {
      const response = await fetch('/api/reels/like', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reelId: reel.id }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not update like.');
      setLiked(payload.liked);
      setLikes(Number(payload.likesCount));
    } catch {
      setLiked(!nextLiked);
      setLikes(previousLikes);
    } finally {
      setLikeBusy(false);
    }
  }, [likeBusy, liked, likes, reel.id]);

  const shareReel = useCallback(async () => {
    const url = `${window.location.origin}/reels?reel=${reel.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `Reel by ${reel.name}`, text: reel.caption || 'Watch this reel on VillageConnect', url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* sharing dismissed */
    }
  }, [reel.caption, reel.id, reel.name]);

  return { liked, likes, likeBusy, copied, toggleLike, shareReel };
}

function ReelCard({ reel, onOpen }) {
  const videoRef = useRef(null);
  const isVisible = useRef(false);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [playbackNotice, setPlaybackNotice] = useState('');
  const { liked, likes, likeBusy, copied, toggleLike, shareReel } = useReelInteractions(reel);

  const playVideo = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.play().then(() => { setPlaybackNotice(''); setPlaying(true); }).catch(() => {
      setPlaybackNotice('Tap the video to play.');
      setPlaying(false);
    });
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !('IntersectionObserver' in window)) return undefined;

    const observer = new IntersectionObserver(([entry]) => {
      isVisible.current = entry.isIntersecting;
      if (entry.isIntersecting) {
        video.play().then(() => { setPlaybackNotice(''); setPlaying(true); }).catch(() => {
          setPlaybackNotice('Tap the video to play.');
          setPlaying(false);
        });
      } else {
        video.pause();
        setPlaying(false);
      }
    }, { threshold: 0.65 });

    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  const togglePlay = () => {
    if (videoRef.current?.paused) playVideo();
    else { videoRef.current?.pause(); setPlaying(false); }
  };

  return (
    <article
      data-reel-card
      className="group relative mx-auto aspect-[9/16] h-full max-h-[860px] min-h-[440px] w-auto max-w-full snap-center overflow-hidden rounded-3xl bg-[#10291d] shadow-[0_22px_60px_rgba(16,41,29,0.24)] ring-1 ring-black/5 dark:shadow-[0_24px_70px_rgba(0,0,0,0.6)]"
    >
      <video
        ref={videoRef}
        src={reel.video_url}
        poster={reel.thumbnail_url || undefined}
        muted={muted}
        loop
        playsInline
        preload="metadata"
        onMouseEnter={playVideo}
        onMouseLeave={() => { if (!isVisible.current) videoRef.current?.pause(); }}
        onClick={() => onOpen(reel)}
        className="h-full w-full cursor-zoom-in object-cover"
        aria-label={`Play reel by ${reel.name} in full screen`}
      />

      {/* Click-to-expand affordance */}
      <button
        type="button"
        onClick={() => onOpen(reel)}
        aria-label={`View reel by ${reel.name} in full screen`}
        className="absolute right-4 top-4 flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-2 text-[11px] font-semibold text-white backdrop-blur transition hover:bg-black/70 sm:right-5"
      >
        <Maximize2 size={14} /> View
      </button>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/88 via-black/40 to-transparent px-5 pb-5 pt-24 text-white sm:px-6 sm:pb-6">
        <Link href={`/profile/${reel.user_id}`} className="pointer-events-auto inline-flex items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
          <Avatar src={reel.image} name={reel.name} size={40} className="ring-2 ring-white/70" />
          <span className="max-w-[230px] truncate text-sm font-semibold drop-shadow">{reel.name}</span>
          <span className="text-xs text-white/75">{timeAgo(reel.created_at)}</span>
        </Link>
        {reel.caption && (
          <p className="mt-3 line-clamp-3 max-w-[360px] whitespace-pre-wrap text-sm leading-6 text-white drop-shadow">
            {reel.caption}
          </p>
        )}
      </div>

      {/* Action rail */}
      <div className="absolute bottom-28 right-4 flex flex-col items-center gap-4 sm:right-5">
        <button
          type="button"
          onClick={toggleLike}
          aria-label={liked ? 'Unlike reel' : 'Like reel'}
          aria-pressed={liked}
          className={`flex flex-col items-center gap-1 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${likeBusy ? 'opacity-70' : ''}`}
        >
          <span className={`grid h-12 w-12 place-items-center rounded-full backdrop-blur transition active:scale-90 ${liked ? 'bg-[#e0396b] text-white' : 'bg-black/45 text-white hover:bg-black/65'}`}>
            <Heart size={21} className={liked ? 'fill-current' : ''} />
          </span>
          <span className="text-[11px] font-semibold text-white drop-shadow">{likes.toLocaleString()}</span>
        </button>
        <button
          type="button"
          onClick={shareReel}
          aria-label="Share reel"
          className="flex flex-col items-center gap-1 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <span className="grid h-12 w-12 place-items-center rounded-full bg-black/45 text-white backdrop-blur transition hover:bg-black/65 active:scale-90">
            {copied ? <Check size={20} /> : <Share2 size={20} />}
          </span>
          <span className="text-[11px] font-semibold text-white drop-shadow">{copied ? 'Copied' : 'Share'}</span>
        </button>
      </div>

      <div className="absolute left-4 top-4 flex items-center gap-2 sm:left-5">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? 'Pause reel' : 'Play reel'}
          className="grid h-10 w-10 place-items-center rounded-full bg-black/45 text-white backdrop-blur transition hover:bg-black/65 focus-visible:outline-white"
        >
          {playing ? <Pause size={17} /> : <Play size={17} className="fill-white" />}
        </button>
        <button
          type="button"
          onClick={() => setMuted((value) => !value)}
          aria-label={muted ? 'Unmute reel' : 'Mute reel'}
          className="grid h-10 w-10 place-items-center rounded-full bg-black/45 text-white backdrop-blur transition hover:bg-black/65 focus-visible:outline-white"
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
      </div>

      {playbackNotice && (
        <p role="status" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-xl bg-black/70 px-4 py-2.5 text-xs font-medium text-white backdrop-blur">
          {playbackNotice}
        </p>
      )}
    </article>
  );
}

function ReelViewer({ reel, onClose }) {
  const { liked, likes, likeBusy, copied, toggleLike, shareReel } = useReelInteractions(reel);
  const [muted, setMuted] = useState(false);
  const [playing, setPlaying] = useState(true);
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    video.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    function onKey(event) {
      if (event.key === 'Escape') onClose();
      if (event.key === ' ') {
        event.preventDefault();
        if (video.paused) { video.play().then(() => setPlaying(true)).catch(() => {}); }
        else { video.pause(); setPlaying(false); }
      }
    }
    document.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) { video.play().then(() => setPlaying(true)).catch(() => {}); }
    else { video.pause(); setPlaying(false); }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Reel by ${reel.name}`}
      className="animate-fade-in fixed inset-0 z-[80] flex items-center justify-center bg-black/92 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close reel viewer"
        className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/25 sm:right-6 sm:top-6"
      >
        <X size={20} />
      </button>

      <div
        className="relative flex max-h-[94svh] w-full max-w-[min(96vw,1240px)] flex-col gap-4 overflow-hidden sm:flex-row sm:gap-7"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="relative mx-auto flex max-h-[94svh] min-h-0 shrink-0 items-center justify-center">
          <article className="relative aspect-[9/16] h-full max-h-[94svh] w-auto max-w-full overflow-hidden rounded-3xl bg-[#0b110e] shadow-[0_30px_90px_rgba(0,0,0,0.7)]">
            <video
              ref={videoRef}
              src={reel.video_url}
              poster={reel.thumbnail_url || undefined}
              muted={muted}
              loop
              playsInline
              autoPlay
              onClick={togglePlay}
              className="h-full w-full cursor-pointer object-contain"
              aria-label={`Reel by ${reel.name}`}
            />
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? 'Pause reel' : 'Play reel'}
              className="absolute left-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-black/45 text-white backdrop-blur transition hover:bg-black/70"
            >
              {playing ? <Pause size={17} /> : <Play size={17} className="fill-white" />}
            </button>
            <button
              type="button"
              onClick={() => setMuted((value) => !value)}
              aria-label={muted ? 'Unmute reel' : 'Mute reel'}
              className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-black/45 text-white backdrop-blur transition hover:bg-black/70"
            >
              {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
          </article>
        </div>

        <aside className="flex min-h-0 w-full flex-col justify-end gap-5 overflow-y-auto pb-1 text-white sm:max-w-xs sm:justify-center sm:pb-0">
          <Link href={`/profile/${reel.user_id}`} className="inline-flex items-center gap-3 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
            <Avatar src={reel.image} name={reel.name} size={48} className="ring-2 ring-white/70" />
            <span>
              <span className="block text-base font-semibold">{reel.name}</span>
              <span className="block text-xs text-white/70">{timeAgo(reel.created_at)}</span>
            </span>
          </Link>
          {reel.caption && (
            <p className="whitespace-pre-wrap text-sm leading-7 text-white/90">{reel.caption}</p>
          )}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleLike}
              aria-label={liked ? 'Unlike reel' : 'Like reel'}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition ${liked ? 'bg-[#e0396b] text-white' : 'bg-white/12 text-white hover:bg-white/20'} ${likeBusy ? 'opacity-70' : ''}`}
            >
              <Heart size={17} className={liked ? 'fill-current' : ''} /> {likes.toLocaleString()}
            </button>
            <button
              type="button"
              onClick={shareReel}
              className="inline-flex items-center gap-2 rounded-full bg-white/12 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              {copied ? <Check size={17} /> : <Share2 size={17} />} {copied ? 'Copied' : 'Share'}
            </button>
          </div>
          <p className="hidden text-xs text-white/50 sm:block">Press Esc or click outside to close · Space to play/pause</p>
        </aside>
      </div>
    </div>
  );
}

export default function ReelsWorkspace() {
  const reelListRef = useRef(null);
  const [reels, setReels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeReel, setActiveReel] = useState(null);

  const openReel = useCallback((reel) => {
    setActiveReel(reel);
    const url = new URL(window.location.href);
    url.searchParams.set('reel', reel.id);
    window.history.replaceState(null, '', url.toString());
  }, []);

  const closeReel = useCallback(() => {
    setActiveReel(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('reel');
    window.history.replaceState(null, '', url.toString());
  }, []);

  function moveReel(direction) {
    const container = reelListRef.current;
    if (!container) return;
    const cards = Array.from(container.querySelectorAll('[data-reel-card]'));
    if (!cards.length) return;

    const containerBounds = container.getBoundingClientRect();
    const viewportCenter = containerBounds.top + (containerBounds.height / 2);
    const currentIndex = cards.reduce((closestIndex, card, index) => {
      const bounds = card.getBoundingClientRect();
      const closestBounds = cards[closestIndex].getBoundingClientRect();
      return Math.abs(bounds.top + bounds.height / 2 - viewportCenter)
        < Math.abs(closestBounds.top + closestBounds.height / 2 - viewportCenter)
        ? index
        : closestIndex;
    }, 0);
    const nextIndex = Math.max(0, Math.min(cards.length - 1, currentIndex + direction));
    const targetBounds = cards[nextIndex].getBoundingClientRect();

    container.scrollTo({
      top: container.scrollTop + targetBounds.top - containerBounds.top,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  }

  async function loadReels() {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/reels', { cache: 'no-store' });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not load reels.');
      setReels(payload.data);
    } catch (reason) {
      setError(reason.message || 'Could not load reels.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function loadInitialReels() {
      try {
        const response = await fetch('/api/reels', { cache: 'no-store' });
        const payload = await response.json();
        if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not load reels.');
        if (!active) return;
        setReels(payload.data);
        const requested = new URLSearchParams(window.location.search).get('reel');
        if (requested) {
          const match = payload.data.find((reel) => String(reel.id) === requested);
          if (match) {
            setActiveReel(match);
            requestAnimationFrame(() => {
              const card = document.querySelectorAll('[data-reel-card]');
              const index = payload.data.findIndex((reel) => String(reel.id) === requested);
              card[index]?.scrollIntoView({ block: 'center' });
            });
          }
        }
      } catch (reason) {
        if (active) setError(reason.message || 'Could not load reels.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadInitialReels();
    return () => { active = false; };
  }, []);

  return (
    <div className="mx-auto flex min-h-[calc(100svh-7rem)] max-w-6xl flex-col px-4 py-4 sm:px-6 sm:py-6">
      <header className="mb-4 flex shrink-0 items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#edf5ef] text-[#326447] dark:bg-[#498160]/20 dark:text-[#8fd0ab]">
            <Clapperboard size={19} aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-[#20372a] dark:text-[#e8efea] sm:text-2xl">Reels</h1>
            <p className="text-xs text-[#77827a] dark:text-[#a9b8b0]">Short videos from your community · tap any reel to watch it full screen</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" onClick={loadReels} disabled={loading} aria-label="Refresh reels"
            className="grid h-10 w-10 place-items-center rounded-xl border border-[#dfe7df] bg-white text-[#526258] transition hover:bg-[#f4f7f3] disabled:opacity-60 dark:border-[#27332c] dark:bg-[#151d19] dark:text-[#8fa096] dark:hover:bg-[#1b241f]">
            <RefreshCw size={17} className={loading ? 'animate-spin' : ''} />
          </button>
          <Link href="/create?type=reel" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#326447] px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-[#244e36] dark:bg-[#3a7a55] dark:hover:bg-[#458c63] sm:px-4">
            <Plus size={16} /> <span className="hidden sm:inline">Share a reel</span><span className="sm:hidden">Share</span>
          </Link>
        </div>
      </header>

      {error && <div className="mb-3"><InlineNotice>{error}</InlineNotice></div>}
      {loading && !reels.length ? (
        <p role="status" className="grid min-h-[440px] flex-1 place-items-center rounded-2xl border border-[#e8ede8] bg-white text-sm text-[#77827a] dark:border-[#27332c] dark:bg-[#151d19] dark:text-[#a9b8b0]">Loading reels…</p>
      ) : reels.length ? (
        <div className="flex min-h-[440px] flex-1 items-center gap-4">
          <div
            ref={reelListRef}
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                moveReel(event.key === 'ArrowDown' ? 1 : -1);
              }
            }}
            aria-label="Reels. Use the up and down arrow keys to browse."
            className="flex h-[calc(100svh-11rem)] min-h-[440px] min-w-0 flex-1 snap-y snap-mandatory flex-col items-center gap-6 overflow-y-auto overscroll-contain py-1 focus-visible:outline-2 focus-visible:outline-[#498160] sm:h-[calc(100svh-8rem)]"
          >
            {reels.map((reel) => <ReelCard key={reel.id} reel={reel} onOpen={openReel} />)}
          </div>
          <div role="group" aria-label="Reel navigation" className="hidden shrink-0 flex-col gap-3 sm:flex">
            <button type="button" onClick={() => moveReel(-1)} disabled={reels.length < 2}
              aria-label="Previous reel" title="Previous reel (Arrow Up)"
              className="grid h-11 w-11 place-items-center rounded-full border border-[#e6ebe5] bg-white text-[#326447] shadow-md transition hover:bg-[#edf5ef] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#27332c] dark:bg-[#151d19] dark:text-[#8fd0ab] dark:hover:bg-[#1b241f]">
              <ChevronUp size={21} />
            </button>
            <button type="button" onClick={() => moveReel(1)} disabled={reels.length < 2}
              aria-label="Next reel" title="Next reel (Arrow Down)"
              className="grid h-11 w-11 place-items-center rounded-full border border-[#e6ebe5] bg-white text-[#326447] shadow-md transition hover:bg-[#edf5ef] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#27332c] dark:bg-[#151d19] dark:text-[#8fd0ab] dark:hover:bg-[#1b241f]">
              <ChevronDown size={21} />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center">
          <EmptyState
            icon={Clapperboard}
            title="Be the first to share a reel"
            description="Short videos shared by community members will appear here."
            action={<Link href="/create?type=reel" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#326447] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#244e36] dark:bg-[#3a7a55] dark:hover:bg-[#458c63]"><Plus size={17} /> Share a reel</Link>}
          />
        </div>
      )}

      {activeReel && <ReelViewer reel={activeReel} onClose={closeReel} />}
    </div>
  );
}
