'use client';

import { useSession } from 'next-auth/react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import BrandMark from '@/components/brand-mark';
import ThemeToggle from '@/components/theme-toggle';
import {
  Home, Search, Compass, Film, MessageCircle, Bell,
  PlusSquare, Users, Calendar, User, Settings, Shield, LogOut, ChevronLeft, ChevronRight
} from 'lucide-react';
import { signOut } from 'next-auth/react';
import { Suspense, useState } from 'react';

const navItems = [
  { href: '/feed', icon: Home, label: 'Home' },
  { href: '/search', icon: Search, label: 'Search' },
  { href: '/explore', icon: Compass, label: 'Explore' },
  { href: '/reels', icon: Film, label: 'Reels' },
  { href: '/messages', icon: MessageCircle, label: 'Messages' },
  { href: '/notifications', icon: Bell, label: 'Notifications' },
  { href: '/create', icon: PlusSquare, label: 'Create' },
  { href: '/departments', icon: Users, label: 'Departments' },
  { href: '/events', icon: Calendar, label: 'Events' },
];

const mobileNavItems = [
  { href: '/feed', icon: Home, label: 'Home' },
  { href: '/explore', icon: Compass, label: 'Explore' },
  { href: '/create', icon: PlusSquare, label: 'Create' },
  { href: '/messages', icon: MessageCircle, label: 'Messages' },
  { href: '/notifications', icon: Bell, label: 'Notifications' },
];

export default function ProtectedLayout({ children }) {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-vc-soft-white dark:bg-[#0b110e]">
        <div className="text-center">
          <div className="w-10 h-10 border-3 border-gray-200 border-t-vc-green rounded-full animate-spin mx-auto dark:border-[#27332c]" />
          <p className="mt-4 text-gray-500 text-sm dark:text-[#93a49a]">Loading VillageConnect...</p>
        </div>
      </div>
    }>
      <ProtectedLayoutContent>{children}</ProtectedLayoutContent>
    </Suspense>
  );
}

