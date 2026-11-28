"use client";

import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { Link } from "@/i18n/navigation";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("error");

  useEffect(() => {
    // Log only the digest — never user data.
    console.error("Unhandled error", error.digest);
  }, [error]);

  return (
    <section role="alert" className="flex flex-1 flex-col justify-center gap-4 py-12">
      <h1 className="text-3xl font-bold">{t("title")}</h1>
      <p className="text-muted">{t("description")}</p>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-lg bg-accent px-5 py-3 font-semibold text-accent-foreground hover:opacity-90"
        >
          {t("retry")}
        </button>
        <Link href="/" className="rounded-lg border border-border px-5 py-3 hover:bg-surface">
          {t("home")}
        </Link>
      </div>
    </section>
  );
}
