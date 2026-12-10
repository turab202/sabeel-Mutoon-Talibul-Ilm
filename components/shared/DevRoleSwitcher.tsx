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
    <div className="bg-[#173D35] border-b border-[#0f2922] px-4 py-2 text-xs text-[#FFFFFF]">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <MonitorPlay className="w-3.5 h-3.5 text-[#8DC8A8] shrink-0" aria-hidden="true" />
          <span className="font-semibold text-[#FFFFFF] tracking-wide uppercase text-[10px]">Demo Mode</span>
          <span className="hidden sm:inline text-[#8DC8A8]">
            · Viewing mock demonstration accounts — no real data or authentication
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-[#0f2922] p-0.5 rounded-md border border-[#2a5245]">
            {(['student', 'teacher', 'admin'] as UserRole[]).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => handleRoleSwitch(role)}
                className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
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
            <label className="flex items-center gap-1.5 text-xs text-[#8DC8A8]">
              <span className="hidden md:inline">Demo Student:</span>
              <select
                value={activeStudentId}
                onChange={(e) => setActiveStudentId(e.target.value)}
                aria-label="Preview student batch"
                className="h-7 px-2 rounded bg-[#0f2922] border border-[#2a5245] text-xs text-[#FFFFFF] focus-visible:outline-none focus-visible:border-[#8DC8A8]"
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
