'use client';

import React, { useEffect, useRef, useState } from 'react';

export default function ExamTimer({
  expiresAt,
  onExpire,
  onLowTime,
}: {
  expiresAt: string;
  onExpire: () => void;
  onLowTime: () => void;
}) {
  const computeRemaining = () =>
    Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000));

  const [remaining, setRemaining] = useState(computeRemaining);
  const lowTimeFired = useRef(false);
  const expireFired = useRef(false);

  useEffect(() => {
    const id = setInterval(() => {
      const secs = computeRemaining();
      setRemaining(secs);
      if (secs <= 300 && !lowTimeFired.current) {
        lowTimeFired.current = true;
        onLowTime();
      }
      if (secs <= 0 && !expireFired.current) {
        expireFired.current = true;
        clearInterval(id);
        onExpire();
      }
    }, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expiresAt]);

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  const display = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  const isLow = remaining < 300;

  return (
    <span
      className={`font-mono font-semibold text-sm tabular-nums ${isLow ? 'text-[#B42318]' : 'text-[#202923]'}`}
      aria-live="polite"
      aria-label={`Time remaining: ${display}`}
    >
      {display}
    </span>
  );
}
