import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { Link } from "@/i18n/navigation";

// Placeholder home — the nickname/team form lands in phase 5.
export default function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("home");

  return (
    <section className="flex flex-1 flex-col justify-center gap-6 py-12">
      <h1 className="text-3xl font-bold sm:text-4xl">{t("title")}</h1>
      <p className="text-lg text-muted">{t("subtitle")}</p>
      <div className="flex flex-wrap gap-3">
        <Link
          href="/play"
          className="rounded-lg bg-accent px-5 py-3 font-semibold text-accent-foreground hover:opacity-90"
        >
          {t("start")}
        </Link>
        <Link
          href="/leaderboard"
          className="rounded-lg border border-border px-5 py-3 hover:bg-surface"
        >
          {t("leaderboardLink")}
        </Link>
      </div>
    </section>
  );
}
