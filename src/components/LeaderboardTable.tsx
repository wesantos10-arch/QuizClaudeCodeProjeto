"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import { loadPlayer } from "@/lib/client-storage";
import { playerKey, type LeaderboardEntry } from "@/lib/leaderboard";
import { slugify } from "@/lib/text";

function subscribeStorage(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

/** Returns a string (stable by value), as useSyncExternalStore requires. */
function currentPlayerKey(): string | null {
  const player = loadPlayer();
  if (!player?.nickname) return null;
  return playerKey(player.nickname, player.team ? slugify(player.team) || null : null);
}

export function LeaderboardTable({ entries }: { entries: LeaderboardEntry[] }) {
  const t = useTranslations("leaderboard");
  const format = useFormatter();
  // The current player lives in localStorage: null on the server, read on the client.
  const mine = useSyncExternalStore(subscribeStorage, currentPlayerKey, () => null);

  if (entries.length === 0) {
    return (
      <p className="rounded-xl border border-border bg-surface p-6 text-muted">{t("empty")}</p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full text-left text-sm sm:text-base">
        <caption className="sr-only">{t("caption")}</caption>
        <thead className="bg-surface text-muted">
          <tr>
            <th scope="col" className="px-3 py-2 text-right">
              {t("rank")}
            </th>
            <th scope="col" className="px-3 py-2">
              {t("nickname")}
            </th>
            <th scope="col" className="px-3 py-2">
              {t("team")}
            </th>
            <th scope="col" className="px-3 py-2 text-right">
              {t("score")}
            </th>
            <th scope="col" className="px-3 py-2 text-right">
              {t("correct")}
            </th>
            <th scope="col" className="hidden px-3 py-2 sm:table-cell">
              {t("date")}
            </th>
          </tr>
        </thead>
        <tbody>
          {entries.map((e) => {
            const isMine =
              mine !== null &&
              playerKey(e.nickname, e.team ? slugify(e.team) || null : null) === mine;
            return (
              <tr
                key={`${e.rank}-${e.nickname}-${e.team ?? ""}`}
                aria-current={isMine ? "true" : undefined}
                className={`border-t border-border ${isMine ? "bg-accent/10 font-semibold" : ""}`}
              >
                <td className="px-3 py-2 text-right tabular-nums">{e.rank}</td>
                <td className="px-3 py-2">
                  {e.nickname}
                  {isMine && (
                    <span className="ml-2 text-xs font-normal text-muted">({t("you")})</span>
                  )}
                </td>
                <td className="px-3 py-2 text-muted">{e.team ?? "—"}</td>
                <td className="px-3 py-2 text-right tabular-nums">{e.score}</td>
                <td className="px-3 py-2 text-right tabular-nums">{e.correctCount}/15</td>
                <td className="hidden px-3 py-2 text-muted sm:table-cell">
                  {format.dateTime(new Date(e.completedAt), { dateStyle: "short" })}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
