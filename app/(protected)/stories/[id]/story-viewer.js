'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, Clock3 } from 'lucide-react';
import { Avatar } from '@/components/member-ui';

export default function StoryViewer({ story, stories }) {
  const storyIndex = stories.findIndex((item) => item.id === story.id);
  const previousStory = stories[storyIndex - 1];
  const nextStory = stories[storyIndex + 1];

  return (
    <div className="mx-auto flex min-h-[calc(100svh-8rem)] max-w-5xl items-center justify-center px-4 py-6 sm:min-h-[calc(100svh-3rem)]">
      <div className="relative grid w-full overflow-hidden rounded-[2rem] bg-[#10291d] shadow-[0_24px_70px_rgba(16,41,29,0.22)] lg:grid-cols-[minmax(0,1.1fr)_minmax(300px,0.9fr)]">
        <div className="relative min-h-[62svh] bg-[#10291d] lg:min-h-[680px]">
          {story.media_type === 'video' ? (
            <video src={story.media_url} autoPlay controls playsInline className="absolute inset-0 h-full w-full object-contain" aria-label={`Story from ${story.name}`} />
          ) : (
            <Image src={story.media_url} alt={`Story from ${story.name}`} fill unoptimized sizes="(max-width: 1024px) 100vw, 60vw" className="object-contain" priority />
          )}
          {stories.length > 1 && (
            <div role="img" aria-label={`Story ${storyIndex + 1} of ${stories.length}`} className="absolute left-4 right-4 top-[4.25rem] flex gap-1">
              {stories.map((item, index) => (
                <span key={item.id} className={`h-1 flex-1 rounded-full ${index <= storyIndex ? 'bg-white' : 'bg-white/35'}`} />
              ))}
            </div>
          )}
          <Link href="/feed" className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-[#10291d]/65 px-4 py-2.5 text-sm font-medium text-white backdrop-blur transition hover:bg-[#10291d]/85">
            <ArrowLeft size={16} /> Back to feed
          </Link>
          {previousStory && (
            <Link href={`/stories/${previousStory.id}`} aria-label="View previous story"
              className="absolute bottom-4 left-4 grid h-11 w-11 place-items-center rounded-full bg-[#10291d]/70 text-white backdrop-blur transition hover:bg-[#10291d]/90">
              <ArrowLeft size={18} />
            </Link>
          )}
          {nextStory && (
            <Link href={`/stories/${nextStory.id}`} aria-label="View next story"
              className="absolute bottom-4 right-4 grid h-11 w-11 place-items-center rounded-full bg-[#10291d]/70 text-white backdrop-blur transition hover:bg-[#10291d]/90">
              <ArrowLeft size={18} className="rotate-180" />
            </Link>
          )}
        </div>
        <div className="flex flex-col justify-between bg-[#183d2c] p-6 text-white sm:p-8 lg:p-10">
          <div>
            <div className="flex items-center gap-3">
              <Avatar src={story.image} name={story.name} size={46} className="ring-2 ring-white/25" />
              <div>
                <p className="font-semibold">{story.name}</p>
                <p className="text-xs text-white/60">@{story.username || 'village member'}</p>
              </div>
            </div>
            {stories.length > 1 && <p className="mt-5 text-xs font-medium text-white/65">Story {storyIndex + 1} of {stories.length}</p>}
            {story.caption && <p className="mt-8 whitespace-pre-wrap text-lg leading-8 text-white/90">{story.caption}</p>}
          </div>
          <p className="mt-10 flex items-center gap-2 text-xs text-white/60"><Clock3 size={14} /> Shared {new Date(story.created_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })} · stories last 24 hours</p>
        </div>
      </div>
    </div>
  );
}
