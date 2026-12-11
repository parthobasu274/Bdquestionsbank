import React from 'react';
import { LogIn, ShieldCheck, UserCheck } from 'lucide-react';
import { toBengaliNumber } from '../utils/bengaliDigits';

export type ActiveTab = 'syllabus' | 'study' | 'mock' | 'dashboard' | 'admin';

interface HeaderProps {
  activeTab: ActiveTab;
  onNavigate: (tab: ActiveTab) => void;
  onStartQuickMock: () => void;
  pendingReportCount: number;
  userDisplayName?: string | null;
  isAdmin?: boolean;
  onOpenAuth: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onNavigate,
  onStartQuickMock,
  pendingReportCount,
  userDisplayName,
  isAdmin,
  onOpenAuth,
}) => {
  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'syllabus', label: 'সূচিপত্র' },
    { id: 'study', label: 'প্রশ্ন অনুশীলন' },
    { id: 'mock', label: 'মক টেস্ট' },
    { id: 'dashboard', label: 'ড্যাশবোর্ড' },
    {
      id: 'admin',
      label:
        isAdmin && pendingReportCount > 0
          ? `অ্যাডমিন (${toBengaliNumber(pendingReportCount)})`
          : 'অ্যাডমিন ও সংশোধন',
    },
  ];

  return (
    <header className="border-b border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-[#121A17]/95 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4 sm:gap-6">
        <button
          type="button"
          onClick={() => onNavigate('syllabus')}
          className="font-display text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-700"
        >
          প্রস্তুতি কোষ
        </button>

        <nav
          aria-label="প্রধান নেভিগেশন"
          className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-medium text-neutral-600 dark:text-neutral-300"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-700 ${
                  isActive
                    ? 'border-emerald-800 text-emerald-900 dark:border-emerald-400 dark:text-emerald-300 font-semibold'
                    : 'border-transparent hover:text-neutral-900 dark:hover:text-white hover:border-neutral-300 dark:hover:border-neutral-700'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-3 py-2 min-h-[40px] text-xs sm:text-sm font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#16201C] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {userDisplayName ? (
              <>
                {isAdmin ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                ) : (
                  <UserCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                )}
                <span className="max-w-[96px] truncate">{userDisplayName}</span>
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                <span>সাইন ইন</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onStartQuickMock}
            className="px-3.5 sm:px-4 py-2 min-h-[40px] text-xs sm:text-sm font-semibold text-white bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            দ্রুত মক টেস্ট
          </button>
        </div>
      </div>
    </header>
  );
};
