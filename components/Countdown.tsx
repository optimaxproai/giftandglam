"use client";
import { useEffect, useState } from "react";

// Gifts are due the end of Dec 10, 2026, Eastern time (UTC-5). The bar fills from the day the drive opened.
const DUE = Date.parse("2026-12-11T04:59:59Z");
const OPENED = Date.parse("2026-11-24T05:00:00Z");

/** Header countdown to the gift drop-off deadline. Renders after load so it always uses the visitor's real clock. */
export default function Countdown() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const left = now === null ? null : DUE - now;
  const closed = left !== null && left <= 0;
  const pct = now === null ? 0 : Math.max(0, Math.min(100, ((now - OPENED) / (DUE - OPENED)) * 100));
  const days = left === null || closed ? 0 : Math.floor(left / 86_400_000);
  const hrs = left === null || closed ? 0 : Math.floor((left % 86_400_000) / 3_600_000);
  const mins = left === null || closed ? 0 : Math.floor((left % 3_600_000) / 60_000);

  return (
    <div className="countdown" role="timer" aria-label="Time left to return gifts">
      <span className="cd-label">{closed ? "Gift drop-off is closed" : days === 0 && left !== null ? "Last day to drop off gifts" : "Gifts due Dec 10"}</span>
      {left === null ? (
        <span className="cd-time">&nbsp;</span>
      ) : closed ? (
        <span className="cd-time">Thank you for giving!</span>
      ) : (
        <span className="cd-time">
          {days > 0 && <><b>{days}</b> {days === 1 ? "day" : "days"} </>}
          <b>{hrs}</b> hrs <b>{mins}</b> min left
        </span>
      )}
      <i className="cd-bar" aria-hidden="true"><u style={{ width: `${closed ? 100 : pct}%` }} /></i>
    </div>
  );
}
