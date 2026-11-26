import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { use } from "react";
import { QuizGame } from "@/components/quiz/QuizGame";

export async function generateMetadata({ params }: PageProps<"/[locale]/play">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "play" });
  return { title: t("title"), robots: { index: false } };
}

export default function PlayPage({ params }: PageProps<"/[locale]/play">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  return <QuizGame />;
}
