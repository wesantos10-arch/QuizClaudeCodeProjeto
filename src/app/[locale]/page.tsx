import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { StartForm } from "@/components/StartForm";
import { buttonStyles } from "@/components/ui/styles";
import { Link } from "@/i18n/navigation";

export default function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("home");

  return (
    <section className="flex flex-1 flex-col justify-center gap-8 py-12">
      <div className="flex flex-col gap-3">
        <h1 className="text-3xl font-bold sm:text-4xl">{t("title")}</h1>
        <p className="text-lg text-muted">{t("subtitle")}</p>
      </div>
      <div className="max-w-md">
        <StartForm />
      </div>
      <div>
        <Link href="/leaderboard" className={buttonStyles.secondary}>
          {t("leaderboardLink")}
        </Link>
      </div>
    </section>
  );
}
