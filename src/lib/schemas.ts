import { z } from "zod";

export const LEVELS = ["beginner", "intermediate", "advanced"] as const;
export type Level = (typeof LEVELS)[number];

export const LOCALES = ["pt", "en"] as const;
export type QuizLocale = (typeof LOCALES)[number];

export const CATEGORIES_BY_LEVEL = {
  beginner: ["concepts", "business", "security-privacy", "surfaces"],
  intermediate: [
    "getting-started",
    "claude-md",
    "slash-commands",
    "permissions",
    "mcp",
    "skills",
    "subagents",
    "plan-mode",
    "memory",
    "worktrees",
  ],
  advanced: [
    "hooks",
    "settings",
    "headless-ci",
    "agent-sdk",
    "plugins",
    "github-actions",
    "context-management",
  ],
} as const satisfies Record<Level, readonly string[]>;

export const ID_PREFIX: Record<Level, string> = {
  beginner: "beg",
  intermediate: "int",
  advanced: "adv",
};

const localized = (max: number) =>
  z.object({
    pt: z.string().trim().min(10).max(max),
    en: z.string().trim().min(10).max(max),
  });

// ── Question bank (content/questions.json) ────────────────────────────────────

export const questionSchema = z.object({
  id: z.string().regex(/^(beg|int|adv)-\d{3}$/, "id must look like beg-001 / int-001 / adv-001"),
  level: z.enum(LEVELS),
  category: z.string().min(1),
  answer: z.boolean(),
  statement: localized(220),
  explanation: localized(500),
  sourceUrl: z
    .url({ protocol: /^https$/ })
    .refine(
      (u) => new URL(u).hostname === "code.claude.com",
      "sourceUrl must point to the official Claude Code docs (code.claude.com)",
    ),
  volatile: z.boolean(),
  reviewed: z.boolean(),
});
export type Question = z.infer<typeof questionSchema>;

export const questionBankSchema = z.object({
  version: z.number().int().positive(),
  updatedAt: z.iso.date(),
  questions: z.array(questionSchema).min(1),
});
export type QuestionBank = z.infer<typeof questionBankSchema>;

/** What the client is allowed to see before answering. */
export type PublicQuestion = { id: string; level: Level; statement: string };

// ── API payloads ──────────────────────────────────────────────────────────────

export const startRequestSchema = z.object({
  nickname: z.string().trim().min(2).max(20),
  team: z
    .string()
    .trim()
    .max(30)
    .optional()
    .transform((t) => (t ? t : undefined))
    .refine((t) => t === undefined || t.length >= 2, "team must have 2–30 characters"),
  locale: z.enum(LOCALES),
  recentQuestionIds: z.array(z.string().max(16)).max(30).optional().default([]),
});
export type StartRequest = z.infer<typeof startRequestSchema>;

export const answerRequestSchema = z.object({
  sessionId: z.uuid(),
  index: z.number().int().min(0).max(14),
  answer: z.boolean().nullable(),
  locale: z.enum(LOCALES).optional(),
});
export type AnswerRequest = z.infer<typeof answerRequestSchema>;

export const nextRequestSchema = z.object({
  sessionId: z.uuid(),
  locale: z.enum(LOCALES).optional(),
});
