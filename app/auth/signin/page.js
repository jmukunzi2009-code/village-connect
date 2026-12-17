'use client';

import { signIn } from 'next-auth/react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Shield, Sparkles } from 'lucide-react';
import { useState } from 'react';
import BrandMark from '@/components/brand-mark';

function GoogleMark() {
  return (
    <svg aria-hidden="true" className="h-5 w-5 shrink-0" viewBox="0 0 24 24">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
    </svg>
  );
}

export default function SignInPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      const requestedCallback = new URLSearchParams(window.location.search).get('callbackUrl');
      const callbackUrl = requestedCallback?.startsWith('/') && !requestedCallback.startsWith('//')
        ? requestedCallback
        : '/feed';
      await signIn('google', { callbackUrl });
    } catch {
      setLoading(false);
      setError('Google sign-in could not be started. Please try again.');
    }
  };

  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[#102e21] px-4 py-8 sm:px-8">
      <Image
        src="/images/ground-community.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />
      <div className="absolute inset-0 bg-[linear-gradient(125deg,rgba(10,36,25,0.88)_0%,rgba(19,58,40,0.72)_48%,rgba(11,37,28,0.88)_100%)]" />
      <div className="pointer-events-none absolute -left-32 top-1/4 h-80 w-80 rounded-full bg-[#f4a052]/15 blur-[100px]" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-[#6c9d77]/20 blur-[110px]" aria-hidden="true" />

      <section className="relative z-10 w-full max-w-[540px] rounded-[2rem] border border-white/50 bg-[#fffefa]/95 p-6 shadow-[0_32px_100px_rgba(3,18,11,0.42)] backdrop-blur-xl sm:p-10">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center gap-3 rounded-xl text-left">
            <BrandMark size={44} className="text-[#498160]" />
            <span>
              <span className="block text-sm font-semibold tracking-tight text-[#20372a]">VillageConnect</span>
              <span className="block text-[10px] uppercase tracking-[0.14em] text-[#7a857c]">ASYV community</span>
            </span>
          </Link>
          <Link href="/" aria-label="Back to home" className="grid h-10 w-10 place-items-center rounded-full border border-[#e5e9e3] text-[#607168] transition hover:bg-[#edf5ef] hover:text-[#326447]">
            <ArrowLeft size={17} />
          </Link>
        </div>

        <div className="mt-8 text-center sm:mt-10">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full bg-[#eaf3ec] px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#3d7552]">
            <Sparkles size={13} className="text-[#d8863f]" />
            Private member access
          </div>
          <h1 className="mt-5 font-serif text-3xl font-semibold leading-tight tracking-[-0.035em] text-[#202923] sm:text-[2.65rem]">
            Welcome back to your village.
          </h1>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-[#68746b] sm:text-base">
            Sign in with the Google account that an ASYV administrator authorized for you.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSignIn}
          disabled={loading}
          className="mt-7 flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl border border-[#dfe6df] bg-white px-5 py-4 font-semibold text-[#29372e] shadow-[0_8px_24px_rgba(28,48,34,0.06)] transition duration-200 hover:-translate-y-0.5 hover:border-[#9cbba3] hover:shadow-[0_14px_30px_rgba(28,48,34,0.1)] disabled:cursor-wait disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#498160]"
        >
          {loading ? (
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#d9e3da] border-t-[#498160]" />
          ) : (
            <GoogleMark />
          )}
          {loading ? 'Connecting to Google…' : 'Continue with Google'}
          {!loading && <ArrowRight size={17} className="ml-auto text-[#8a948c]" />}
        </button>

        {error && <p role="alert" className="mt-4 rounded-xl bg-[#fff0e8] px-4 py-3 text-sm text-[#a94f2f]">{error}</p>}

        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[#dfe9e1] bg-[#edf5ef] p-4">
          <Shield size={19} className="mt-0.5 shrink-0 text-[#498160]" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-[#354139]">Your community, kept private</p>
            <p className="mt-1 text-xs leading-5 text-[#68746b] sm:text-sm">
              No public registration. Only administrator-approved email addresses can enter.
            </p>
          </div>
        </div>

        <p className="mt-6 text-center text-[11px] leading-5 text-[#8a948c]">
          By continuing, you agree to follow the VillageConnect community guidelines.
        </p>
      </section>
    </main>
  );
}
