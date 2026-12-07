'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2 } from 'lucide-react';
import { cn } from '@/lib/utils';

function formatSeconds(total: number): string {
  const mins = Math.floor(total / 60);
  const secs = Math.floor(total % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function AudioPlayer({
  title,
  subtitle,
  durationSeconds = 120,
  srcUrl,
  className,
}: {
  title: string;
  subtitle?: string;
  durationSeconds?: number;
  srcUrl?: string;
  className?: string;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [resolvedDuration, setResolvedDuration] = useState(durationSeconds);
  const [speed, setSpeed] = useState<1 | 1.25 | 1.5>(1);

  useEffect(() => {
    if (srcUrl) return;
    if (!playing) return;
    const interval = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + speed;
        if (next >= resolvedDuration) {
          setPlaying(false);
          return resolvedDuration;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [playing, speed, resolvedDuration, srcUrl]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  const togglePlay = () => {
    if (srcUrl && audioRef.current) {
      if (playing) {
        audioRef.current.pause();
        setPlaying(false);
      } else {
        audioRef.current.play().catch(() => {});
        setPlaying(true);
      }
      return;
    }

    if (currentTime >= resolvedDuration) setCurrentTime(0);
    setPlaying((p) => !p);
  };

  const handleSeek = (nextSec: number) => {
    setCurrentTime(nextSec);
    if (srcUrl && audioRef.current) {
      audioRef.current.currentTime = nextSec;
    }
  };

  const handleRestart = () => {
    setPlaying(false);
    setCurrentTime(0);
    if (srcUrl && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  };

  return (
    <div
      className={cn(
        'bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-4 space-y-3',
        className
      )}
    >
      {srcUrl && (
        <audio
          ref={audioRef}
          src={srcUrl}
          onLoadedMetadata={(e) => {
            const dur = Math.round(e.currentTarget.duration);
            if (dur > 0 && Number.isFinite(dur)) setResolvedDuration(dur);
          }}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onEnded={() => setPlaying(false)}
          className="hidden"
        />
      )}

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-[#737B75]">
            <Volume2 className="w-3.5 h-3.5 text-[#173D35] shrink-0" aria-hidden="true" />
            <span>{srcUrl ? 'Local Audio Playback' : 'Audio Playback (Simulated Preview)'}</span>
          </div>
          <p className="text-sm font-medium text-[#202923] truncate mt-0.5">{title}</p>
          {subtitle && <p className="text-xs text-[#737B75] truncate">{subtitle}</p>}
        </div>
        <button
          type="button"
          onClick={() => setSpeed((s) => (s === 1 ? 1.25 : s === 1.25 ? 1.5 : 1))}
          className="px-2 py-1 rounded border border-[#D4D8CE] bg-[#FFFFFF] text-xs font-mono-tabular text-[#202923] hover:bg-[#EFECE0] cursor-pointer shrink-0"
          aria-label="Toggle playback speed"
        >
          {speed}x
        </button>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? 'Pause audio' : 'Play audio'}
          className="w-9 h-9 rounded-lg bg-[#173D35] text-[#FFFFFF] flex items-center justify-center hover:bg-[#12312A] transition-colors cursor-pointer shrink-0"
        >
          {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
        </button>

        <div className="flex-1 space-y-1">
          <input
            type="range"
            min={0}
            max={resolvedDuration}
            value={currentTime}
            onChange={(e) => handleSeek(Number(e.target.value))}
            aria-label="Audio playback progress"
            className="w-full accent-[#173D35] cursor-pointer"
          />
          <div className="flex items-center justify-between text-[11px] text-[#737B75] font-mono-tabular">
            <span>{formatSeconds(currentTime)}</span>
            <span>{formatSeconds(resolvedDuration)}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRestart}
          aria-label="Restart audio"
          className="p-2 rounded-lg text-[#737B75] hover:text-[#202923] hover:bg-[#EFECE0] transition-colors cursor-pointer shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
