"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

const WARNING_SECONDS = 10;
const ANNOUNCE_AT = new Set([10, 5]);

/**
 * Visual countdown only — the server measures the real time.
 * `deadline` is a Date.now()-based timestamp.
 */
export function Timer({
  deadline,
  limitSec,
  running,
}: {
  deadline: number;
  limitSec: number;
  running: boolean;
}) {
  const t = useTranslations("play");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(id);
  }, [running, deadline]);

  const remainingMs = Math.max(0, deadline - now);
  const seconds = Math.min(limitSec, Math.ceil(remainingMs / 1000));
  const fraction = Math.min(1, remainingMs / (limitSec * 1000));
  const warning = seconds <= WARNING_SECONDS;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-muted">{t("timerLabel")}</span>
        <span
          className={`font-mono text-lg font-bold tabular-nums ${warning ? "text-danger" : ""}`}
          aria-hidden="true"
        >
          {t("seconds", { seconds })}
          {warning ? " ⚠" : ""}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={t("timerLabel")}
        aria-valuemin={0}
        aria-valuemax={limitSec}
        aria-valuenow={seconds}
        aria-valuetext={t("timeWarning", { seconds })}
        className="h-2 w-full overflow-hidden rounded-full bg-border"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-200 ease-linear ${warning ? "bg-danger" : "bg-foreground"}`}
          style={{ width: `${fraction * 100}%` }}
        />
      </div>
      {/* Announce only milestones, not every second. */}
      <p aria-live="polite" className="sr-only">
        {running && ANNOUNCE_AT.has(seconds) ? t("timeWarning", { seconds }) : ""}
      </p>
    </div>
  );
}
