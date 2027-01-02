'use client';

import React, { useEffect, useState } from 'react';
import { ExternalLink, Radio } from 'lucide-react';
import type { ApiStudentRecitalRow } from '@/types/api';

// ─── Time parsing ─────────────────────────────────────────────────────────────
//
// timeUtc is stored as a free-text string set by the admin, e.g.:
//   "15:30"           → 24h UTC
//   "8:30 PM"         → 12h, assumed UTC/group local
//   "8:30 PM PKT"     → 12h with tz label (we strip the label, treat as UTC offset reference)
//
// Strategy: combine the session `date` (YYYY-MM-DD) with the parsed hour/minute
// to build a UTC Date. The session is "live" from T-2h to T+90min.
// If we can't parse the time we fall back to showing the banner all day on the session date.

function parseSessionStart(date: string, timeUtc: string): Date | null {
  // Strip timezone labels — keep only digits, colon, AM/PM
  const cleaned = timeUtc.replace(/[A-Za-z]+(?<!\d)(?!M\b)/g, '').trim();

  // Try 24h: "15:30" or "15:30:00"
  const match24 = cleaned.match(/^(\d{1,2}):(\d{2})/);
  if (match24) {
    const h = parseInt(match24[1], 10);
    const m = parseInt(match24[2], 10);
    if (h >= 0 && h < 24 && m >= 0 && m < 60) {
      return new Date(`${date}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00Z`);
    }
  }

  // Try 12h: "8:30 PM" or "8:30PM"
  const match12 = timeUtc.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (match12) {
    let h = parseInt(match12[1], 10);
    const m = parseInt(match12[2], 10);
    const ampm = match12[3].toUpperCase();
    if (ampm === 'PM' && h !== 12) h += 12;
    if (ampm === 'AM' && h === 12) h = 0;
    if (h >= 0 && h < 24 && m >= 0 && m < 60) {
      return new Date(`${date}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00Z`);
    }
  }

  return null;
}

// Session is considered "active window" from 2 hours before start to 90 min after start
const PRE_SESSION_MS = 2 * 60 * 60 * 1000;    // 2 hours
const SESSION_DURATION_MS = 90 * 60 * 1000;    // assumed 90 min session length

type BannerState =
  | { phase: 'upcoming'; msUntilStart: number }
  | { phase: 'live'; msUntilEnd: number }
  | { phase: 'none' };

function computeBannerState(sessions: ApiStudentRecitalRow[], now: Date): BannerState {
  const todayIso = now.toISOString().slice(0, 10);

  // Only look at today's and tomorrow's sessions (handle near-midnight pre-session window)
  const tomorrowIso = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const candidates = sessions.filter(
    (s) => s.participationStatus === null && (s.date === todayIso || s.date === tomorrowIso),
  );

  for (const session of candidates) {
    const start = parseSessionStart(session.date, session.timeUtc);
    if (!start) {
      // Can't parse time — if it's today, show a soft "today" banner
      if (session.date === todayIso) {
        return { phase: 'upcoming', msUntilStart: 0 };
      }
      continue;
    }

    const msUntilStart = start.getTime() - now.getTime();
    const msAfterStart = now.getTime() - start.getTime();

    if (msUntilStart > 0 && msUntilStart <= PRE_SESSION_MS) {
      // Within pre-session window
      return { phase: 'upcoming', msUntilStart };
    }

    if (msAfterStart >= 0 && msAfterStart <= SESSION_DURATION_MS) {
      // Session is currently live
      return { phase: 'live', msUntilEnd: SESSION_DURATION_MS - msAfterStart };
    }
  }

  return { phase: 'none' };
}

function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;

  if (h > 0) {
    return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
  }
  if (m > 0) {
    return `${m}m ${String(s).padStart(2, '0')}s`;
  }
  return `${s}s`;
}

// ─── Component ────────────────────────────────────────────────────────────────

interface LiveSessionBannerProps {
  sessions: ApiStudentRecitalRow[];
  /** Optional — for mock mode, pass mock sessions shaped to match */
  mockSessions?: {
    date: string;
    timeLabel: string;
    timeUtc: string;
    zoomLink: string;
    revisionMaterial: string;
    participationStatus: 'participated' | 'absent' | null;
  }[];
}

export function LiveSessionBanner({ sessions, mockSessions }: LiveSessionBannerProps) {
  const [bannerState, setBannerState] = useState<BannerState>({ phase: 'none' });
  const [activeSession, setActiveSession] = useState<ApiStudentRecitalRow | null>(null);

  const effectiveSessions: ApiStudentRecitalRow[] = mockSessions
    ? (mockSessions as ApiStudentRecitalRow[])
    : sessions;

  useEffect(() => {
    function tick() {
      const now = new Date();
      const state = computeBannerState(effectiveSessions, now);
      setBannerState(state);

      if (state.phase !== 'none') {
        const todayIso = now.toISOString().slice(0, 10);
        const tomorrowIso = new Date(now.getTime() + 24 * 60 * 60 * 1000)
          .toISOString()
          .slice(0, 10);
        const found =
          effectiveSessions.find(
            (s) =>
              s.participationStatus === null &&
              (s.date === todayIso || s.date === tomorrowIso),
          ) ?? null;
        setActiveSession(found);
      } else {
        setActiveSession(null);
      }
    }

    tick(); // run immediately
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [effectiveSessions]);

  if (bannerState.phase === 'none' || !activeSession) return null;

  const isLive = bannerState.phase === 'live';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-xl border px-4 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
        isLive
          ? 'bg-[#EFF7F3] border-[#1E6B4B]'
          : 'bg-[#FDF8F0] border-[#ECD5B4]'
      }`}
    >
      <div className="flex items-start gap-3">
        {/* Pulsing dot */}
        <span className="relative mt-0.5 shrink-0 flex h-3 w-3">
          <span
            className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
              isLive ? 'bg-[#1E6B4B]' : 'bg-[#B4690E]'
            }`}
          />
          <span
            className={`relative inline-flex rounded-full h-3 w-3 ${
              isLive ? 'bg-[#1E6B4B]' : 'bg-[#B4690E]'
            }`}
          />
        </span>

        <div className="space-y-0.5">
          <p
            className={`text-sm font-semibold ${
              isLive ? 'text-[#1E6B4B]' : 'text-[#B4690E]'
            }`}
          >
            {isLive ? (
              <>
                <Radio className="inline w-3.5 h-3.5 mr-1 -mt-0.5" aria-hidden="true" />
                Live Session in Progress
              </>
            ) : (
              'Upcoming Live Recital Session'
            )}
          </p>

          <p className="text-xs text-[#525D56]">
            {activeSession.revisionMaterial} · {activeSession.timeLabel}
          </p>

          <p
            className={`text-xs font-mono-tabular font-semibold ${
              isLive ? 'text-[#173D35]' : 'text-[#B4690E]'
            }`}
          >
            {isLive ? (
              <>Session ends in {formatCountdown(bannerState.msUntilEnd)}</>
            ) : bannerState.msUntilStart === 0 ? (
              <>Session is today — check the time above</>
            ) : (
              <>Starts in {formatCountdown(bannerState.msUntilStart)}</>
            )}
          </p>
        </div>
      </div>

      {activeSession.zoomLink && (
        <a
          href={activeSession.zoomLink}
          target="_blank"
          rel="noreferrer"
          className={`inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-medium text-white shrink-0 ${
            isLive
              ? 'bg-[#1E6B4B] hover:bg-[#174F38]'
              : 'bg-[#173D35] hover:bg-[#12312A]'
          }`}
        >
          <span>{isLive ? 'Join Now' : 'Join Zoom'}</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}
