// Plain constants and types, safe for Client Components (no Zod, no question data).
export const LEVELS = ["beginner", "intermediate", "advanced"] as const;
export type Level = (typeof LEVELS)[number];

export const LOCALES = ["pt", "en"] as const;
export type QuizLocale = (typeof LOCALES)[number];

/** What the client is allowed to see before answering. */
export type PublicQuestion = { id: string; level: Level; statement: string };
