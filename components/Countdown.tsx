"use client";
import { useEffect, useState } from "react";

// Gifts are due the end of Dec 10, 2026, Eastern time (UTC-5). The sleigh starts from the day the drive opened.
const DUE_DEFAULT = Date.parse("2026-12-11T04:59:59Z");
const OPENED_DEFAULT = Date.parse("2026-11-24T05:00:00Z");

/** A playful line for each stretch of the countdown. */
function caption(days: number): string {
  if (days >= 8) return "Plenty of time to shop!";
  if (days >= 5) return "The elves are making their lists.";
  if (days >= 3) return "Santa’s sleigh is warming up!";
  if (days === 2) return "Two sleeps! Wrapping? Nope, unwrapped!";
  if (days === 1) return "Tomorrow! Bring them unwrapped!";
  return "Last call, gift elves!";
}

/** Header countdown to the gift deadline, in whole days. Renders after load so it always uses the visitor's real clock. */
export default function Countdown({ due, label, opened }: { due?: string; label?: string; opened?: string } = {}) {
  const DUE = due ? Date.parse(due) : DUE_DEFAULT;
  const OPENED = opened ? Date.parse(opened) : OPENED_DEFAULT;
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  const left = now === null ? null : DUE - now;
  const closed = left !== null && left <= 0;
  const days = left === null || closed ? 0 : Math.floor(left / 86_400_000);
  const pct = closed ? 100 : now === null ? 0 : Math.max(3, Math.min(97, ((now - OPENED) / (DUE - OPENED)) * 100));

  return (
    <div className="countdown" role="timer" aria-label={closed ? "Gift drop-off is closed" : `${days} days left to return gifts`}>
      <span className="cd-label">{closed ? "Gift drop-off is closed" : `Gifts due ${label ?? "Dec 10"}`}</span>
      <span className="cd-time">
        {left === null ? (
          <>&nbsp;</>
        ) : closed ? (
          <>Thank you for giving!</>
        ) : days === 0 ? (
          <span className="cd-today">Last day!</span>
        ) : (
          <><b className="cd-num" key={days}>{days}</b> {days === 1 ? "day" : "days"} to go!</>
        )}
      </span>
      <span className="cd-track" aria-hidden="true">
        <i className="cd-fill" style={{ width: `${pct}%` }} />
        <span className="cd-sleigh" style={{ left: `${pct}%` }}>🛷</span>
        <span className="cd-gift">🎁</span>
      </span>
      {left !== null && !closed && <span className="cd-caption">{caption(days)}</span>}
    </div>
  );
}
