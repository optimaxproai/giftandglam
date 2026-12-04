"use client";
import { useEffect, useState } from "react";
import { DRIVE } from "@/lib/drive";

/** Small one-line countdown for the organizer overview. Same whole-day rule as the header countdown. Renders after load (visitor's real clock). */
export default function CountdownChip({ due, label }: { due?: string; label?: string } = {}) {
  const dueMs = due ? Date.parse(due) : DRIVE.returnBy.getTime();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);
  const left = now === null ? null : dueMs - now;
  const closed = left !== null && left <= 0;
  const days = left === null || closed ? 0 : Math.floor(left / 86_400_000);
  return (
    <span className="cd-chip" role="timer" aria-label={closed ? "Gift drop-off is closed" : `${days} days left to return gifts`}>
      <span aria-hidden="true">🎁</span>
      {left === null ? <>&nbsp;</> : closed ? <b>Drop-off closed</b> : days === 0 ? <b>Last day!</b> : <><b>{days}</b> {days === 1 ? "day" : "days"} to go</>}
      <span className="cd-chip-sub">· gifts due {label ?? DRIVE.returnByLabel}</span>
    </span>
  );
}
