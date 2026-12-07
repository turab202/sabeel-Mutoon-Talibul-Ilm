import React from 'react';
import { Inbox } from 'lucide-react';
import { cn } from '@/lib/utils';

export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl px-6 py-12 text-center flex flex-col items-center justify-center',
        className
      )}
    >
      <div className="w-11 h-11 rounded-lg bg-[#F7F5ED] border border-[#E7E9E3] flex items-center justify-center text-[#173D35] mb-4">
        {icon ?? <Inbox className="w-5 h-5" aria-hidden="true" />}
      </div>
      <h3 className="text-base font-semibold text-[#202923]">{title}</h3>
      <p className="text-sm text-[#737B75] max-w-md mt-1.5 leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
