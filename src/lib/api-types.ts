// Response shapes shared by Route Handlers and the client. Types only — no question data.
import type { Badge } from "./scoring";
import type { Level, PublicQuestion } from "./schemas";

export type StartResponse = {
  sessionId: string;
  total: number;
  index: number;
  question: PublicQuestion;
  timeLimitSec: number;
};

export type NextResponse = {
  sessionId: string;
  total: number;
  index: number;
  score: number;
  question: PublicQuestion;
  /** Remaining time on the server clock (shorter than 30 s when resuming after a reload). */
  timeLeftMs: number;
  timeLimitSec: number;
};

export type MatchResult = {
  score: number;
  correctCount: number;
  total: number;
  totalTimeMs: number;
  badge: Badge;
  byLevel: Record<Level, { correct: number; total: number }>;
};

export type AnswerResponse = {
  correct: boolean;
  timedOut: boolean;
  correctAnswer: boolean;
  explanation: string;
  sourceUrl: string;
  points: number;
  score: number;
} & ({ done: false; next: { index: number } } | { done: true; result: MatchResult });

export type ApiError = { error: string; status?: string; retryAfterSec?: number };
