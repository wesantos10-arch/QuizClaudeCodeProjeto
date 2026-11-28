// Browser storage helpers. Every access is wrapped: storage can be blocked or unavailable.
import type { StartResponse } from "./api-types";

const PLAYER_KEY = "quiz.player";
const RECENT_KEY = "quiz.recentMatches";
const SESSION_KEY = "quiz.session";

export type SavedPlayer = { nickname: string; team: string };
/** The match in this tab. `initial` is the first question, consumed once by the play page. */
export type ActiveSession = { sessionId: string; initial?: StartResponse };

function read<T>(storage: () => Storage, key: string): T | null {
  try {
    const raw = storage().getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(storage: () => Storage, key: string, value: unknown) {
  try {
    if (value === null) storage().removeItem(key);
    else storage().setItem(key, JSON.stringify(value));
  } catch {
    // Ignore: storage is a convenience only.
  }
}

const local = () => window.localStorage;
const session = () => window.sessionStorage;

export const loadPlayer = () => read<SavedPlayer>(local, PLAYER_KEY);
export const savePlayer = (p: SavedPlayer) => write(local, PLAYER_KEY, p);

/** Question IDs of the last 2 matches, sent to the server to avoid repeats. */
export function loadRecentQuestionIds(): string[] {
  const matches = read<string[][]>(local, RECENT_KEY);
  return Array.isArray(matches) ? matches.flat().filter((id) => typeof id === "string") : [];
}

export function saveFinishedMatch(questionIds: string[]) {
  const matches = read<string[][]>(local, RECENT_KEY);
  const previous = Array.isArray(matches) ? matches : [];
  write(local, RECENT_KEY, [questionIds, ...previous].slice(0, 2));
}

export const loadActiveSession = () => read<ActiveSession>(session, SESSION_KEY);
export const saveActiveSession = (s: ActiveSession | null) => write(session, SESSION_KEY, s);
