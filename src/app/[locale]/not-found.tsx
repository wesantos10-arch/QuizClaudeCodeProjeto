import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function NotFoundPage() {
  const t = useTranslations("notFound");

  return (
    <section className="flex flex-1 flex-col justify-center gap-4 py-12">
      <h1 className="text-3xl font-bold">{t("title")}</h1>
      <p className="text-muted">{t("description")}</p>
      <div>
        <Link
          href="/"
          className="inline-block rounded-lg bg-accent px-5 py-3 font-semibold text-accent-foreground hover:opacity-90"
        >
          {t("home")}
        </Link>
      </div>
    </section>
  );
}
