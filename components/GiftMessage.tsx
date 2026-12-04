"use client";
import { useEffect, useState } from "react";


/** A large gift box that cycles through warm messages. Every message sits in the same grid cell, so the box is always as tall as the longest one and never jumps. */
export default function GiftMessage({ messages: MESSAGES }: { messages: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % MESSAGES.length), 7000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="gift-box" role="note" aria-label="A message from the organizers">
      <svg className="gb-bow" viewBox="0 0 220 90" aria-hidden="true">
        <path d="M110 70 C70 70 24 62 22 34 C20 8 62 6 86 30 C98 42 106 58 110 70Z" fill="#f4cf6a" stroke="#c99a22" strokeWidth="3" />
        <path d="M110 70 C150 70 196 62 198 34 C200 8 158 6 134 30 C122 42 114 58 110 70Z" fill="#f4cf6a" stroke="#c99a22" strokeWidth="3" />
        <path d="M110 72 L84 88 L96 66Z M110 72 L136 88 L124 66Z" fill="#e6b440" stroke="#c99a22" strokeWidth="2.5" strokeLinejoin="round" />
        <rect x="96" y="52" width="28" height="26" rx="9" fill="#e6b440" stroke="#c99a22" strokeWidth="3" />
      </svg>
      <div className="gb-lid" aria-hidden="true" />
      <div className="gb-body">
        <div className="gb-msgs" aria-live="off">
          {MESSAGES.map((m, n) => (
            <p key={n} className={`gb-msg${n === i ? " on" : ""}`} aria-hidden={n !== i}>{m}</p>
          ))}
        </div>
        <div className="gb-dots" aria-hidden="true">
          {MESSAGES.map((_, n) => <i key={n} className={n === i ? "on" : ""} />)}
        </div>
      </div>
    </div>
  );
}
