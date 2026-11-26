"use client";

import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Suspense } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

function LanguageLinks({ query }: { query?: Record<string, string> }) {
  const t = useTranslations("common");
  const locale = useLocale();
  const pathname = usePathname();

  return (
    <nav aria-label={t("languageSwitcher")} className="flex gap-1 text-sm">
      {routing.locales.map((l) => {
        const active = l === locale;
        return (
          <Link
            key={l}
            href={{ pathname, query }}
            locale={l}
            lang={l}
            hrefLang={l}
            aria-label={t(`languageNames.${l}`)}
            aria-current={active ? "true" : undefined}
            className={`rounded px-2 py-1 uppercase ${
              active ? "bg-accent text-accent-foreground" : "text-muted hover:text-foreground"
            }`}
          >
            {l}
          </Link>
        );
      })}
    </nav>
  );
}

// Reads the query string so switching language keeps filters (e.g. leaderboard ?period=).
function LanguageLinksWithQuery() {
  const searchParams = useSearchParams();
  return <LanguageLinks query={Object.fromEntries(searchParams)} />;
}

export function LanguageSwitcher() {
  // useSearchParams needs a Suspense boundary on statically rendered pages.
  return (
    <Suspense fallback={<LanguageLinks />}>
      <LanguageLinksWithQuery />
    </Suspense>
  );
}
