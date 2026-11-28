import { useTranslations } from "next-intl";
import type { Level } from "@/lib/levels";

// Literal class names so Tailwind can see them. Color is always paired with the text label.
const LEVEL_CLASSES: Record<Level, string> = {
  beginner: "border-level-beginner text-level-beginner",
  intermediate: "border-level-intermediate text-level-intermediate",
  advanced: "border-level-advanced text-level-advanced",
};

const LEVEL_DOTS: Record<Level, string> = {
  beginner: "bg-level-beginner",
  intermediate: "bg-level-intermediate",
  advanced: "bg-level-advanced",
};

export function LevelBadge({ level }: { level: Level }) {
  const t = useTranslations("common.levels");
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border-2 px-3 py-1 text-sm font-semibold ${LEVEL_CLASSES[level]}`}
    >
      <span aria-hidden="true" className={`size-2 rounded-full ${LEVEL_DOTS[level]}`} />
      {t(level)}
    </span>
  );
}
