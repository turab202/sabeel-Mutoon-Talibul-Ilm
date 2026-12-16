'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface FieldWrapperProps {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}

export function FieldWrapper({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
}: FieldWrapperProps) {
  return (
    <div className="space-y-2">
      <label
        htmlFor={htmlFor}
        className="block text-[13px] font-semibold text-[#202923]"
      >
        {label}
        {required && <span className="text-[#B42318] ml-1" aria-hidden="true">*</span>}
      </label>
      {children}
      {hint && !error && <p className="text-xs leading-5 text-[#737B75]">{hint}</p>}
      {error && <p className="text-xs text-[#B42318] font-medium">{error}</p>}
    </div>
  );
}

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      'w-full min-w-0 h-11 px-3.5 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-sm text-[#202923] placeholder:text-[#737B75]/70 focus-visible:outline-none focus-visible:border-[#173D35] focus-visible:ring-2 focus-visible:ring-[#C6A66B]/35 disabled:bg-[#EFECE0]/50 disabled:cursor-not-allowed transition-colors',
      className
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'w-full min-w-0 px-3.5 py-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-sm leading-6 text-[#202923] placeholder:text-[#737B75]/70 focus-visible:outline-none focus-visible:border-[#173D35] focus-visible:ring-2 focus-visible:ring-[#C6A66B]/35 disabled:bg-[#EFECE0]/50 transition-colors',
      className
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'w-full min-w-0 h-11 px-3.5 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-sm text-[#202923] focus-visible:outline-none focus-visible:border-[#173D35] focus-visible:ring-2 focus-visible:ring-[#C6A66B]/35 disabled:bg-[#EFECE0]/50 transition-colors',
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = 'Select';
