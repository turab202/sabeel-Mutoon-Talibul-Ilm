'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { LoadingIndicator } from '@/components/ui/LoadingStates';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  type = 'button',
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const variants = {
    primary:
      'bg-[#173D35] text-[#FFFFFF] hover:bg-[#12312A] border border-[#173D35]',
    secondary:
      'bg-[#EFECE0] text-[#202923] hover:bg-[#E5E0CE] border border-[#E7E9E3]',
    outline:
      'bg-[#FFFFFF] text-[#173D35] hover:bg-[#F7F5ED] border border-[#D4D8CE]',
    ghost:
      'bg-transparent text-[#202923] hover:bg-[#EFECE0] border border-transparent',
    danger:
      'bg-[#B42318] text-[#FFFFFF] hover:bg-[#911C13] border border-[#B42318]',
  };

  const sizes = {
    sm: 'h-10 px-3.5 text-xs font-medium',
    md: 'h-11 px-5 text-sm font-medium',
    lg: 'h-12 px-6 text-sm font-medium',
  };

  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#C6A66B] disabled:opacity-50 disabled:pointer-events-none cursor-pointer',
        variants[variant],
        sizes[size],
        className
      )}
      disabled={loading || disabled}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <LoadingIndicator className="h-3.5 w-3.5" />}
      {children}
    </button>
  );
}
