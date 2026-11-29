import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LeaderboardTable } from "@/components/LeaderboardTable";
import { buttonStyles, inputStyles } from "@/components/ui/styles";
import { Link } from "@/i18n/navigation";
import { DEFAULT_PERIOD, PERIODS, isPeriod } from "@/lib/leaderboard";
import { fetchLeaderboard, fetchTeams } from "@/lib/leaderboard-query";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/leaderboard">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "leaderboard" });
  return { title: t("title") };
}

export default async function LeaderboardPage({
  params,
  searchParams,
}: PageProps<"/[locale]/leaderboard">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("leaderboard");

  const query = await searchParams;
  const period = isPeriod(query.period) ? query.period : DEFAULT_PERIOD;
  const teams = await fetchTeams();
  const team =
    typeof query.team === "string" && teams.some((x) => x.slug === query.team) ? query.team : null;
  const entries = await fetchLeaderboard({ period, team });

  return (
    <section className="flex flex-col gap-6 py-8">
      <h1 className="text-3xl font-bold">{t("title")}</h1>

      <nav aria-label={t("periodLabel")}>
        <ul className="flex flex-wrap gap-2">
          {PERIODS.map((p) => (
            <li key={p}>
              <Link
                href={{
                  pathname: "/leaderboard",
                  query: team ? { period: p, team } : { period: p },
                }}
                aria-current={p === period ? "page" : undefined}
                className={`inline-flex rounded-full border px-4 py-2 text-sm ${
                  p === period
                    ? "border-accent bg-accent font-semibold text-accent-foreground"
                    : "border-border hover:bg-surface"
                }`}
              >
                {t(`periods.${p}`)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {teams.length > 0 && (
        <form method="get" className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="period" value={period} />
          <label className="flex flex-col gap-1 text-sm">
            {t("teamLabel")}
            <select name="team" defaultValue={team ?? ""} className={`${inputStyles} py-2`}>
              <option value="">{t("allTeams")}</option>
              {teams.map((x) => (
                <option key={x.slug} value={x.slug}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className={`${buttonStyles.secondary} py-2`}>
            {t("apply")}
          </button>
        </form>
      )}

      <LeaderboardTable entries={entries} />

      <div>
        <Link href="/" className={buttonStyles.primary}>
          {t("play")}
        </Link>
      </div>
    </section>
  );
}
