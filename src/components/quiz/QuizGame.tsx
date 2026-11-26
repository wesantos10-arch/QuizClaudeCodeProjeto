"use client";

import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useReducer, useRef, type RefObject } from "react";
import { buttonStyles } from "@/components/ui/styles";
import { Link } from "@/i18n/navigation";
import type {
  AnswerResponse,
  ApiError,
  MatchResult,
  NextResponse,
  StartResponse,
} from "@/lib/api-types";
import { loadActiveSession, saveActiveSession, saveFinishedMatch } from "@/lib/client-storage";
import type { PublicQuestion } from "@/lib/levels";
import { LevelBadge } from "./LevelBadge";
import { ResultView, type ReviewItem } from "./ResultView";
import { Timer } from "./Timer";

type Current = {
  sessionId: string;
  index: number;
  total: number;
  score: number;
  question: PublicQuestion;
  deadline: number;
  limitSec: number;
};

type State =
  | { status: "loading" }
  | { status: "none" }
  | { status: "closed" }
  | { status: "error"; retry: "next" | "answer"; current?: Current; pendingAnswer?: boolean | null }
  | { status: "question"; current: Current; submitting: boolean }
  | { status: "feedback"; current: Current; feedback: AnswerResponse; answer: boolean | null }
  | { status: "result"; result: MatchResult; review: ReviewItem[] };

type Action =
  | { type: "served"; current: Current }
  | { type: "submit" }
  | { type: "answered"; feedback: AnswerResponse; answer: boolean | null }
  | { type: "showResult"; result: MatchResult; review: ReviewItem[] }
  | { type: "none" }
  | { type: "closed" }
  | { type: "failed"; retry: "next" | "answer"; pendingAnswer?: boolean | null };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "served":
      return { status: "question", current: action.current, submitting: false };
    case "submit":
      return state.status === "question" ? { ...state, submitting: true } : state;
    case "answered":
      return state.status === "question"
        ? {
            status: "feedback",
            current: state.current,
            feedback: action.feedback,
            answer: action.answer,
          }
        : state;
    case "showResult":
      return { status: "result", result: action.result, review: action.review };
    case "none":
      return { status: "none" };
    case "closed":
      return { status: "closed" };
    case "failed":
      return {
        status: "error",
        retry: action.retry,
        current: "current" in state ? state.current : undefined,
        pendingAnswer: action.pendingAnswer,
      };
  }
}

type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number; error?: ApiError };

async function post<T>(path: string, body: unknown): Promise<ApiResult<T>> {
  try {
    const res = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data: unknown = await res.json().catch(() => null);
    return res.ok
      ? { ok: true, data: data as T }
      : { ok: false, status: res.status, error: data as ApiError };
  } catch {
    return { ok: false, status: 0 };
  }
}

function toCurrent(r: StartResponse | NextResponse, timeLeftMs: number, score: number): Current {
  return {
    sessionId: r.sessionId,
    index: r.index,
    total: r.total,
    score,
    question: r.question,
    deadline: Date.now() + timeLeftMs,
    limitSec: r.timeLimitSec,
  };
}

function isTypingTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  );
}

