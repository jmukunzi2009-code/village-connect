'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { signIn } from 'next-auth/react';
import BrandMark from '@/components/brand-mark';
import ThemeToggle from '@/components/theme-toggle';
import {
  Users, Heart, Camera, Calendar, Shield, MessageCircle,
  ChevronDown, ArrowRight, BookOpen, Award,
  Menu, X, Sparkles, Bell, GraduationCap, BriefcaseBusiness,
  Play, Flame, TrendingUp, BadgePercent, ShoppingBag, Ticket,
  Radio, MapPin, Volume2,
} from 'lucide-react';
import NewsAssistant from '@/components/news-assistant';

function GoogleMark({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  );
}

function upcomingDate(daysFromNow) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  return date.toISOString().slice(0, 10);
}

const FALLBACK_EVENTS = [
  { id: 'se1', title: 'Community Talent Night', date: upcomingDate(3), location: 'Amphitheatre' },
  { id: 'se2', title: 'Inter-House Sports Finals', date: upcomingDate(6), location: 'Main Field' },
  { id: 'se3', title: 'Village Market Day', date: upcomingDate(9), location: 'Community Square' },
  { id: 'se4', title: 'Music & Culture Festival', date: upcomingDate(14), location: 'Great Hall' },
];

const FALLBACK_PROMOTIONS = [
  {
    id: 'sp1',
    title: 'Village Market Days',
    description: 'Fresh produce, handmade crafts and student cooperatives — every weekend.',
    price_label: 'Every Saturday',
    department_name: 'Entrepreneurship',
    accent: 'from-[#f4a052] to-[#d8b040]',
    icon: ShoppingBag,
  },
  {
    id: 'sp2',
    title: 'Reels Challenge',
    description: 'Post your best village moment and get featured on VillageConnect.',
    price_label: 'Open now',
    department_name: 'Media Club',
    accent: 'from-[#498160] to-[#25a66a]',
    icon: Flame,
  },
  {
    id: 'sp3',
    title: 'Evening Sports League',
    description: 'Cheer for your house team under the floodlights.',
    price_label: 'Fri & Sun',
    department_name: 'Sports',
    accent: 'from-[#5a7bd8] to-[#3f57a8]',
    icon: Ticket,
  },
  {
    id: 'sp4',
    title: 'Library Study Circle',
    description: 'Quiet study, peer tutoring and exam preparation support.',
    price_label: 'Free',
    department_name: 'Academics',
    accent: 'from-[#c86c2f] to-[#9d4f32]',
    icon: BookOpen,
  },
];

