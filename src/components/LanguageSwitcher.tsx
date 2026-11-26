"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

export function LanguageSwitcher() {
  const t = useTranslations("common");
  const locale = useLocale();
  const pathname = usePathname();

  return (
    <nav aria-label={t("languageSwitcher")} className="flex gap-1 text-sm">
      {routing.locales.map((l) => (
        <Link
          key={l}
          href={pathname}
          locale={l}
          aria-current={l === locale ? "true" : undefined}
          className={`rounded px-2 py-1 uppercase ${
            l === locale ? "bg-accent text-accent-foreground" : "text-muted hover:text-foreground"
          }`}
        >
          {l}
        </Link>
      ))}
    </nav>
  );
}