export function QuizGame() {
  const t = useTranslations("play");
  const locale = useLocale();
  const [state, dispatch] = useReducer(reducer, { status: "loading" });
  const stateRef = useRef(state);
  const reviewRef = useRef<ReviewItem[]>([]);
  const playedIdsRef = useRef<string[]>([]);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const feedbackRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    stateRef.current = state;
  });

  const handleClosed = useCallback((status: number) => {
    if (status === 410 || status === 404) {
      saveActiveSession(null);
      dispatch({ type: "closed" });
      return true;
    }
    return false;
  }, []);

  const fetchNext = useCallback(
    async (sessionId: string) => {
      const res = await post<NextResponse>("/api/quiz/next", { sessionId, locale });
      if (!res.ok) {
        if (!handleClosed(res.status)) dispatch({ type: "failed", retry: "next" });
        return;
      }
      if (!playedIdsRef.current.includes(res.data.question.id)) {
        playedIdsRef.current.push(res.data.question.id);
      }
      dispatch({
        type: "served",
        current: toCurrent(res.data, res.data.timeLeftMs, res.data.score),
      });
    },
    [locale, handleClosed],
  );

  // Start: use the first question handed over by the home form, or resume from the server.
  useEffect(() => {
    let cancelled = false;
    async function init() {
      const active = loadActiveSession();
      if (!active?.sessionId) {
        if (!cancelled) dispatch({ type: "none" });
        return;
      }
      if (active.initial) {
        saveActiveSession({ sessionId: active.sessionId });
        playedIdsRef.current = [active.initial.question.id];
        dispatch({
          type: "served",
          current: toCurrent(active.initial, active.initial.timeLimitSec * 1000, 0),
        });
        return;
      }
      if (!cancelled) await fetchNext(active.sessionId);
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, [fetchNext]);

  const submitAnswer = useCallback(
    async (answer: boolean | null) => {
      const s = stateRef.current;
      const current =
        s.status === "question" && !s.submitting
          ? s.current
          : s.status === "error"
            ? s.current
            : undefined;
      if (!current) return;
      if (s.status === "question") dispatch({ type: "submit" });

      const res = await post<AnswerResponse>("/api/quiz/answer", {
        sessionId: current.sessionId,
        index: current.index,
        answer,
        locale,
      });
      if (!res.ok) {
        if (handleClosed(res.status)) return;
        // Already answered or out of sync (e.g. double tab): resync with the server.
        if (res.status === 409) return fetchNext(current.sessionId);
        dispatch({ type: "failed", retry: "answer", pendingAnswer: answer });
        return;
      }

      if (!res.data.correct) {
        reviewRef.current.push({
          question: current.question,
          answer,
          correctAnswer: res.data.correctAnswer,
          explanation: res.data.explanation,
          sourceUrl: res.data.sourceUrl,
        });
      }
      if (res.data.done) {
        saveActiveSession(null);
        saveFinishedMatch(playedIdsRef.current);
      }
      // After a network retry the reducer is in "error"; put the question back first.
      if (stateRef.current.status === "error") dispatch({ type: "served", current });
      dispatch({ type: "answered", feedback: res.data, answer });
    },
    [locale, fetchNext, handleClosed],
  );

  const goNext = useCallback(() => {
    const s = stateRef.current;
    if (s.status !== "feedback") return;
    if (s.feedback.done)
      dispatch({ type: "showResult", result: s.feedback.result, review: [...reviewRef.current] });
    else void fetchNext(s.current.sessionId);
  }, [fetchNext]);

  // Auto-submit a timeout when the visual clock reaches zero (the server decides anyway).
  const deadline = state.status === "question" ? state.current.deadline : null;
  useEffect(() => {
    if (deadline === null) return;
    const id = window.setTimeout(() => void submitAnswer(null), Math.max(0, deadline - Date.now()));
    return () => window.clearTimeout(id);
  }, [deadline, submitAnswer]);

  // Keyboard shortcuts: V/T or ← = True, F or → = False, Enter = Next.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      const s = stateRef.current;
      const key = e.key.toLowerCase();
      if (s.status === "question" && !s.submitting) {
        if (key === "v" || key === "t" || key === "arrowleft") {
          e.preventDefault();
          void submitAnswer(true);
        } else if (key === "f" || key === "arrowright") {
          e.preventDefault();
          void submitAnswer(false);
        }
      } else if (s.status === "feedback" && key === "enter") {
        // A focused button already handles Enter natively.
        if (e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement) return;
        e.preventDefault();
        goNext();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [submitAnswer, goNext]);

  // Move focus so screen readers announce the new question / the feedback.
  const questionKey = state.status === "question" ? state.current.index : null;
  useEffect(() => {
    if (questionKey !== null) headingRef.current?.focus();
  }, [questionKey]);
  const feedbackKey = state.status === "feedback" ? state.current.index : null;
  useEffect(() => {
    if (feedbackKey !== null) feedbackRef.current?.focus();
  }, [feedbackKey]);

  if (state.status === "loading") {
    return (
      <p className="py-12 text-muted" role="status">
        {t("loading")}
      </p>
    );
  }

  if (state.status === "none" || state.status === "closed") {
    const ns = state.status === "none" ? "noSession" : "closed";
    return (
      <section className="flex flex-1 flex-col justify-center gap-4 py-12">
        <h1 className="text-2xl font-bold">{t(`${ns}.title`)}</h1>
        <p className="text-muted">{t(`${ns}.description`)}</p>
        <div>
          <Link href="/" className={buttonStyles.primary}>
            {t(`${ns}.home`)}
          </Link>
        </div>
      </section>
    );
  }

  if (state.status === "error") {
    const retry = () => {
      if (state.retry === "answer" && state.current) {
        void submitAnswer(state.pendingAnswer ?? null);
      } else {
        const sessionId = state.current?.sessionId ?? loadActiveSession()?.sessionId;
        if (sessionId) void fetchNext(sessionId);
        else dispatch({ type: "none" });
      }
    };
    return (
      <section role="alert" className="flex flex-1 flex-col justify-center gap-4 py-12">
        <p className="text-lg">{t("error.description")}</p>
        <div>
          <button type="button" onClick={retry} className={buttonStyles.primary}>
            {t("error.retry")}
          </button>
        </div>
      </section>
    );
  }

  if (state.status === "result") {
    return <ResultView result={state.result} review={state.review} />;
  }

  const { current } = state;
  const answered = state.status === "feedback";
  const submitting = state.status === "question" && state.submitting;
  const score = answered ? state.feedback.score : current.score;

  return (
    <section className="flex flex-col gap-6 py-8" aria-labelledby="question-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <LevelBadge level={current.question.level} />
        <p className="text-sm font-medium tabular-nums">{t("score", { score })}</p>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-sm text-muted">
          {t("progress", { current: current.index + 1, total: current.total })}
        </p>
        <div
          role="progressbar"
          aria-label={t("progress", { current: current.index + 1, total: current.total })}
          aria-valuemin={0}
          aria-valuemax={current.total}
          aria-valuenow={current.index + (answered ? 1 : 0)}
          className="h-1.5 w-full overflow-hidden rounded-full bg-border"
        >
          <div
            className="h-full rounded-full bg-foreground transition-[width]"
            style={{ width: `${((current.index + (answered ? 1 : 0)) / current.total) * 100}%` }}
          />
        </div>
      </div>

      <Timer deadline={current.deadline} limitSec={current.limitSec} running={!answered} />

      <div className="rounded-xl border border-border bg-surface p-6">
        <h1
          id="question-heading"
          ref={headingRef}
          tabIndex={-1}
          className="text-xl font-semibold leading-relaxed outline-none sm:text-2xl"
        >
          <span className="sr-only">{t("statementLabel")}: </span>
          {current.question.statement}
        </h1>
      </div>

      {answered ? (
        <Feedback headingRef={feedbackRef} feedback={state.feedback} onNext={goNext} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void submitAnswer(true)}
              aria-keyshortcuts="V T ArrowLeft"
              className="rounded-xl border-2 border-success px-4 py-5 text-lg font-bold text-success hover:bg-surface disabled:opacity-50"
            >
              <span aria-hidden="true">✓ </span>
              {t("true")}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void submitAnswer(false)}
              aria-keyshortcuts="F ArrowRight"
              className="rounded-xl border-2 border-danger px-4 py-5 text-lg font-bold text-danger hover:bg-surface disabled:opacity-50"
            >
              <span aria-hidden="true">✗ </span>
              {t("false")}
            </button>
          </div>
          <p className="text-center text-xs text-muted">{t("shortcuts")}</p>
        </>
      )}
    </section>
  );
}