function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 40);
    handleScroll();
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const links = [
    { href: '#about', label: 'About' },
    { href: '#reels', label: 'Reels' },
    { href: '#features', label: 'Features' },
    { href: '#noticeboard', label: 'Noticeboard' },
    { href: '#faq', label: 'FAQ' },
  ];

  return (
    <nav aria-label="Main navigation" className={`fixed top-0 left-0 right-0 z-50 border-b backdrop-blur-xl transition-all duration-300 ${
      scrolled
        ? 'border-[#e5e8dc]/80 bg-white/95 shadow-sm dark:border-[#27332c] dark:bg-[#0e1512]/95'
        : 'border-white/10 bg-[#10291d]/25'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          <Link href="/" className="flex items-center gap-3" aria-label="VillageConnect home">
            <BrandMark size={42} className={scrolled ? 'text-[#498160] dark:text-[#6fae8b]' : 'text-white'} />
            <span className={`font-bold text-lg tracking-tight transition-colors ${scrolled ? 'text-[#173c2b] dark:text-[#eaf1ec]' : 'text-white'}`}>
              VillageConnect
            </span>
          </Link>

          <div className="hidden lg:flex items-center gap-7">
            {links.map(link => (
              <a key={link.href} href={link.href}
                className={`text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors hover:text-vc-orange ${scrolled ? 'text-[#526258] dark:text-[#a9b8b0]' : 'text-white/85 hover:text-white'}`}>
                {link.label}
              </a>
            ))}
            <ThemeToggle
              size={17}
              className={`grid h-9 w-9 place-items-center rounded-lg transition ${
                scrolled
                  ? 'text-[#526258] hover:bg-black/5 dark:text-[#a9b8b0] dark:hover:bg-white/10'
                  : 'text-white hover:bg-white/15'
              }`}
            />
            <button onClick={() => signIn('google', { callbackUrl: '/feed' })}
              className={`inline-flex items-center gap-2.5 border px-4 py-2.5 text-[11px] font-semibold transition-all hover:-translate-y-0.5 ${
                scrolled
                  ? 'border-[#dfe7df] bg-white text-[#173c2b] hover:border-[#cbdacb] hover:shadow-sm dark:border-[#2c3a32] dark:bg-[#151d19] dark:text-[#eaf1ec]'
                  : 'border-white/65 bg-white/[0.04] text-white hover:border-white hover:bg-white/10'
              }`}>
              <span className="grid h-5 w-5 place-items-center rounded-full bg-white">
                <GoogleMark className="h-3.5 w-3.5" />
              </span>
              Continue with Google
            </button>
          </div>

          <div className="flex items-center gap-1 lg:hidden">
            <ThemeToggle
              size={19}
              className={`grid h-10 w-10 place-items-center rounded-xl transition ${scrolled ? 'text-[#173c2b] dark:text-[#eaf1ec]' : 'text-white'} hover:bg-white/15`}
            />
            <button
              type="button"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(!mobileOpen)}
              className={`rounded-xl p-2 transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vc-orange ${scrolled ? 'text-[#173c2b] dark:text-[#eaf1ec]' : 'text-white'}`}>
              {mobileOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden bg-white border-t shadow-lg animate-fade-in dark:border-[#27332c] dark:bg-[#151d19]">
          <div className="px-4 py-4 space-y-3">
            {links.map(link => (
              <a key={link.href} href={link.href}
                onClick={() => setMobileOpen(false)}
                className="block text-gray-700 font-medium py-2 hover:text-vc-green dark:text-[#cdd8d1]">
                {link.label}
              </a>
            ))}
            <button type="button" onClick={() => signIn('google', { callbackUrl: '/feed' })}
              className="mt-2 inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-vc-green px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-vc-green-dark hover:shadow-md">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-white"><GoogleMark className="h-4 w-4" /></span>
              Continue with Google
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}

function HeroSection() {
  const [liveCount, setLiveCount] = useState(128);

  useEffect(() => {
    const timer = setInterval(() => {
      setLiveCount((count) => 120 + Math.floor(Math.random() * 24));
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="relative isolate flex min-h-[min(900px,100svh)] items-center overflow-hidden bg-[#10291d] text-white sm:min-h-[780px]">
      <Image
        src="/images/community-youth.jpg"
        alt="Agahozo-Shalom youth community together on the village grounds"
        fill
        priority
        sizes="100vw"
        className="landing-hero-image object-cover object-[center_42%]"
      />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(9,24,16,0.74)_0%,rgba(9,24,16,0.34)_44%,rgba(9,24,16,0.02)_100%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(8,25,17,0.62),transparent_46%,rgba(8,25,17,0.14))]" />

      {/* animated background orbs */}
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 top-24 h-72 w-72 rounded-full bg-[#f4a052]/25 blur-[110px] animate-vc-orb" />
      <div aria-hidden="true" className="pointer-events-none absolute right-[8%] top-[18%] h-64 w-64 rounded-full bg-[#498160]/40 blur-[120px] animate-vc-glow" />
      <div aria-hidden="true" className="pointer-events-none absolute bottom-10 left-[38%] h-56 w-56 rounded-full bg-[#d8b040]/20 blur-[120px] animate-vc-orb" style={{ animationDelay: '-4s' }} />

      <div className="relative mx-auto w-full max-w-7xl px-6 pb-24 pt-32 sm:px-10 sm:pt-36 lg:px-12">
        <div className="grid items-center gap-14 lg:grid-cols-[minmax(0,1.08fr)_minmax(320px,0.92fr)] lg:gap-10">
          <div className="max-w-2xl animate-fade-in">
            <p className="inline-flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#f4c27e] sm:text-xs">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full rounded-full bg-[#f4a052] animate-vc-pulse-ring" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#f4a052]" />
              </span>
              Private community · ASYV Rwanda
            </p>
            <h1 className="mt-7 max-w-[780px] font-serif text-[clamp(3.2rem,6.8vw,6.6rem)] font-normal leading-[0.94] tracking-[-0.045em] text-white drop-shadow-[0_4px_25px_rgba(0,0,0,0.18)]">
              Your village.
              <span className="block">Your people.</span>
              <span className="mt-1 block italic text-gradient-gold">Your connection.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-sm leading-7 text-white/80 sm:text-base sm:leading-8">
              Welcome to your digital home at Agahozo-Shalom Youth Village. Share moments, watch reels,
              catch every announcement the moment it lands, and stay close to the people who make our village a family.
            </p>
            <div className="mt-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => signIn('google', { callbackUrl: '/feed' })}
                className="group inline-flex min-h-14 items-center justify-center gap-3 rounded-xl bg-white px-7 py-4 text-sm font-semibold text-[#173c2b] shadow-lg transition duration-300 hover:-translate-y-0.5 hover:bg-[#f4f7f3] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                <GoogleMark className="h-5 w-5" />
                Continue with Google
                <ArrowRight size={17} className="transition-transform duration-300 group-hover:translate-x-1" />
              </button>
              <a href="#reels" className="group inline-flex min-h-14 items-center gap-3 rounded-xl border border-white/45 bg-white/[0.08] px-7 py-4 text-sm font-semibold text-white backdrop-blur-sm transition hover:border-white hover:bg-white/15">
                Watch village reels
                <Play size={16} className="fill-white transition-transform duration-300 group-hover:scale-110" />
              </a>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-white/85">
              <span className="inline-flex items-center gap-2"><Shield size={17} className="text-[#f4c27e]" /> Invitation-only for ASYV members</span>
              <span className="inline-flex items-center gap-2"><Flame size={17} className="text-[#f4a052]" /> {liveCount} members online now</span>
            </div>
          </div>

          <div className="relative hidden justify-center lg:flex">
            <div className="relative w-[300px] animate-vc-bob">
              <div className="absolute -left-7 top-10 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2.5 backdrop-blur-md animate-vc-bob" style={{ animationDelay: '-1.5s' }}>
                <p className="flex items-center gap-2 text-xs font-semibold text-white"><Heart size={14} className="fill-[#f4a052] text-[#f4a052]" /> 4.8k likes today</p>
              </div>
              <div className="absolute -right-6 bottom-16 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2.5 backdrop-blur-md animate-vc-bob" style={{ animationDelay: '-3s' }}>
                <p className="flex items-center gap-2 text-xs font-semibold text-white"><Bell size={14} className="text-[#f4c27e]" /> New announcement</p>
              </div>
              <div className="overflow-hidden rounded-[2.4rem] border-[7px] border-black/55 bg-black shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
                <div className="relative aspect-[9/16] w-full">
                  <Image src="/images/community-students.jpg" alt="Community members watching a village reel" fill sizes="300px" className="object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-4">
                    <p className="flex items-center gap-2 text-[11px] font-semibold text-white"><span className="h-1.5 w-1.5 rounded-full bg-[#f4a052] animate-vc-ticker-dot" /> Live from the village</p>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-white/85">Talent night rehearsals are always the best part of the week ✨</p>
                  </div>
                  <span className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-black/45 text-white backdrop-blur"><Volume2 size={15} /></span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <a href="#about" aria-label="Scroll to discover VillageConnect" className="absolute bottom-7 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 text-[9px] font-semibold uppercase tracking-[0.22em] text-white/65 transition hover:text-white">
        Scroll <span className="h-8 w-px bg-gradient-to-b from-white/70 to-transparent" />
      </a>
    </section>
  );
}

function LiveTicker({ events }) {
  const headlines = (events.length ? events : FALLBACK_EVENTS).slice(0, 6).map((event) => {
    const date = new Date(`${String(event.date).slice(0, 10)}T12:00:00`);
    return `${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · ${event.title}${event.location ? ` — ${event.location}` : ''}`;
  });
  const items = headlines.length ? headlines : ['Welcome to VillageConnect — your village, in your pocket'];
  const loop = [...items, ...items];

  return (
    <div className="relative isolate overflow-hidden border-y border-[#1c4534] bg-[#173c2b] py-3 text-white dark:border-[#27332c] dark:bg-[#0b110e]">
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#173c2b] to-transparent dark:from-[#0b110e]" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#173c2b] to-transparent dark:from-[#0b110e]" aria-hidden="true" />
      <div className="vc-marquee-track flex w-max animate-vc-marquee-slow items-center gap-10">
        {loop.map((headline, index) => (
          <span key={`${headline}-${index}`} className="flex shrink-0 items-center gap-3 text-xs font-medium tracking-wide text-white/85">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f4a052]/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#f4c27e]">
              <Radio size={12} className="animate-vc-ticker-dot" /> News
            </span>
            {headline}
          </span>
        ))}
      </div>
    </div>
  );
}

function AboutSection() {
  return (
    <section id="about" className="relative overflow-hidden bg-[#f7f5ef] py-24 sm:py-32 dark:bg-[#0e1512]">
      <div className="pointer-events-none absolute -left-32 top-20 h-72 w-72 rounded-full bg-[#498160]/10 blur-[90px] animate-vc-orb" aria-hidden="true" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative grid items-center gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20" data-reveal>
          <div className="relative mx-auto w-full max-w-[520px] lg:mx-0">
            <div className="absolute -bottom-4 -left-4 h-2/3 w-2/3 border-b border-l border-[#d8b040]/70" aria-hidden="true" />
            <Image
              src="/images/community-students.jpg"
              alt="Students sharing ideas and learning together"
              width={1400}
              height={934}
              className="relative aspect-[0.92] w-full object-cover shadow-[0_24px_70px_rgba(27,57,38,0.14)]"
            />
            <div className="absolute -right-3 top-8 hidden h-24 w-1 bg-[#d8b040] sm:block" aria-hidden="true" />
          </div>
          <div className="py-2 lg:py-8">
            <span className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#bd873b]">
              <span className="h-px w-8 bg-[#d8b040]" /> Welcome to VillageConnect
            </span>
            <h2 className="mt-6 max-w-2xl font-serif text-4xl leading-[1.08] tracking-tight text-[#173c2b] sm:text-5xl lg:text-[3.6rem] dark:text-[#eaf1ec]">
              A place to stay connected, share, and reconnect.
            </h2>
            <div className="mt-7 grid gap-5 text-sm leading-7 text-[#68746b] sm:grid-cols-2 sm:gap-8 dark:text-[#a9b8b0]">
              <p>
                VillageConnect is a private digital home for the Agahozo-Shalom Youth Village community.
                It brings students and staff together to share stories, celebrate achievements, and keep village life close.
              </p>
              <p>
                Wherever your next chapter takes you, find familiar faces, discover what is happening, and keep belonging to one village family.
              </p>
            </div>
            <a href="#community" className="group mt-8 inline-flex min-h-12 items-center gap-3 bg-[#173c2b] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white transition duration-300 hover:bg-[#315f43] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-vc-green dark:bg-[#498160] dark:hover:bg-[#5a9a74]">
              Discover our community
              <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
            </a>
            <div className="mt-8 flex items-center gap-3 text-xs font-medium uppercase tracking-[0.12em] text-[#77827a] dark:text-[#93a49a]">
              <Shield size={16} className="text-[#bd873b]" aria-hidden="true" />
              A trusted, invitation-only community
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const SHOWCASE_REELS = [
  { id: 'r1', image: '/images/community-youth.jpg', name: 'Keza', caption: 'Sunset over the village grounds 🌅', likes: '1.2k' },
  { id: 'r2', image: '/images/community-students.jpg', name: 'Media Club', caption: 'Behind the scenes of talent night', likes: '860' },
  { id: 'r3', image: '/images/ground-community.jpg', name: 'Sports House', caption: 'Final whistle — what a match!', likes: '2.4k' },
  { id: 'r4', image: '/images/student-image.jpg', name: 'Aline', caption: 'Study circle hits different at dusk', likes: '640' },
];

function ReelPhone({ reel, compact = false }) {
  return (
    <div className={`relative shrink-0 overflow-hidden rounded-[1.9rem] border-[6px] border-black/60 bg-black shadow-[0_22px_50px_rgba(16,41,29,0.28)] ${compact ? 'w-[190px]' : 'w-[220px]'}`}>
      <div className="relative aspect-[9/16] w-full">
        <Image src={reel.image} alt={`Reel by ${reel.name}`} fill sizes="220px" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
        <span className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-white/40" />
        <div className="absolute inset-x-0 bottom-0 p-3">
          <p className="flex items-center gap-2 text-[11px] font-semibold text-white">
            <span className="grid h-6 w-6 place-items-center rounded-full bg-[#f4a052] text-[10px] font-bold text-[#173c2b]">{reel.name[0]}</span>
            {reel.name}
          </p>
          <p className="mt-1.5 line-clamp-2 text-[11px] leading-4 text-white/85">{reel.caption}</p>
          <p className="mt-2 inline-flex items-center gap-1.5 text-[10px] font-semibold text-white/75"><Heart size={12} className="fill-[#f4a052] text-[#f4a052]" /> {reel.likes}</p>
        </div>
        <span className="absolute right-2.5 top-2.5 grid h-7 w-7 place-items-center rounded-full bg-black/45 text-white backdrop-blur"><Play size={12} className="fill-white" /></span>
      </div>
    </div>
  );
}

function ReelsShowcase() {
  const column = [...SHOWCASE_REELS, ...SHOWCASE_REELS];

  return (
    <section id="reels" className="relative isolate overflow-hidden bg-white py-24 sm:py-32 dark:bg-[#0b110e]">
      <div className="pointer-events-none absolute -right-32 top-16 h-80 w-80 rounded-full bg-[#f49c46]/10 blur-[110px] animate-vc-glow" aria-hidden="true" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(360px,0.9fr)] lg:gap-16">
          <div data-reveal>
            <span className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-vc-orange">
              <span className="h-px w-8 bg-vc-orange" /> Village reels
            </span>
            <h2 className="mt-6 max-w-xl font-serif text-4xl leading-[1.06] tracking-tight text-[#173c2b] sm:text-5xl lg:text-[3.6rem] dark:text-[#eaf1ec]">
              Short videos that make you feel at home.
            </h2>
            <p className="mt-6 max-w-xl text-base leading-8 text-[#68746b] dark:text-[#a9b8b0]">
              Scroll reels from classmates, houses and clubs. Laugh, cheer and react — then
              share your own moment in seconds.
            </p>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
              {[
                { icon: Play, title: 'Auto-playing reels', detail: 'Swipe through a wall of village moments.' },
                { icon: Heart, title: 'React instantly', detail: 'Like, share and cheer for your friends.' },
                { icon: TrendingUp, title: 'See what is trending', detail: 'Only the freshest clips rise to the top.' },
                { icon: Camera, title: 'Share in seconds', detail: 'Upload from your phone, straight to the village.' },
              ].map(({ icon: Icon, title, detail }) => (
                <li key={title} className="flex items-start gap-3 rounded-2xl border border-[#e8ece4] bg-[#fbfcf9] p-4 dark:border-[#27332c] dark:bg-[#151d19]">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-vc-orange/10 text-vc-orange">
                    <Icon size={18} />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-[#26372c] dark:text-[#eaf1ec]">{title}</span>
                    <span className="mt-1 block text-xs leading-5 text-[#77827a] dark:text-[#93a49a]">{detail}</span>
                  </span>
                </li>
              ))}
            </ul>
            <a href="#noticeboard" className="group mt-8 inline-flex min-h-12 items-center gap-3 bg-[#173c2b] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white transition duration-300 hover:bg-[#315f43] dark:bg-[#498160] dark:hover:bg-[#5a9a74]">
              See what is on this week
              <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
            </a>
          </div>

          <div className="relative flex justify-center" data-reveal>
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-[380px] w-[320px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#498160]/10 blur-[70px]" aria-hidden="true" />
            <div className="relative h-[540px] w-[230px] overflow-hidden [mask-image:linear-gradient(180deg,transparent,#000_12%,#000_88%,transparent)] sm:h-[600px]">
              <div className="vc-marquee-track flex flex-col items-center gap-5 animate-vc-scroll-y">
                {column.map((reel, index) => <ReelPhone key={`${reel.id}-${index}`} reel={reel} />)}
              </div>
            </div>
            <div className="pointer-events-none absolute -left-2 top-16 hidden rounded-2xl border border-[#e8ece4] bg-white/95 px-3.5 py-2.5 shadow-lg backdrop-blur animate-vc-bob sm:block dark:border-[#27332c] dark:bg-[#151d19]/95">
              <p className="flex items-center gap-2 text-xs font-semibold text-[#26372c] dark:text-[#eaf1ec]"><Sparkles size={14} className="text-vc-gold" /> New reel posted</p>
            </div>
            <div className="pointer-events-none absolute -right-1 bottom-20 hidden rounded-2xl border border-[#e8ece4] bg-white/95 px-3.5 py-2.5 shadow-lg backdrop-blur animate-vc-bob sm:block dark:border-[#27332c] dark:bg-[#151d19]/95" style={{ animationDelay: '-2s' }}>
              <p className="flex items-center gap-2 text-xs font-semibold text-[#26372c] dark:text-[#eaf1ec]"><Flame size={14} className="text-vc-orange" /> Trending now</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function AnimatedCount({ value, active }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!active || !Number.isFinite(Number(value))) return undefined;
    const target = Number(value);
    let frame;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      frame = requestAnimationFrame(() => setCount(target));
      return () => cancelAnimationFrame(frame);
    }

    let startTime;
    const duration = 1400;
    const animate = (time) => {
      if (startTime === undefined) startTime = time;
      const progress = Math.min((time - startTime) / duration, 1);
      setCount(Math.round(target * (1 - ((1 - progress) ** 3))));
      if (progress < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [active, value]);

  return value == null
    ? '—'
    : count.toLocaleString();
}

function CommunityChartCards() {
  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    async function loadStats() {
      try {
        const response = await fetch('/api/community/stats', { signal: controller.signal, cache: 'no-store' });
        const payload = await response.json();
        if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not load community totals.');
        setStats(payload.data);
      } catch (error) {
        if (error.name !== 'AbortError') setStatsError(error.message || 'Could not load community totals.');
      }
    }
    loadStats();
    return () => controller.abort();
  }, []);

  return (
    <div className="relative mx-auto h-[310px] w-full max-w-[430px] sm:h-[360px]">
      <div
        aria-hidden="true"
        className="landing-float-card absolute left-[15%] top-[4%] h-[72%] w-[76%] rounded-[1.7rem] border border-white/40 bg-[#70bdd0] shadow-[0_24px_50px_rgba(4,28,21,0.22)]"
        style={{ '--card-rotation': '10deg', '--float-duration': '8.5s', '--float-delay': '-2s' }}
      />
      <div
        aria-hidden="true"
        className="landing-float-card absolute left-[9%] top-[10%] h-[74%] w-[78%] rounded-[1.7rem] border border-white/70 bg-[#e8f2ed] shadow-[0_22px_46px_rgba(4,28,21,0.2)] dark:border-[#27332c] dark:bg-[#1b2620]"
        style={{ '--card-rotation': '5deg', '--float-duration': '7.5s', '--float-delay': '-4s' }}
      />
      <div
        className="landing-float-card absolute left-[3%] top-[16%] h-[77%] w-[86%] overflow-hidden rounded-[1.7rem] border border-white/80 bg-white shadow-[0_30px_70px_rgba(4,28,21,0.28)] dark:border-[#27332c] dark:bg-[#151d19]"
        style={{ '--card-rotation': '0deg', '--float-duration': '6.5s', '--float-delay': '-1s' }}
      >
        <div className="relative flex h-full flex-col justify-between p-4 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[#bd873b] sm:text-[10px]">VillageConnect community</span>
              <p className="mt-1 font-serif text-lg text-[#173c2b] sm:text-xl dark:text-[#eaf1ec]">Here, together</p>
            </div>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#edf5ef] text-[#498160] sm:h-10 sm:w-10 dark:bg-[#498160]/20 dark:text-[#8fd0ab]">
              <Sparkles size={17} />
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-[#e7eee8] bg-[#f7faf7] px-3 py-2.5 dark:border-[#27332c] dark:bg-[#111815]">
              <div className="flex items-center gap-1.5 text-[#498160] dark:text-[#8fd0ab]">
                <GraduationCap size={15} aria-hidden="true" />
                <span className="text-[9px] font-semibold uppercase tracking-wide">Students</span>
              </div>
              <p className="mt-1 text-xl font-bold tabular-nums text-[#173c2b] sm:text-2xl dark:text-[#eaf1ec]">
                <AnimatedCount value={stats?.students} active={Boolean(stats)} />
              </p>
            </div>
            <div className="rounded-xl border border-[#e7eee8] bg-[#f7faf7] px-3 py-2.5 dark:border-[#27332c] dark:bg-[#111815]">
              <div className="flex items-center gap-1.5 text-[#498160] dark:text-[#8fd0ab]">
                <BriefcaseBusiness size={14} aria-hidden="true" />
                <span className="text-[9px] font-semibold uppercase tracking-wide">Staff</span>
              </div>
              <p className="mt-1 text-xl font-bold tabular-nums text-[#173c2b] sm:text-2xl dark:text-[#eaf1ec]">
                <AnimatedCount value={stats?.staff} active={Boolean(stats)} />
              </p>
            </div>
          </div>

          <div className="relative h-[70px] overflow-hidden rounded-xl border border-[#e7eee8] bg-[#f7faf7] sm:h-[82px] dark:border-[#27332c] dark:bg-[#111815]"
            style={{ backgroundImage: 'linear-gradient(rgba(73,129,96,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(73,129,96,0.08) 1px, transparent 1px)', backgroundSize: '22px 18px' }}>
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 300 90" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id="community-chart-fill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#25a66a" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#25a66a" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d="M0 72 C28 62 35 67 58 51 S91 62 116 42 S155 48 177 31 S218 42 239 22 S273 28 300 10 V90 H0 Z" fill="url(#community-chart-fill)" />
              <path d="M0 72 C28 62 35 67 58 51 S91 62 116 42 S155 48 177 31 S218 42 239 22 S273 28 300 10" fill="none" stroke="#25a66a" strokeWidth="3" strokeLinecap="round" />
              <circle cx="300" cy="10" r="4" fill="#25a66a" />
            </svg>
          </div>
          {statsError ? (
            <p role="alert" className="text-[10px] text-[#9d4f32]">{statsError}</p>
          ) : (
            <p className="flex items-center justify-between border-t border-[#edf0ed] pt-2 text-[9px] font-medium text-[#77827a] sm:text-[10px] dark:border-[#27332c] dark:text-[#93a49a]">
              <span>Active members</span><span>One village, growing together</span>
            </p>
          )}
        </div>
      </div>
      <div className="absolute -bottom-1 right-[1%] rounded-full border border-white/20 bg-[#10291d]/65 px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.15em] text-white shadow-lg backdrop-blur sm:right-[2%] sm:px-4 sm:py-2 sm:text-[10px]">
        One community, many stories
      </div>
    </div>
  );
}

function CommunitySection() {
  return (
    <section id="community" className="bg-white py-28 sm:py-36 dark:bg-[#0b110e]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative isolate overflow-hidden bg-[#173c2b] px-6 py-14 text-center shadow-[0_28px_70px_rgba(27,57,38,0.16)] sm:px-12 sm:py-20 lg:px-16 lg:py-24 dark:bg-[#111815] dark:shadow-none" data-reveal>
          <div className="pointer-events-none absolute -right-20 -top-32 -z-10 h-96 w-96 rounded-full border border-white/10 animate-vc-orb" aria-hidden="true" />
          <div className="pointer-events-none absolute -right-8 -top-20 -z-10 h-72 w-72 rounded-full border border-white/10" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-40 left-1/3 -z-10 h-96 w-96 rounded-full bg-[#d8b040]/10 blur-[90px] animate-vc-glow" aria-hidden="true" />
          <div className="relative">
            <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(360px,0.95fr)] lg:gap-12">
              <div className="mx-auto max-w-2xl lg:mx-0 lg:text-left">
              <span className="inline-flex items-center justify-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#f4c27e]">
                <span className="h-px w-8 bg-[#f4c27e]" /> Our community <span className="h-px w-8 bg-[#f4c27e]" />
              </span>
              <h2 className="mx-auto mt-6 max-w-3xl font-serif text-5xl leading-[1.04] text-white sm:text-6xl lg:mx-0 lg:text-7xl">
                One village. <span className="italic text-[#f4c27e]">One family.</span>
              </h2>
              <p className="mx-auto mt-7 max-w-2xl text-base leading-8 text-white/75 sm:text-lg lg:mx-0">
                At Agahozo-Shalom, connection is part of what makes a place feel like home.
                VillageConnect carries that spirit into every new chapter.
              </p>
              </div>
              <CommunityChartCards />
            </div>
            <div className="mt-12 grid gap-4 text-left sm:mt-16 sm:grid-cols-3 sm:gap-0">
              {[
                { icon: Users, title: 'Belonging', detail: 'Built around one community' },
                { icon: Heart, title: 'Connection', detail: 'Stay close, wherever you are' },
                { icon: Sparkles, title: 'Shared moments', detail: 'Celebrate life together' },
              ].map(({ icon: Icon, title, detail }, index) => (
                <div key={title} className={`flex items-center gap-4 border-t border-white/15 py-5 sm:px-5 sm:py-4 ${index ? 'sm:border-l' : ''}`}>
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-white/20 text-[#f4c27e]">
                    <Icon size={18} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-base font-semibold text-white">{title}</p>
                    <p className="mt-1.5 text-sm text-white/65">{detail}</p>
                  </div>
                  <span className="ml-auto font-serif text-base italic text-white/35">0{index + 1}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function FeaturesSection() {
  const features = [
    {
      icon: Users,
      title: 'Connect with Friends',
      description: 'Find and connect with fellow students and staff. Build meaningful relationships within our village community.',
      color: 'bg-vc-green/10 text-vc-green dark:bg-[#498160]/20 dark:text-[#8fd0ab]',
      href: '/search',
    },
    {
      icon: Camera,
      title: 'Share Your Moments',
      description: 'Post photos, videos, and stories from your daily village life. Capture and share unforgettable memories.',
      color: 'bg-vc-orange/10 text-vc-orange',
      href: '/create',
    },
    {
      icon: BookOpen,
      title: 'Discover Departments',
      description: 'Explore department activities from Sports to Technology, Culture to Community Service.',
      color: 'bg-[#eaf0e8] text-[#456b50] dark:bg-[#498160]/20 dark:text-[#8fd0ab]',
      href: '/departments',
    },
    {
      icon: Calendar,
      title: 'Events & Announcements',
      description: 'Never miss village events, school announcements, celebrations, and important community updates.',
      color: 'bg-vc-gold/10 text-vc-gold',
      href: '/events',
    },
    {
      icon: MessageCircle,
      title: 'Private Messaging',
      description: 'Chat privately with friends and groups. Share messages, photos, and stay in touch securely.',
      color: 'bg-[#edf5ef] text-[#326447] dark:bg-[#498160]/20 dark:text-[#8fd0ab]',
      href: '/messages',
    },
    {
      icon: Award,
      title: 'Celebrate Achievements',
      description: 'Recognize and celebrate student achievements, milestones, and community contributions.',
      color: 'bg-[#fff1e2] text-[#c86c2f] dark:bg-[#f49c46]/15',
      href: '/explore',
    },
  ];

  return (
    <section id="features" className="relative overflow-hidden bg-white py-28 sm:py-36 dark:bg-[#0b110e]">
      <div className="pointer-events-none absolute -right-36 top-24 h-96 w-96 rounded-full bg-[#f49c46]/[0.07] blur-[100px] animate-vc-glow" aria-hidden="true" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative mx-auto max-w-2xl text-center" data-reveal>
          <span className="inline-flex items-center gap-2 text-vc-orange font-semibold text-xs uppercase tracking-[0.2em]"><span className="h-px w-8 bg-vc-orange" /> Made for village life</span>
          <h2 className="mt-5 font-serif text-4xl leading-tight tracking-tight text-[#173c2b] sm:text-5xl lg:text-6xl dark:text-[#eaf1ec]">
            Everything You Need to Stay Connected
          </h2>
          <p className="mx-auto mt-6 max-w-xl text-[#68746b] text-base leading-8 sm:text-lg dark:text-[#a9b8b0]">
            VillageConnect brings together the tools you need to be part of our vibrant community.
          </p>
        </div>

        <div className="relative mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
          {features.map((feature, i) => (
            <Link key={feature.title} href={feature.href}
              data-reveal
              className="group relative block overflow-hidden rounded-[1.6rem] border border-[#e8ece4] bg-[#fbfcf9] p-8 transition-all duration-300 hover:-translate-y-2 hover:border-[#cbdacb] hover:bg-white hover:shadow-[0_22px_50px_rgba(28,66,42,0.12)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-vc-green sm:p-9 dark:border-[#27332c] dark:bg-[#151d19] dark:hover:border-[#3a6b4e] dark:hover:bg-[#182420]"
              style={{ '--reveal-delay': `${i * 70}ms` }}>
              <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#498160]/[0.04] transition duration-500 group-hover:scale-150 group-hover:bg-[#498160]/[0.08]" aria-hidden="true" />
              <div className={`relative grid h-14 w-14 place-items-center rounded-2xl ${feature.color} transition duration-300 group-hover:rotate-[-5deg] group-hover:scale-110`}>
                <feature.icon size={25} strokeWidth={1.8} />
              </div>
              <h3 className="relative mt-7 text-xl font-bold text-[#26372c] sm:text-2xl dark:text-[#eaf1ec]">{feature.title}</h3>
              <p className="relative mt-4 text-base leading-7 text-[#68746b] dark:text-[#a9b8b0]">{feature.description}</p>
              <span className="relative mt-7 inline-flex items-center gap-2 text-base font-semibold text-vc-green dark:text-[#8fd0ab]">
                Explore <ArrowRight size={15} className="transition-transform duration-300 group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function AdCard({ ad }) {
  const Icon = ad.icon || BadgePercent;
  const gradient = ad.accent || 'from-[#498160] to-[#25a66a]';
  return (
    <div className="group relative flex h-full w-[300px] shrink-0 flex-col overflow-hidden rounded-3xl border border-[#e8ece4] bg-[#fbfcf9] transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_20px_45px_rgba(28,66,42,0.14)] sm:w-[330px] dark:border-[#27332c] dark:bg-[#151d19]">
      <div className={`pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-gradient-to-br ${gradient} opacity-20 blur-2xl transition group-hover:opacity-40`} aria-hidden="true" />
      {ad.image_url ? (
        <div className="relative h-40 w-full overflow-hidden">
          <Image src={ad.image_url} alt={ad.title} width={480} height={300} unoptimized className="h-full w-full object-cover animate-vc-ad-photo" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
          <span className="absolute left-3 top-3 grid h-9 w-9 place-items-center rounded-xl bg-black/45 text-white backdrop-blur">
            <Icon size={17} />
          </span>
          {ad.price_label && (
            <span className="absolute bottom-3 left-3 rounded-full bg-[#f4c27e] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#173c2b]">
              {ad.price_label}
            </span>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 p-5 pb-0">
          <span className={`grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br ${gradient} text-white shadow-sm`}>
            <Icon size={20} />
          </span>
          {ad.price_label && (
            <span className="rounded-full border border-[#e2e9e2] bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#498160] dark:border-[#27332c] dark:bg-[#111815] dark:text-[#8fd0ab]">
              {ad.price_label}
            </span>
          )}
        </div>
      )}
      <div className={`flex flex-1 flex-col ${ad.image_url ? 'p-5' : 'px-5 pb-5 pt-4'}`}>
        <p className="text-base font-bold text-[#26372c] dark:text-[#eaf1ec]">{ad.title}</p>
        <p className="mt-2 line-clamp-3 flex-1 text-sm leading-6 text-[#68746b] dark:text-[#a9b8b0]">{ad.description}</p>
        <p className="mt-4 flex items-center gap-2 border-t border-[#edf0ed] pt-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#77827a] dark:border-[#27332c] dark:text-[#93a49a]">
          <BadgePercent size={13} className="text-vc-orange" /> {ad.department_name || 'VillageConnect'}
        </p>
      </div>
    </div>
  );
}

function VillageNoticeboard({ events, promotions }) {
  const ads = promotions.length
    ? promotions.map((promotion) => ({
        id: promotion.id,
        title: promotion.title,
        description: promotion.description,
        price_label: promotion.price_label,
        department_name: promotion.department_name,
        image_url: promotion.image_url,
        icon: promotion.kind === 'service' ? Ticket : ShoppingBag,
      }))
    : FALLBACK_PROMOTIONS;

  const [featured, setFeatured] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return undefined;
    const timer = setInterval(() => setFeatured((index) => (index + 1) % ads.length), 4200);
    return () => clearInterval(timer);
  }, [ads.length, paused]);

  const active = ads[featured % ads.length];
  const ActiveIcon = active?.icon || BadgePercent;
  const marqueeAds = [...ads, ...ads];
  const upcoming = (events.length ? events : FALLBACK_EVENTS).slice(0, 4);

  return (
    <section id="noticeboard" className="relative isolate overflow-hidden bg-[#edf2ed] py-24 sm:py-32 dark:bg-[#111815]">
      <div className="pointer-events-none absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-[#498160]/10 blur-[110px] animate-vc-orb" aria-hidden="true" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center" data-reveal>
          <span className="inline-flex items-center gap-2 text-[#bd873b] font-semibold text-xs uppercase tracking-[0.2em]">
            <span className="h-px w-8 bg-[#d8b040]" /> Village noticeboard
          </span>
          <h2 className="mt-5 font-serif text-4xl leading-tight tracking-tight text-[#173c2b] sm:text-5xl lg:text-6xl dark:text-[#eaf1ec]">
            News, events &amp; what everyone is talking about
          </h2>
          <p className="mx-auto mt-6 max-w-xl text-base leading-8 text-[#68746b] sm:text-lg dark:text-[#a9b8b0]">
            Advertisements, market stalls and upcoming moments — all moving through the village in real time,
            so nobody misses a thing.
          </p>
        </div>

        <div className="mt-14 grid gap-10 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-14">
          {/* Rotating featured advertisement */}
          <div
            data-reveal
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            className="relative"
          >
            <p className="mb-3 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#498160] dark:text-[#8fd0ab]">
              <Sparkles size={13} /> Featured right now
            </p>
            <div key={active?.id} className="animate-vc-ad relative isolate overflow-hidden rounded-[1.8rem] bg-[#173c2b] p-7 text-white shadow-[0_26px_60px_rgba(23,60,43,0.22)] sm:p-9">
              {active?.image_url && (
                <>
                  <Image src={active.image_url} alt="" fill unoptimized className="absolute inset-0 -z-10 object-cover animate-vc-ad-photo" />
                  <div className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(100deg,rgba(11,32,22,0.96)_0%,rgba(11,32,22,0.82)_46%,rgba(11,32,22,0.42)_100%)]" aria-hidden="true" />
                </>
              )}
              <div className="pointer-events-none absolute -right-14 -top-16 -z-10 h-56 w-56 rounded-full bg-[#f4a052]/25 blur-[70px] animate-vc-glow" aria-hidden="true" />
              <div className="pointer-events-none absolute -bottom-16 -left-10 -z-10 h-48 w-48 rounded-full border border-white/10 animate-vc-orb" aria-hidden="true" />
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#f4c27e]">
                <Radio size={12} className="animate-vc-ticker-dot" /> Promoting in the village
              </span>
              <div className="mt-6 flex items-center gap-4">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#f4a052] to-[#d8b040] text-[#173c2b] shadow-lg">
                  <ActiveIcon size={24} />
                </span>
                <h3 className="font-serif text-2xl leading-tight sm:text-3xl">{active?.title}</h3>
              </div>
              <p className="mt-5 max-w-md text-sm leading-7 text-white/80 sm:text-base">{active?.description}</p>
              <div className="mt-7 flex flex-wrap items-center gap-4">
                {active?.price_label && (
                  <span className="rounded-xl border border-[#f4c27e]/60 bg-[#f4c27e] px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-[#173c2b]">
                    {active.price_label}
                  </span>
                )}
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-white/70">{active?.department_name}</span>
                <button type="button" onClick={() => signIn('google', { callbackUrl: '/feed' })}
                  className="ml-auto inline-flex items-center gap-2 text-sm font-semibold text-[#f4c27e] transition hover:text-white">
                  Join in <ArrowRight size={15} />
                </button>
              </div>
              <div className="mt-6 flex items-center gap-1.5" aria-hidden="true">
                {ads.map((ad, index) => (
                  <span key={ad.id} className={`h-1.5 rounded-full transition-all ${index === featured % ads.length ? 'w-6 bg-[#f4c27e]' : 'w-1.5 bg-white/30'}`} />
                ))}
              </div>
            </div>
          </div>

          {/* Upcoming moments */}
          <div data-reveal>
            <p className="mb-3 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#498160] dark:text-[#8fd0ab]">
              <Calendar size={13} /> Coming up in the village
            </p>
            <ul className="space-y-3">
              {upcoming.map((event, index) => {
                const date = new Date(`${String(event.date).slice(0, 10)}T12:00:00`);
                return (
                  <li key={event.id}
                    className="flex items-center gap-4 rounded-2xl border border-[#e0e8e0] bg-white/80 p-4 transition duration-300 hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_14px_36px_rgba(28,66,42,0.1)] sm:gap-5 sm:p-5 dark:border-[#27332c] dark:bg-[#151d19]/80 dark:hover:bg-[#182420]"
                    style={{ '--reveal-delay': `${index * 60}ms` }}>
                    <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#498160] to-[#3a6b4e] text-white shadow-sm">
                      <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-white/80">{date.toLocaleDateString('en-US', { month: 'short' })}</span>
                      <span className="text-2xl font-bold leading-5">{date.getDate()}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-base font-semibold text-[#26372c] dark:text-[#eaf1ec]">{event.title}</span>
                      {event.location && (
                        <span className="mt-1 flex items-center gap-1.5 text-xs text-[#77827a] dark:text-[#93a49a]">
                          <MapPin size={12} /> {event.location}
                        </span>
                      )}
                    </span>
                    <ArrowRight size={17} className="shrink-0 text-[#498160] dark:text-[#8fd0ab]" aria-hidden="true" />
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* Endless animated advertisement marquee */}
        <div className="vc-marquee-track relative mt-14 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]">
          <div className="flex w-max animate-vc-marquee gap-5 py-2">
            {marqueeAds.map((ad, index) => <AdCard key={`${ad.id}-${index}`} ad={ad} />)}
          </div>
        </div>
      </div>
    </section>
  );
}

function FAQSection() {
  const [open, setOpen] = useState(null);
  const faqs = [
    {
      q: 'Who can access VillageConnect?',
      a: 'Only students and staff of Agahozo-Shalom Youth Village whose email addresses have been authorized by the school administrator can access the platform.',
    },
    {
      q: 'How do I sign in?',
      a: 'Click "Continue with Google" and sign in with the Google account associated with your authorized email address. No separate registration is needed.',
    },
    {
      q: 'Can I invite my friends from outside the village?',
      a: 'VillageConnect is exclusively for ASYV community members. Only the school administrator can authorize new email addresses.',
    },
    {
      q: 'Is my data safe?',
      a: 'Yes. We use secure authentication, encrypted connections, and strict access controls. Private messages are only visible to conversation participants.',
    },
    {
      q: 'What can I do on VillageConnect?',
      a: 'You can share posts, photos, and videos, publish stories, watch community reels, chat with friends, discover department activities, view events, and much more.',
    },
  ];

  return (
    <section id="faq" className="bg-[#f7f5ef] py-28 sm:py-36 dark:bg-[#0e1512]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <div className="text-center" data-reveal>
          <span className="text-vc-green font-semibold text-xs uppercase tracking-[0.2em] dark:text-[#8fd0ab]">Here to help</span>
          <h2 className="mt-5 font-serif text-4xl tracking-tight text-[#173c2b] sm:text-5xl lg:text-6xl dark:text-[#eaf1ec]">Frequently Asked Questions</h2>
        </div>

        <div className="mt-16 space-y-4" data-reveal>
          {faqs.map((faq, i) => (
            <div key={i} className={`overflow-hidden rounded-2xl border transition-all duration-300 ${open === i ? 'border-[#cbdacb] bg-white shadow-md dark:border-[#3a6b4e] dark:bg-[#151d19]' : 'border-[#e5e8df] bg-white/75 hover:bg-white dark:border-[#27332c] dark:bg-[#151d19]/70 dark:hover:bg-[#182420]'}`}>
              <button
                onClick={() => setOpen(open === i ? null : i)}
                aria-expanded={open === i}
                className="flex w-full items-center justify-between gap-5 p-6 text-left transition-colors hover:bg-[#fbfcf9] sm:p-7 dark:hover:bg-[#182420]"
              >
                <span className="pr-4 text-base font-semibold text-[#26372c] sm:text-lg dark:text-[#eaf1ec]">{faq.q}</span>
                <ChevronDown size={20} className={`shrink-0 text-vc-green transition-transform duration-300 dark:text-[#8fd0ab] ${open === i ? 'rotate-180' : ''}`} />
              </button>
              {open === i && (
                <div className="animate-fade-in px-6 pb-7 text-base leading-8 text-[#68746b] sm:px-7 dark:text-[#a9b8b0]">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CTASection() {
  return (
    <section className="relative isolate overflow-hidden bg-[#173c2b] py-28 sm:py-36 dark:bg-[#0b110e]">
      <div className="pointer-events-none absolute -right-20 -top-32 -z-10 h-96 w-96 rounded-full bg-[#f49c46]/20 blur-[100px] animate-vc-glow" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-24 bottom-0 -z-10 h-80 w-80 rounded-full bg-[#498160]/25 blur-[110px] animate-vc-orb" aria-hidden="true" />
      <div className="mx-auto max-w-4xl px-4 text-center sm:px-6" data-reveal>
        <span className="mx-auto mb-6 inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-[#ffbd78] backdrop-blur-md animate-vc-bob"><Sparkles size={25} /></span>
        <h2 className="font-serif text-4xl leading-tight text-white sm:text-5xl lg:text-6xl">
          Your village is always <span className="italic text-[#ffbd78]">within reach.</span>
        </h2>
        <p className="mx-auto mt-6 max-w-xl text-base leading-8 text-white/75 sm:text-lg">
          Join your community on VillageConnect. Share, discover, and stay connected with the people who matter most.
        </p>
        <button type="button" onClick={() => signIn('google', { callbackUrl: '/feed' })}
          className="vc-shine group mt-9 inline-flex min-h-14 items-center gap-3 border border-[#f4c27e] bg-[#f4c27e] px-8 py-4 text-sm font-semibold uppercase tracking-[0.14em] text-[#173c2b] shadow-xl transition duration-300 hover:-translate-y-1 hover:border-white hover:bg-white hover:shadow-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:text-base">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-white"><GoogleMark className="h-4 w-4" /></span>
          Continue with Google
          <ArrowRight size={17} className="transition-transform duration-300 group-hover:translate-x-1" />
        </button>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="bg-[#10291d] py-16 text-white dark:bg-[#080d0b]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-3">
              <BrandMark size={42} className="text-white" />
              <span className="font-bold text-xl">VillageConnect</span>
            </div>
            <p className="mt-4 text-gray-400 max-w-sm leading-relaxed">
              The private digital community for Agahozo-Shalom Youth Village. One Village. One Community. One Connection.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-sm uppercase tracking-widest text-gray-400 mb-4">Platform</h4>
            <ul className="space-y-3">
              <li><a href="#about" className="text-gray-300 hover:text-white transition-colors text-sm">About</a></li>
              <li><a href="#reels" className="text-gray-300 hover:text-white transition-colors text-sm">Reels</a></li>
              <li><a href="#features" className="text-gray-300 hover:text-white transition-colors text-sm">Features</a></li>
              <li><a href="#noticeboard" className="text-gray-300 hover:text-white transition-colors text-sm">Noticeboard</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-sm uppercase tracking-widest text-gray-400 mb-4">Community</h4>
            <ul className="space-y-3">
              <li><a href="#noticeboard" className="text-gray-300 hover:text-white transition-colors text-sm">Events &amp; Adverts</a></li>
              <li><a href="#faq" className="text-gray-300 hover:text-white transition-colors text-sm">Help &amp; FAQ</a></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-gray-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-gray-500 text-sm">
            © VillageConnect — Agahozo-Shalom Youth Village, Rwanda
          </p>
          <p className="text-gray-500 text-sm">
            One Village. One Community. One Connection.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default function LandingPage() {
  const [highlights, setHighlights] = useState({ events: [], promotions: [] });

  useEffect(() => {
    const controller = new AbortController();
    async function loadHighlights() {
      try {
        const response = await fetch('/api/public/highlights', { signal: controller.signal, cache: 'no-store' });
        const payload = await response.json();
        if (response.ok && payload.success) {
          setHighlights({ events: payload.data.events || [], promotions: payload.data.promotions || [] });
        }
      } catch {
        /* keep curated fallbacks */
      }
    }
    loadHighlights();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const revealItems = Array.from(document.querySelectorAll('[data-reveal]'));
    if (!revealItems.length) return undefined;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      revealItems.forEach((item) => item.classList.add('is-visible'));
      return undefined;
    }

    document.documentElement.classList.add('landing-motion-ready');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -32px 0px' });

    revealItems.forEach((item) => observer.observe(item));
    return () => {
      observer.disconnect();
      document.documentElement.classList.remove('landing-motion-ready');
    };
  }, []);

  return (
    <main className="flex-1 bg-white dark:bg-[#0b110e]">
      <Navbar />
      <HeroSection />
      <LiveTicker events={highlights.events} />
      <AboutSection />
      <ReelsShowcase />
      <CommunitySection />
      <FeaturesSection />
      <VillageNoticeboard events={highlights.events} promotions={highlights.promotions} />
      <FAQSection />
      <CTASection />
      <Footer />
      <NewsAssistant />
    </main>
  );
}
