'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ShieldX, ArrowLeft, AlertTriangle } from 'lucide-react';
import { Suspense } from 'react';
import BrandMark from '@/components/brand-mark';

function ErrorContent() {
  const searchParams = useSearchParams();
  const error = searchParams.get('error');

  const messages = {
    unauthorized: {
      title: 'Access Not Authorized',
      message: 'This community is private. Your email address has not yet been authorized to access VillageConnect. Please contact the school administrator.',
      icon: ShieldX,
    },
    suspended: {
      title: 'Account Suspended',
      message: 'Your VillageConnect account has been suspended. If you believe this is an error, please contact the school administrator.',
      icon: AlertTriangle,
    },
    deactivated: {
      title: 'Account Deactivated',
      message: 'Your VillageConnect account has been deactivated. Please contact the school administrator to reactivate your account.',
      icon: AlertTriangle,
    },
    revoked: {
      title: 'Access Revoked',
      message: 'Your access to VillageConnect has been revoked by the administrator. Please contact the school administration if you need assistance.',
      icon: ShieldX,
    },
    account_inactive: {
      title: 'Account Inactive',
      message: 'Your account is no longer active. Please contact the school administrator for assistance.',
      icon: AlertTriangle,
    },
  };

  const errorInfo = messages[error] || {
    title: 'Authentication Error',
    message: 'An error occurred during sign-in. Please try again or contact the school administrator if the problem persists.',
    icon: AlertTriangle,
  };

  const Icon = errorInfo.icon;

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-vc-soft-white">
      <div className="max-w-md w-full text-center">
        <div className="bg-white rounded-3xl p-10 shadow-sm border border-gray-100">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-red-50 text-red-500 mb-6">
            <Icon size={36} />
          </div>

          <h1 className="text-2xl font-bold text-gray-900">{errorInfo.title}</h1>
          <p className="mt-4 text-gray-600 leading-relaxed">{errorInfo.message}</p>

          <div className="mt-8 space-y-3">
            <Link href="/auth/signin"
              className="flex items-center justify-center gap-2 w-full bg-vc-green text-white py-3 rounded-xl font-semibold hover:bg-vc-green-dark transition-all">
              Try Again
            </Link>
            <Link href="/"
              className="flex items-center justify-center gap-2 w-full text-gray-600 py-3 rounded-xl font-medium hover:bg-gray-50 transition-all">
              <ArrowLeft size={16} />
              Back to Home
            </Link>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-center gap-2">
          <BrandMark size={24} className="text-[#498160]" />
          <span className="text-sm text-gray-400">VillageConnect</span>
        </div>
      </div>
    </div>
  );
}

export default function AuthErrorPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 border-2 border-gray-300 border-t-vc-green rounded-full animate-spin" /></div>}>
      <ErrorContent />
    </Suspense>
  );
}
