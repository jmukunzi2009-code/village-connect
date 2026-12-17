'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Grid3X3, Film, Settings, MessageCircle, UserPlus, UserCheck, Heart, Briefcase } from 'lucide-react';

function timeAgo(date) {
  const s = Math.floor((Date.now() - new Date(date)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s/60)}m`;
  if (s < 86400) return `${Math.floor(s/3600)}h`;
  if (s < 604800) return `${Math.floor(s/86400)}d`;
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function ProfileClient({ user, departments, posts, isOwn, currentUserId }) {
  const [following, setFollowing] = useState(user.is_following);
  const [followersCount, setFollowersCount] = useState(user.followers_count);
  const [tab, setTab] = useState('posts');
  const [reels, setReels] = useState([]);
  const [loadingReels, setLoadingReels] = useState(false);
  const [actionError, setActionError] = useState('');
  const [followBusy, setFollowBusy] = useState(false);
  const [chatBusy, setChatBusy] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (tab !== 'reels') return undefined;
    const controller = new AbortController();
    async function loadReels() {
      setLoadingReels(true);
      setActionError('');
      try {
        const response = await fetch('/api/reels', { signal: controller.signal, cache: 'no-store' });
        const payload = await response.json();
        if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not load reels.');
        setReels(payload.data.filter((reel) => reel.user_id === user.id));
      } catch (reason) {
        if (reason.name !== 'AbortError') setActionError(reason.message || 'Could not load reels.');
      } finally {
        if (!controller.signal.aborted) setLoadingReels(false);
      }
    }
    loadReels();
    return () => controller.abort();
  }, [tab, user.id]);

  const toggleFollow = async () => {
    setFollowBusy(true);
    setActionError('');
    try {
      const response = await fetch('/api/users/follow', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not update your follow.');
      setFollowing(payload.following);
      setFollowersCount((count) => count + (payload.following ? 1 : -1));
    } catch (reason) {
      setActionError(reason.message || 'Could not update your follow.');
    } finally {
      setFollowBusy(false);
    }
  };

  const startChat = async () => {
    setChatBusy(true);
    setActionError('');
    try {
      const response = await fetch('/api/conversations', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not start this conversation.');
      router.push(`/messages?chat=${payload.data.id}`);
    } catch (reason) {
      setActionError(reason.message || 'Could not start this conversation.');
    } finally {
      setChatBusy(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      {/* Profile Header */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="h-32 sm:h-44 bg-gradient-to-r from-vc-green to-vc-green-light relative">
          <div className="absolute inset-0 bg-[url('/images/ground-community.jpg')] bg-cover bg-center opacity-30" />
        </div>

        <div className="px-6 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-12 sm:-mt-16">
            <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full ring-4 ring-white overflow-hidden bg-vc-green/10 shrink-0">
              {user.image ? (
                <Image src={user.image} alt={user.name} width={128} height={128} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-vc-green text-3xl font-bold">
                  {user.name?.[0]}
                </div>
              )}
            </div>

            <div className="flex-1 sm:pb-2">
              <h1 className="text-2xl font-bold text-gray-900">{user.name}</h1>
              <p className="text-gray-500 text-sm">@{user.username || 'village-member'}</p>
              {user.position && (
                <p className="flex items-center gap-1.5 text-sm text-vc-green mt-1"><Briefcase size={14} />{user.position}</p>
              )}
            </div>

            <div className="flex gap-2 sm:pb-2">
              {isOwn ? (
                <Link href="/settings" className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-all">
                  <Settings size={16} /> Edit Profile
                </Link>
              ) : (
                <>
                  <button onClick={toggleFollow} disabled={followBusy}
                    className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-60 ${
                      following ? 'bg-gray-100 text-gray-700 hover:bg-gray-200' : 'bg-vc-green text-white hover:bg-vc-green-dark'
                    }`}>
                    {followBusy ? 'Saving…' : following ? <><UserCheck size={16} /> Following</> : <><UserPlus size={16} /> Follow</>}
                  </button>
                  <button onClick={startChat} disabled={chatBusy}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-all disabled:opacity-60">
                    <MessageCircle size={16} /> {chatBusy ? 'Opening…' : 'Message'}
                  </button>
                </>
              )}
            </div>
          </div>

          {user.bio && <p className="mt-4 text-gray-700 text-sm leading-relaxed max-w-lg">{user.bio}</p>}

          <div className="mt-4 flex flex-wrap gap-2">
            {departments.map(d => (
              <Link key={d.slug} href={`/departments/${d.slug}`}
                className="text-xs px-3 py-1.5 rounded-full bg-vc-green/8 text-vc-green font-medium border border-vc-green/15 hover:bg-vc-green/15 transition-colors">
                {d.name}{d.role === 'head' ? ' · Head' : ''}
              </Link>
            ))}
          </div>

          <div className="mt-5 flex gap-8">
            <div className="text-center"><span className="font-bold text-gray-900 text-lg">{user.posts_count}</span><p className="text-xs text-gray-500">Posts</p></div>
            <div className="text-center"><span className="font-bold text-gray-900 text-lg">{followersCount}</span><p className="text-xs text-gray-500">Followers</p></div>
            <div className="text-center"><span className="font-bold text-gray-900 text-lg">{user.following_count}</span><p className="text-xs text-gray-500">Following</p></div>
          </div>
        </div>
      </div>

      {actionError && <p role="alert" className="mt-4 rounded-xl border border-[#f2d4c7] bg-[#fff7f2] px-4 py-3 text-sm text-[#9d4f32]">{actionError}</p>}

      {/* Tabs */}
      <div className="mt-4 bg-white rounded-2xl border border-gray-100">
        <div className="flex border-b border-gray-100">
          {[{ id: 'posts', icon: Grid3X3, label: 'Posts' }, { id: 'reels', icon: Film, label: 'Reels' }].map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex-1 flex items-center justify-center gap-2 py-3.5 text-sm font-semibold transition-colors border-b-2 ${
                tab === t.id ? 'border-vc-green text-vc-green' : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}>
              <t.icon size={16} /> {t.label}
            </button>
          ))}
        </div>

        {tab === 'posts' && (
          <div className="p-4">
            {posts.length === 0 ? (
              <div className="text-center py-12">
                <Grid3X3 size={40} className="mx-auto text-gray-300 mb-3" />
                <p className="font-semibold text-gray-700">No Posts Yet</p>
                <p className="text-sm text-gray-500 mt-1">{isOwn ? 'Share your first post with the community!' : 'No posts to show.'}</p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-1 sm:gap-2">
                {posts.map(post => {
                  const media = typeof post.media === 'string' ? JSON.parse(post.media) : post.media;
                  const thumb = media?.[0]?.media_url;
                  return (
                    <div key={post.id} className="aspect-square rounded-lg overflow-hidden bg-gray-100 relative group">
                      {thumb && media?.[0]?.media_type === 'video' ? (
                        <video src={thumb} controls playsInline preload="metadata" className="h-full w-full object-cover" />
                      ) : thumb ? (
                        <Image src={thumb} alt="" fill className="object-cover" sizes="(max-width: 768px) 33vw, 250px" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center p-3">
                          <p className="text-xs text-gray-500 text-center line-clamp-4">{post.content}</p>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4 text-white text-sm font-semibold">
                        <span className="flex items-center gap-1"><Heart size={16} /> {post.likes_count}</span>
                        <span className="flex items-center gap-1"><MessageCircle size={16} /> {post.comments_count}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'reels' && (
          loadingReels ? (
            <p role="status" className="py-12 text-center text-sm text-gray-500">Loading reels…</p>
          ) : reels.length ? (
            <div className="grid grid-cols-2 gap-2 p-4 sm:grid-cols-3">
              {reels.map((reel) => (
                <div key={reel.id} className="overflow-hidden rounded-xl bg-[#10291d]">
                  <video src={reel.video_url} poster={reel.thumbnail_url || undefined} controls playsInline preload="metadata" className="aspect-[9/12] w-full object-contain" aria-label={`Reel by ${user.name}`} />
                  {reel.caption && <p className="line-clamp-2 bg-white p-3 text-xs leading-5 text-gray-600">{reel.caption}</p>}
                </div>
              ))}
            </div>
          ) : (
            <div className="py-12 text-center">
              <Film size={40} className="mx-auto mb-3 text-gray-300" />
              <p className="font-semibold text-gray-700">No Reels Yet</p>
              <p className="mt-1 text-sm text-gray-500">Reels shared by this member will appear here.</p>
            </div>
          )
        )}
      </div>
    </div>
  );
}
