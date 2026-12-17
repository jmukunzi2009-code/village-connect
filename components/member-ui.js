import Image from 'next/image';
import Link from 'next/link';
import { Heart, ImageIcon, MessageCircle, Video } from 'lucide-react';

export function MemberPage({ eyebrow, title, description, action, children, className = '' }) {
  return (
    <div className={`mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 ${className}`}>
      <header className="mb-10 flex flex-col gap-6 border-b border-[#e7ebe7] pb-8 dark:border-[#27332c] sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          {eyebrow && (
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#498160] dark:text-[#8fd0ab]">{eyebrow}</p>
          )}
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-[#20372a] dark:text-[#e8efea] sm:text-5xl">{title}</h1>
          {description && <p className="mt-3 max-w-2xl text-base leading-7 text-[#68746b] dark:text-[#a9b8b0] sm:text-lg sm:leading-8">{description}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </header>
      {children}
    </div>
  );
}

export function Avatar({ src, name, size = 44, className = '' }) {
  const dimension = `${size}px`;
  return (
    <span
      className={`relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-[#eaf3ec] font-semibold text-[#326447] dark:bg-[#498160]/20 dark:text-[#8fd0ab] ${className}`}
      style={{ width: dimension, height: dimension }}
    >
      {src ? (
        <Image src={src} alt="" width={size} height={size} unoptimized className="h-full w-full object-cover" />
      ) : (
        <span aria-hidden="true">{name?.trim()?.[0]?.toUpperCase() || '?'}</span>
      )}
    </span>
  );
}

export function EmptyState({ icon: Icon = ImageIcon, title, description, action }) {
  return (
    <div className="rounded-3xl border border-dashed border-[#dce5dd] bg-white px-6 py-16 text-center dark:border-[#27332c] dark:bg-[#151d19] sm:px-10">
      <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-[#edf5ef] text-[#498160] dark:bg-[#498160]/20 dark:text-[#8fd0ab]">
        <Icon size={24} aria-hidden="true" />
      </span>
      <h2 className="mt-6 text-xl font-semibold text-[#26372c] dark:text-[#e2eae4] sm:text-2xl">{title}</h2>
      <p className="mx-auto mt-3 max-w-md text-base leading-7 text-[#77827a] dark:text-[#a9b8b0]">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function InlineNotice({ children, tone = 'error' }) {
  const styles = tone === 'success'
    ? 'border-[#cfe3d3] bg-[#f1f8f2] text-[#326447] dark:border-[#2f5b41] dark:bg-[#498160]/15 dark:text-[#8fd0ab]'
    : 'border-[#f2d4c7] bg-[#fff7f2] text-[#9d4f32] dark:border-[#5c3a2c] dark:bg-[#c7513c]/15 dark:text-[#e8a888]';
  return (
    <p role="status" className={`rounded-xl border px-5 py-4 text-sm leading-6 ${styles}`}>
      {children}
    </p>
  );
}

export function PostGrid({ posts = [] }) {
  if (!posts.length) {
    return (
      <EmptyState
        title="Nothing to show just yet"
        description="When community members share something, it will appear here."
        action={
          <Link href="/create" className="inline-flex min-h-12 items-center rounded-xl bg-[#498160] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#3a6b4e] hover:shadow-md">
            Share a moment
          </Link>
        }
      />
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6">
      {posts.map((post) => {
        let media = post.media;
        if (typeof media === 'string') {
          try {
            media = JSON.parse(media);
          } catch {
            media = [];
          }
        }
        const gallery = Array.isArray(media) ? media.filter((item) => item?.media_url) : [];
        return (
          <article key={post.id} className="group overflow-hidden rounded-3xl border border-[#e8ede8] bg-white shadow-[0_8px_24px_rgba(27,57,38,0.045)] transition duration-300 hover:-translate-y-1 hover:border-[#d3dfd4] hover:shadow-[0_18px_40px_rgba(27,57,38,0.11)] dark:border-[#27332c] dark:bg-[#151d19] dark:shadow-none dark:hover:border-[#33453b] dark:hover:shadow-none">
            {gallery.length ? (
              <div className={`grid aspect-square gap-1 overflow-hidden bg-[#edf3ee] dark:bg-[#111815] ${gallery.length === 1 ? 'grid-cols-1 grid-rows-1' : 'grid-cols-2 grid-rows-2'}`}>
                {gallery.slice(0, 4).map((item, index) => (
                  <div key={item.id || item.media_url} className="relative min-h-0 min-w-0 overflow-hidden bg-[#10291d]">
                    {item.media_type === 'video' ? (
                      <video src={item.media_url} controls muted playsInline preload="metadata" aria-label={`Community video ${index + 1}`}
                        className="h-full w-full object-cover" />
                    ) : (
                      <Image src={item.media_url} alt="" fill unoptimized sizes="(max-width: 640px) 50vw, 33vw"
                        className="object-cover transition duration-500 group-hover:scale-[1.035]" />
                    )}
                    {index === 3 && gallery.length > 4 && (
                      <span className="pointer-events-none absolute inset-0 grid place-items-center bg-[#10291d]/65 text-xl font-semibold text-white">
                        +{gallery.length - 4}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex aspect-square flex-col justify-between bg-gradient-to-br from-[#eef5ee] via-white to-[#f8f2e7] p-5 dark:from-[#1a2b21] dark:via-[#151d19] dark:to-[#241d16] sm:p-6">
                <MessageCircle size={20} className="text-[#498160] dark:text-[#8fd0ab]" aria-hidden="true" />
                <p className="line-clamp-6 font-serif text-base leading-7 text-[#314c39] dark:text-[#d9e4dc] sm:text-lg">{post.content || 'A shared moment from the village.'}</p>
              </div>
            )}
            <div className="p-3 sm:p-4">
              <Link href={`/profile/${post.author_id}`} className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#498160]">
                <Avatar src={post.author_image} name={post.author_name} size={32} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold text-[#354139] dark:text-[#dfe8e1] sm:text-sm">{post.author_name}</span>
                  <span className="mt-0.5 block truncate text-[11px] text-[#8a948c] dark:text-[#8fa096]">{post.department_name || 'VillageConnect community'}</span>
                </span>
              </Link>
              {post.content && gallery.length > 0 && (
                <p className="mt-3 line-clamp-2 text-xs leading-5 text-[#68746b] dark:text-[#a9b8b0] sm:text-sm">{post.content}</p>
              )}
              <div className="mt-3 flex items-center justify-between border-t border-[#edf0ed] pt-2.5 text-[10px] font-medium text-[#89948b] dark:border-[#27332c] dark:text-[#8fa096] sm:text-xs">
                <span className="inline-flex items-center gap-1.5">
                  {gallery.some((item) => item.media_type === 'video') ? <Video size={13} /> : <ImageIcon size={13} />}
                  {gallery.length ? `${gallery.length} ${gallery.some((item) => item.media_type === 'video') ? 'moments' : 'photos'}` : 'Community post'}
                </span>
                <span className="inline-flex items-center gap-1"><Heart size={13} /> {Number(post.likes_count || 0).toLocaleString()}</span>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
