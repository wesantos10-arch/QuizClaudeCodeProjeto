"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { buttonStyles } from "@/components/ui/styles";
import { Link } from "@/i18n/navigation";
import type { MatchResult } from "@/lib/api-types";
import { LEVELS, type PublicQuestion } from "@/lib/levels";
import { LevelBadge } from "./LevelBadge";

export type ReviewItem = {
  question: PublicQuestion;
  answer: boolean | null;
  correctAnswer: boolean;
  explanation: string;
  sourceUrl: string;
};

const BADGE_ICONS = {
  explorer: "🧭",
  practitioner: "🛠️",
  specialist: "🎯",
  expert: "🏅",
  master: "🏆",
} as const;

export function ResultView({ result, review }: { result: MatchResult; review: ReviewItem[] }) {
  const t = useTranslations("result");
  const tp = useTranslations("play");
  const tb = useTranslations("badges");
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <section className="flex flex-col gap-8 py-8">
      <div className="flex flex-col gap-2">
        <h1 ref={headingRef} tabIndex={-1} className="text-3xl font-bold outline-none">
          {t("title")}
        </h1>
        <p className="text-4xl font-bold tabular-nums">{t("score", { score: result.score })}</p>
        <p className="text-lg">
          {t("correct", { correct: result.correctCount, total: result.total })}
          {" · "}
          {t("time", { seconds: Math.round(result.totalTimeMs / 1000) })}
        </p>
      </div>

      <div className="flex items-center gap-4 rounded-xl border border-border bg-surface p-6">
        <span aria-hidden="true" className="text-5xl">
          {BADGE_ICONS[result.badge]}
        </span>
        <div>
          <p className="text-sm text-muted">{t("badge")}</p>
          <p className="text-2xl font-bold">{tb(result.badge)}</p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">{t("byLevel")}</h2>
        <ul className="flex flex-col gap-2">
          {LEVELS.map((level) => (
            <li key={level} className="flex items-center justify-between gap-4">
              <LevelBadge level={level} />
              <span className="font-mono font-semibold tabular-nums">
                {t("levelScore", result.byLevel[level])}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">{t("review")}</h2>
        {review.length === 0 ? (
          <p>{t("perfect")}</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {review.map((item) => (
              <li
                key={item.question.id}
                className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-5"
              >
                <LevelBadge level={item.question.level} />
                <p className="font-medium">{item.question.statement}</p>
                <p className="text-sm text-muted">
                  {item.answer === null
                    ? t("noAnswer")
                    : t("yourAnswer", { answer: item.answer ? tp("true") : tp("false") })}
                  {" · "}
                  {tp("correctAnswer", { answer: item.correctAnswer ? tp("true") : tp("false") })}
                </p>
                <p className="leading-relaxed">{item.explanation}</p>
                <a
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="self-start text-sm underline underline-offset-4"
                >
                  {tp("learnMore")} <span className="sr-only">{tp("newTab")}</span>
                  <span aria-hidden="true">↗</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/" className={buttonStyles.primary}>
          {t("playAgain")}
        </Link>
        <Link href="/leaderboard" className={buttonStyles.secondary}>
          {t("leaderboard")}
        </Link>
      </div>
    </section>
  );
}