function Feedback({
  feedback,
  onNext,
  headingRef,
}: {
  feedback: AnswerResponse;
  onNext: () => void;
  headingRef: RefObject<HTMLHeadingElement | null>;
}) {
  const t = useTranslations("play");
  const tone = feedback.correct ? "border-success" : "border-danger";
  const title = feedback.timedOut ? t("timeout") : feedback.correct ? t("correct") : t("incorrect");
  const icon = feedback.timedOut ? "⏱" : feedback.correct ? "✅" : "❌";

  return (
    <div className={`flex flex-col gap-4 rounded-xl border-l-4 bg-surface p-6 ${tone}`}>
      <h2 ref={headingRef} tabIndex={-1} className="text-xl font-bold outline-none">
        <span aria-hidden="true">{icon} </span>
        {title}
      </h2>
      <p className="font-medium">
        {t("correctAnswer", { answer: feedback.correctAnswer ? t("true") : t("false") })}
        {" · "}
        <span className="tabular-nums">{t("points", { points: feedback.points })}</span>
      </p>
      <p className="leading-relaxed">{feedback.explanation}</p>
      <a
        href={feedback.sourceUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="self-start underline underline-offset-4"
      >
        {t("learnMore")} <span className="sr-only">{t("newTab")}</span>
        <span aria-hidden="true">↗</span>
      </a>
      <button type="button" onClick={onNext} className={`${buttonStyles.primary} self-start`}>
        {feedback.done ? t("seeResult") : t("next")}
        <span aria-hidden="true">→</span>
      </button>
    </div>
  );
}
