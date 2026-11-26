import "server-only";
import rawBank from "../../content/questions.json";
import { questionBankSchema, type PublicQuestion, type Question, type QuizLocale } from "./schemas";

// Parsed once per server instance. Never import this module from a Client Component:
// it holds the answers and explanations.
const bank = questionBankSchema.parse(rawBank);
const byId = new Map(bank.questions.map((q) => [q.id, q]));

export function getQuestionPool(): Question[] {
  const allowUnreviewed = process.env.ALLOW_UNREVIEWED === "true";
  return allowUnreviewed ? bank.questions : bank.questions.filter((q) => q.reviewed);
}

export function getQuestionById(id: string): Question | undefined {
  return byId.get(id);
}

export function toPublicQuestion(q: Question, locale: QuizLocale): PublicQuestion {
  return { id: q.id, level: q.level, statement: q.statement[locale] };
}
