'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { MonitorPlay } from 'lucide-react';
import { ROLE_META } from '@/config/navigation';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { UserRole } from '@/types/domain';

export function DevRoleSwitcher() {
  const router = useRouter();
  const { activeRole, setActiveRole, activeStudentId, setActiveStudentId, students } =
    useSabeel();

  const handleRoleSwitch = (role: UserRole) => {
    setActiveRole(role);
    router.push(ROLE_META[role].homeHref);
  };

  return (
    <div className="border-b border-[#0f2922] bg-[#173D35] px-3 py-1.5 text-xs text-[#FFFFFF] sm:px-4">
      <div className="mx-auto flex min-h-7 max-w-7xl flex-wrap items-center justify-between gap-2 md:flex-nowrap">
        <div className="flex items-center gap-2">
          <MonitorPlay className="w-3.5 h-3.5 text-[#8DC8A8] shrink-0" aria-hidden="true" />
          <span className="font-semibold text-[#FFFFFF] tracking-wide uppercase text-[10px]">Demo Mode</span>
          <span className="hidden text-[#8DC8A8] lg:inline">
            · Viewing mock demonstration accounts — no real data or authentication
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex shrink-0 items-center gap-0.5 rounded-md border border-[#2a5245] bg-[#0f2922] p-0.5">
            {(['student', 'teacher', 'admin'] as UserRole[]).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => handleRoleSwitch(role)}
                className={`shrink-0 rounded px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer sm:px-2.5 ${
                  activeRole === role
                    ? 'bg-[#8DC8A8] text-[#0f2922]'
                    : 'text-[#8DC8A8] hover:text-[#FFFFFF]'
                }`}
              >
                {ROLE_META[role].label}
              </button>
            ))}
          </div>

          {activeRole === 'student' && (
            <label className="flex min-w-0 items-center gap-1.5 text-xs text-[#8DC8A8]">
              <span className="hidden md:inline">Demo Student:</span>
              <select
                value={activeStudentId}
                onChange={(e) => setActiveStudentId(e.target.value)}
                aria-label="Preview student batch"
                className="h-7 max-w-48 rounded border border-[#2a5245] bg-[#0f2922] px-2 text-xs text-[#FFFFFF] focus-visible:outline-none focus-visible:border-[#8DC8A8]"
              >
                {students.slice(0, 2).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.batchId === 'batch-03' ? 'Batch 03 · Weekly Active' : 'Batch 04 · Weekly Active'})
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>
    </div>
  );
}