function ProtectedLayoutContent({ children }) {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(true);

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-vc-soft-white dark:bg-[#0b110e]">
        <div className="text-center">
          <div className="w-10 h-10 border-3 border-gray-200 border-t-vc-green rounded-full animate-spin mx-auto dark:border-[#27332c]" />
          <p className="mt-4 text-gray-500 text-sm dark:text-[#93a49a]">Loading VillageConnect...</p>
        </div>
      </div>
    );
  }

  const isAdmin = session?.user?.roles?.includes('SUPER_ADMIN') || session?.user?.roles?.includes('PLATFORM_ADMIN');
  const accountRole = session?.user?.roles?.includes('SUPER_ADMIN')
    ? 'Super admin'
    : session?.user?.roles?.includes('PLATFORM_ADMIN')
      ? 'Platform admin'
      : 'Your account';

  if (pathname.startsWith('/admin')) return children;

  return (
    <div className="min-h-screen bg-vc-soft-white dark:bg-[#0b110e]">
      {/* Desktop Sidebar */}
      <aside className={`fixed bottom-0 left-0 top-0 z-40 hidden flex-col border-r border-gray-100 bg-white py-5 shadow-[8px_0_32px_rgba(27,57,38,0.025)] transition-[width,padding] duration-200 lg:flex dark:border-[#27332c] dark:bg-[#151d19] dark:shadow-none ${sidebarExpanded ? 'w-[256px] px-4' : 'w-[76px] px-3'}`}>
        {/* Logo */}
        <div className={`w-full border-b border-gray-50 pb-5 dark:border-[#1f2a23] ${sidebarExpanded ? '' : 'flex flex-col items-center gap-3'}`}>
          <Link href="/feed" title="VillageConnect home" className={`flex items-center rounded-xl py-1.5 ${sidebarExpanded ? 'gap-3 px-2' : 'justify-center px-0'}`}>
            <BrandMark size={40} className="text-[#498160] dark:text-[#6fae8b]" />
            {sidebarExpanded && <span className="text-base font-semibold tracking-tight text-[#20372a] dark:text-[#eaf1ec]">VillageConnect</span>}
          </Link>
          <div className={`flex items-center gap-1.5 ${sidebarExpanded ? 'justify-between' : 'flex-col'}`}>
            <button type="button" onClick={() => setSidebarExpanded((expanded) => !expanded)}
              aria-label={sidebarExpanded ? 'Collapse navigation' : 'Expand navigation'}
              title={sidebarExpanded ? 'Collapse navigation' : 'Expand navigation'}
              className="grid h-9 w-9 place-items-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 dark:text-[#93a49a] dark:hover:bg-[#1f2a23] dark:hover:text-white">
              {sidebarExpanded ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
            </button>
            <ThemeToggle
              size={17}
              className="grid h-9 w-9 place-items-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 dark:text-[#93a49a] dark:hover:bg-[#1f2a23] dark:hover:text-white"
            />
          </div>
        </div>

        {/* Nav items */}
        <nav aria-label="Community navigation" className="flex w-full flex-1 flex-col gap-1.5 overflow-y-auto py-6">
          {navItems.map(item => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link key={item.href} href={item.href}
                title={item.label}
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-12 w-full items-center rounded-xl text-sm font-medium transition-all ${sidebarExpanded ? 'gap-3 px-3' : 'justify-center px-0'} ${
                  isActive
                    ? 'bg-vc-green/10 text-vc-green shadow-[inset_3px_0_0_#498160] dark:bg-[#498160]/20 dark:text-[#8fd0ab]'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-[#a9b8b0] dark:hover:bg-[#1f2a23] dark:hover:text-white'
                }`}>
                  <item.icon size={20} strokeWidth={isActive ? 2.3 : 1.8} aria-hidden="true" />
                  {sidebarExpanded && <span>{item.label}</span>}
              </Link>
            );
          })}

          {isAdmin && (
            <Link href="/admin"
              title="Admin"
              aria-label={accountRole === 'Super admin' ? 'Administration, Super admin' : 'Administration'}
              aria-current={pathname.startsWith('/admin') ? 'page' : undefined}
              className={`flex min-h-12 w-full items-center rounded-xl text-sm font-medium transition-all ${sidebarExpanded ? 'gap-3 px-3' : 'justify-center px-0'} ${
                pathname.startsWith('/admin')
                  ? 'bg-vc-orange/10 text-vc-orange shadow-[inset_3px_0_0_#f49c46] dark:bg-[#f49c46]/15'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-[#a9b8b0] dark:hover:bg-[#1f2a23] dark:hover:text-white'
              }`}>
              <Shield size={20} strokeWidth={1.8} aria-hidden="true" />
              {sidebarExpanded && <span>Administration</span>}
            </Link>
          )}
        </nav>

        {/* User profile */}
        <div className="w-full border-t border-gray-100 pt-4 dark:border-[#27332c]">
          <div className="relative">
            <button onClick={() => setShowMoreMenu(!showMoreMenu)}
              title="Account menu"
              aria-expanded={showMoreMenu}
              className={`flex w-full items-center rounded-xl p-2 text-left transition-all hover:bg-gray-50 dark:hover:bg-[#1f2a23] ${sidebarExpanded ? 'gap-3' : 'justify-center'}`}>
              {session?.user?.image ? (
                <Image src={session.user.image} alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-full object-cover" />
              ) : (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-vc-green/10 font-semibold text-vc-green dark:bg-[#498160]/20 dark:text-[#8fd0ab]">
                  {session?.user?.name?.[0] || '?'}
                </div>
              )}
              {sidebarExpanded && <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-gray-800 dark:text-[#eaf1ec]">{session?.user?.name || 'Account'}</span>
                <span className={`mt-0.5 block text-xs ${isAdmin ? 'font-semibold text-[#bd873b]' : 'text-gray-500 dark:text-[#93a49a]'}`}>{accountRole}</span>
              </span>}
            </button>

            {showMoreMenu && (
              <div className="absolute bottom-0 left-full z-50 ml-3 w-56 rounded-2xl border border-gray-100 bg-white py-2 shadow-xl animate-fade-in dark:border-[#27332c] dark:bg-[#151d19]">
                <Link href={`/profile/${session?.user?.id}`} onClick={() => setShowMoreMenu(false)}
                  className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 dark:text-[#cdd8d1] dark:hover:bg-[#1f2a23]">
                  <User size={18} /> Profile
                </Link>
                <Link href="/settings" onClick={() => setShowMoreMenu(false)}
                  className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 dark:text-[#cdd8d1] dark:hover:bg-[#1f2a23]">
                  <Settings size={18} /> Settings
                </Link>
                <hr className="my-2 border-gray-100 dark:border-[#27332c]" />
                <button onClick={() => signOut({ callbackUrl: '/' })}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10">
                  <LogOut size={18} /> Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 z-40 safe-area-inset-bottom dark:border-[#27332c] dark:bg-[#151d19]">
        <div className="flex items-center justify-around py-2">
          {mobileNavItems.map(item => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link key={item.href} href={item.href}
                className={`flex flex-col items-center gap-1 p-2 rounded-lg min-w-[48px] ${
                  isActive ? 'text-vc-green dark:text-[#8fd0ab]' : 'text-gray-500 dark:text-[#93a49a]'
                }`}>
                <item.icon size={22} strokeWidth={isActive ? 2.5 : 1.5} />
                <span className="text-[10px] font-medium">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Mobile Top Bar */}
      <header className="lg:hidden fixed top-0 left-0 right-0 bg-white/95 backdrop-blur-md border-b border-gray-100 z-30 dark:border-[#27332c] dark:bg-[#151d19]/95">
        <div className="flex items-center justify-between px-4 h-14">
          <Link href="/feed" className="flex items-center gap-2">
            <BrandMark size={30} className="text-[#498160] dark:text-[#6fae8b]" />
            <span className="font-bold text-lg dark:text-[#eaf1ec]">VillageConnect</span>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle
              size={19}
              className="grid h-9 w-9 place-items-center rounded-lg text-gray-600 transition hover:bg-gray-100 dark:text-[#93a49a] dark:hover:bg-[#1f2a23]"
            />
            <Link href={`/profile/${session?.user?.id}`} className="p-2">
              {session?.user?.image ? (
                <Image src={session.user.image} alt="" width={28} height={28} className="rounded-full" />
              ) : (
                <User size={22} className="text-gray-600 dark:text-[#93a49a]" />
              )}
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className={`min-h-screen pt-14 pb-20 transition-[margin] duration-200 lg:pt-0 lg:pb-0 ${sidebarExpanded ? 'lg:ml-[256px]' : 'lg:ml-[76px]'}`}>
        {children}
      </main>
    </div>
  );
}
