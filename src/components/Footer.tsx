import { useTranslations } from "next-intl";

export function Footer() {
  const t = useTranslations("footer");
  return (
    <footer className="mx-auto w-full max-w-3xl px-4 py-6 text-sm text-muted">
      <p>{t("unofficial")}</p>
      <p>{t("privacy")}</p>
    </footer>
  );
}
