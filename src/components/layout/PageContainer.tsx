import { cn } from '@/lib/cn';
import type { ReactNode } from 'react';

interface PageContainerProps {
  children: ReactNode;
  className?: string;
}

export function PageContainer({ children, className }: PageContainerProps) {
  return <div className={cn('space-y-8', className)}>{children}</div>;
}
