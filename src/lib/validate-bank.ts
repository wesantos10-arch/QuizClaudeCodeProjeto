import {
  CATEGORIES_BY_LEVEL,
  ID_PREFIX,
  LEVELS,
  questionBankSchema,
  type QuestionBank,
} from "./schemas";

export const QUESTIONS_PER_LEVEL = 20;
export const MIN_TRUE_RATIO = 0.4;
export const MAX_TRUE_RATIO = 0.6;

export type BankReport = {
  errors: string[];
  stats: Record<string, { total: number; trueCount: number; reviewed: number }>;
};

/** Validates schema, distribution per level, true/false balance, unique IDs and categories. */
export function validateBank(raw: unknown): BankReport {
  const errors: string[] = [];
  const stats: BankReport["stats"] = {};

  const parsed = questionBankSchema.safeParse(raw);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      errors.push(`schema: ${issue.path.join(".")} — ${issue.message}`);
    }
    return { errors, stats };
  }
  const bank: QuestionBank = parsed.data;

  const seen = new Set<string>();
  for (const q of bank.questions) {
    if (seen.has(q.id)) errors.push(`${q.id}: duplicated id`);
    seen.add(q.id);

    if (!q.id.startsWith(`${ID_PREFIX[q.level]}-`)) {
      errors.push(`${q.id}: id prefix does not match level "${q.level}"`);
    }
    const allowed: readonly string[] = CATEGORIES_BY_LEVEL[q.level];
    if (!allowed.includes(q.category)) {
      errors.push(`${q.id}: category "${q.category}" is not allowed for ${q.level}`);
    }
  }

  for (const level of LEVELS) {
    const qs = bank.questions.filter((q) => q.level === level);
    const trueCount = qs.filter((q) => q.answer).length;
    stats[level] = {
      total: qs.length,
      trueCount,
      reviewed: qs.filter((q) => q.reviewed).length,
    };

    if (qs.length !== QUESTIONS_PER_LEVEL) {
      errors.push(`${level}: expected ${QUESTIONS_PER_LEVEL} questions, found ${qs.length}`);
    }
    const ratio = qs.length ? trueCount / qs.length : 0;
    if (ratio < MIN_TRUE_RATIO || ratio > MAX_TRUE_RATIO) {
      errors.push(
        `${level}: ${trueCount}/${qs.length} answers are "true" — must be between 40% and 60%`,
      );
    }
    // The draw takes 5 per level with at most 2 per category, so at least 3 categories are needed.
    const categories = new Set(qs.map((q) => q.category));
    if (categories.size < 3) {
      errors.push(`${level}: needs at least 3 distinct categories, found ${categories.size}`);
    }
  }

  return { errors, stats };
}
