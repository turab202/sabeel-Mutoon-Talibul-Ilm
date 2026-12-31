'use client';

import React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface StepIndicatorProps {
  steps: string[];
  currentStep: number; // 0-indexed
}

export function StepIndicator({ steps, currentStep }: StepIndicatorProps) {
  return (
    <nav aria-label="Form progress" className="w-full">
      <ol className="flex items-start justify-between">
        {steps.map((label, index) => {
          const isCompleted = index < currentStep;
          const isCurrent = index === currentStep;
          const isFuture = index > currentStep;

          return (
            <li
              key={label}
              className={cn(
                'flex flex-col items-center',
                index < steps.length - 1 ? 'flex-1' : 'flex-none',
              )}
            >
              {/* Circle + connecting line */}
              <div className="relative flex w-full items-center">
                {/* Left connector line */}
                {index > 0 && (
                  <div
                    className={cn(
                      'flex-1 h-[2px]',
                      isCompleted || isCurrent ? 'bg-[#173D35]' : 'bg-[#E7E9E3]',
                    )}
                  />
                )}

                {/* Circle */}
                <div
                  aria-current={isCurrent ? 'step' : undefined}
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold transition-colors',
                    isCompleted && 'bg-[#173D35] text-white',
                    isCurrent && 'bg-[#173D35] text-white ring-2 ring-[#173D35] ring-offset-2',
                    isFuture && 'border-2 border-[#D4D8CE] bg-white text-[#737B75]',
                  )}
                >
                  {isCompleted ? (
                    <Check className="h-4 w-4" aria-hidden="true" strokeWidth={2.5} />
                  ) : (
                    <span>{index + 1}</span>
                  )}
                </div>

                {/* Right connector line */}
                {index < steps.length - 1 && (
                  <div
                    className={cn(
                      'flex-1 h-[2px]',
                      isCompleted ? 'bg-[#173D35]' : 'bg-[#E7E9E3]',
                    )}
                  />
                )}
              </div>

              {/* Label below */}
              <span
                className={cn(
                  'mt-2 text-center text-[11px] leading-tight hidden sm:block',
                  isCurrent && 'font-semibold text-[#173D35]',
                  isCompleted && 'font-medium text-[#173D35]/70',
                  isFuture && 'text-[#737B75]',
                )}
              >
                {label}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
