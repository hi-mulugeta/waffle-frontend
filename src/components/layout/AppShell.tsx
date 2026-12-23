import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { BottomNav } from './BottomNav';
import { Footer } from './Footer';
import { TopBar } from './TopBar';

interface AppShellProps {
  title?: string;
  backTo?: string | number;
  rightAction?: ReactNode;
  showBrandMark?: boolean;
  hideBottomNav?: boolean;
  showFooter?: boolean;
  fullBleed?: boolean;
  darkBackdrop?: boolean;
  children: ReactNode;
  className?: string;
}

export function AppShell({
  title,
  backTo,
  rightAction,
  showBrandMark = false,
  hideBottomNav = false,
  showFooter = false,
  fullBleed = false,
  darkBackdrop = false,
  children,
  className,
}: AppShellProps) {
  return (
    <div
      className={cn(
        'min-h-screen flex flex-col',
        darkBackdrop ? 'espresso-mesh text-white' : 'bg-background text-textPrimary'
      )}
    >
      <TopBar
        title={title}
        backTo={backTo}
        rightAction={rightAction}
        showBrandMark={showBrandMark}
      />
      <motion.main
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className={cn(
          'w-full flex-1',
          !fullBleed && 'mx-auto max-w-site px-4 pt-6 sm:px-6 lg:px-8',
          hideBottomNav ? 'pb-12' : 'pb-24 md:pb-12',
          className
        )}
      >
        {children}
      </motion.main>
      {showFooter && <Footer />}
      {!hideBottomNav && <BottomNav />}
    </div>
  );
}
