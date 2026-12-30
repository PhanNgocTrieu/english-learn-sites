"use client";

import { useEffect, useRef, useState } from "react";

const pad = (value: number) => String(value).padStart(2, "0");

export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${hours > 0 ? `${hours}:${pad(minutes)}` : minutes}:${pad(seconds % 60)}`;
}

const WARNINGS = [300, 60];

/** `endsAt` theo đồng hồ của trình duyệt, đã được hiệu chỉnh từ thời gian còn lại do máy chủ gửi. */
export function Countdown({ endsAt, onExpire }: { endsAt: number; onExpire: () => void }) {
  const [remaining, setRemaining] = useState<number | null>(null);
  const expired = useRef(false);
  const handler = useRef(onExpire);
  useEffect(() => {
    handler.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setRemaining(seconds);
      if (seconds === 0 && !expired.current) {
        expired.current = true;
        handler.current();
      }
    };
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [endsAt]);

  const warning = WARNINGS.findLast((seconds) => remaining !== null && remaining <= seconds);
  return (
    <>
      <span
        role="timer"
        aria-label="Thời gian còn lại"
        className={`text-xl font-semibold tabular-nums ${warning ? "text-wrong" : ""}`}
      >
        {remaining === null ? "--:--" : formatDuration(remaining)}
      </span>
      <span role="status" className="sr-only">
        {warning && remaining !== 0 ? `Còn chưa đến ${warning / 60} phút` : ""}
      </span>
    </>
  );
}
