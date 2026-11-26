"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { buttonStyles, inputStyles } from "@/components/ui/styles";
import { useRouter } from "@/i18n/navigation";
import type { ApiError, StartResponse } from "@/lib/api-types";
import {
  loadPlayer,
  loadRecentQuestionIds,
  saveActiveSession,
  savePlayer,
} from "@/lib/client-storage";

type ErrorKey =
  "invalid" | "profanity_nickname" | "profanity_team" | "rate_limited" | "no_questions" | "generic";

export function StartForm() {
  const t = useTranslations("home");
  const locale = useLocale();
  const router = useRouter();
  const nicknameRef = useRef<HTMLInputElement>(null);
  const teamRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<{ key: ErrorKey; field?: "nickname" | "team" } | null>(null);

  // Prefill from the previous match (uncontrolled inputs, so no render mismatch).
  useEffect(() => {
    const saved = loadPlayer();
    if (saved && nicknameRef.current && teamRef.current) {
      nicknameRef.current.value = saved.nickname;
      teamRef.current.value = saved.team;
    }
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const form = new FormData(e.currentTarget);
    const nickname = String(form.get("nickname") ?? "").trim();
    const team = String(form.get("team") ?? "").trim();

    if (nickname.length < 2 || nickname.length > 20 || (team && team.length < 2)) {
      setError({ key: "invalid", field: nickname.length < 2 ? "nickname" : "team" });
      return;
    }

    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/quiz/start", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          nickname,
          team: team || undefined,
          locale,
          recentQuestionIds: loadRecentQuestionIds(),
        }),
      });
      const data = (await res.json()) as
        StartResponse | (ApiError & { field?: "nickname" | "team" });

      if (!res.ok || !("sessionId" in data)) {
        const err = data as ApiError & { field?: "nickname" | "team" };
        if (err.error === "profanity") {
          setError({
            key: err.field === "team" ? "profanity_team" : "profanity_nickname",
            field: err.field,
          });
        } else if (
          err.error === "rate_limited" ||
          err.error === "no_questions" ||
          err.error === "invalid_request"
        ) {
          setError({ key: err.error === "invalid_request" ? "invalid" : err.error });
        } else {
          setError({ key: "generic" });
        }
        setPending(false);
        return;
      }

      savePlayer({ nickname, team });
      saveActiveSession({ sessionId: data.sessionId, initial: data });
      router.push("/play");
    } catch {
      setError({ key: "generic" });
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5" aria-busy={pending}>
      <div className="flex flex-col gap-2">
        <label htmlFor="nickname" className="font-medium">
          {t("nickname")}
        </label>
        <input
          ref={nicknameRef}
          id="nickname"
          name="nickname"
          required
          minLength={2}
          maxLength={20}
          autoComplete="nickname"
          aria-describedby="nickname-hint"
          aria-invalid={error?.field === "nickname" || undefined}
          className={inputStyles}
        />
        <p id="nickname-hint" className="text-sm text-muted">
          {t("nicknameHint")}
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="team" className="font-medium">
          {t("team")}
        </label>
        <input
          ref={teamRef}
          id="team"
          name="team"
          maxLength={30}
          autoComplete="organization"
          aria-describedby="team-hint"
          aria-invalid={error?.field === "team" || undefined}
          className={inputStyles}
        />
        <p id="team-hint" className="text-sm text-muted">
          {t("teamHint")}
        </p>
      </div>

      <div role="alert" className="min-h-6 text-sm font-medium text-danger">
        {error ? t(`errors.${error.key}`) : null}
      </div>

      <button type="submit" disabled={pending} className={`${buttonStyles.primary} sm:self-start`}>
        {pending ? t("starting") : t("start")}
      </button>
    </form>
  );
}
