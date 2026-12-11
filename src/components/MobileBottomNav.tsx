import React from 'react';
import { BarChart3, BookOpen, ClipboardCheck, ListTree, ShieldCheck } from 'lucide-react';
import { ActiveTab } from './Header';

interface MobileBottomNavProps {
  activeTab: ActiveTab;
  onNavigate: (tab: ActiveTab) => void;
  pendingReportCount: number;
  isAdmin?: boolean;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onNavigate,
  pendingReportCount,
  isAdmin,
}) => {
  const tabs: Array<{
    id: ActiveTab;
    label: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { id: 'syllabus', label: 'সূচিপত্র', icon: ListTree },
    { id: 'study', label: 'অনুশীলন', icon: BookOpen },
    { id: 'mock', label: 'মক টেস্ট', icon: ClipboardCheck },
    { id: 'dashboard', label: 'ড্যাশবোর্ড', icon: BarChart3 },
    { id: 'admin', label: 'অ্যাডমিন', icon: ShieldCheck },
  ];

  return (
    <nav
      aria-label="মোবাইল নেভিগেশন"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 dark:bg-[#121A17]/95 backdrop-blur-md border-t border-neutral-200 dark:border-neutral-800 grid grid-cols-5 items-center"
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onNavigate(tab.id)}
            className={`relative h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              isActive
                ? 'text-emerald-800 dark:text-emerald-300 font-semibold'
                : 'text-neutral-500 dark:text-neutral-400'
            }`}
          >
            <Icon className="w-5 h-5" />
            <span className="text-[11px] leading-tight whitespace-nowrap">
              {tab.label}
              {tab.id === 'admin' && isAdmin && pendingReportCount > 0 ? ` (${pendingReportCount})` : ''}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
