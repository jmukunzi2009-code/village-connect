'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import BrandMark from '@/components/brand-mark';
import { ArrowLeft, Building2, LayoutDashboard, Layers, LogOut, Menu, PenLine, ShieldCheck, Users, X } from 'lucide-react';

const navigation = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/students', label: 'Students & invitations', icon: Users },
  { href: '/admin/departments', label: 'Departments', icon: Layers },
  { href: '/admin/department-access', label: 'Department access', icon: Building2 },
  { href: '/create', label: 'Create a post', icon: PenLine },
];

export default function AdminShell({ children }) {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#f7f8f6] lg:grid lg:grid-cols-[296px_minmax(0,1fr)]">
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close administration menu"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-[#10291d]/45 backdrop-blur-[2px] lg:hidden"
        />
      )}

      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[296px] flex-col border-r border-[#e8ede8] bg-white px-5 py-6 shadow-[10px_0_40px_rgba(27,48,34,0.06)] transition-transform duration-200 lg:sticky lg:inset-y-auto lg:left-auto lg:top-0 lg:h-screen lg:translate-x-0 lg:shadow-none ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between px-2">
          <Link href="/admin" onClick={() => setMobileOpen(false)} className="flex items-center gap-3">
            <BrandMark size={42} className="text-[#498160]" />
            <span className="text-[17px] font-semibold tracking-tight text-[#23372b]">VillageConnect</span>
          </Link>
          <button type="button" aria-label="Close administration menu" onClick={() => setMobileOpen(false)} className="rounded-lg p-2 text-[#68746b] hover:bg-[#f1f5f1] lg:hidden">
            <X size={19} />
          </button>
        </div>

        <div className="mx-2 mt-8 rounded-2xl bg-[#163c2b] p-4 text-white">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-white/75">
            <ShieldCheck size={15} className="text-[#f4a052]" /> Admin workspace
          </div>
          <p className="mt-2 text-sm leading-5 text-white/90">Manage member access and keep the community thriving.</p>
        </div>

        <p className="px-3 pb-2 pt-8 text-[10px] font-bold uppercase tracking-[0.18em] text-[#9aa39b]">Workspace</p>
        <nav aria-label="Administration" className="space-y-1">
          {navigation.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || (href !== '/admin' && pathname.startsWith(`${href}/`));
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${
                  active
                    ? 'bg-[#eaf3ec] text-[#326447] shadow-[inset_3px_0_0_#498160]'
                    : 'text-[#68746b] hover:bg-[#f6f8f6] hover:text-[#26372c]'
                }`}
              >
                <Icon size={18} strokeWidth={active ? 2.2 : 1.8} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto space-y-3">
          <Link href="/feed" className="flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium text-[#68746b] transition hover:bg-[#f6f8f6] hover:text-[#26372c]">
            <ArrowLeft size={17} /> Back to community
          </Link>
          <div className="flex items-center gap-3 border-t border-[#edf0ed] px-2 pt-4">
            {session?.user?.image ? (
              <Image src={session.user.image} alt="" width={38} height={38} className="rounded-full object-cover" />
            ) : (
              <div className="grid h-[38px] w-[38px] place-items-center rounded-full bg-[#eaf3ec] text-sm font-semibold text-[#326447]">
                {session?.user?.name?.[0] || 'A'}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[#354139]">{session?.user?.name || 'Administrator'}</p>
              <p className="truncate text-xs text-[#8a948c]">Administrator</p>
            </div>
            <button type="button" aria-label="Sign out" onClick={() => signOut({ callbackUrl: '/' })} className="rounded-lg p-2 text-[#8a948c] transition hover:bg-[#fff0e8] hover:text-[#b65d2d]">
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#e8ede8] bg-white/90 px-4 backdrop-blur-md lg:hidden">
          <button type="button" aria-label="Open administration menu" onClick={() => setMobileOpen(true)} className="rounded-lg p-2 text-[#34483a] hover:bg-[#f1f5f1]">
            <Menu size={20} />
          </button>
          <span className="text-sm font-semibold text-[#26372c]">Admin workspace</span>
          <span className="w-9" aria-hidden="true" />
        </header>
        {children}
      </div>
    </div>
  );
}
