/** Lowercase, accent-free form used for comparisons. */
export function foldText(input: string): string {
  return input
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/** Team slug for filtering: "Plataforma Ágil" → "plataforma-agil". */
export function slugify(input: string): string {
  return foldText(input)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Collapses internal whitespace so "  Ana   Maria " becomes "Ana Maria". */
export function normalizeName(input: string): string {
  return input.trim().replace(/\s+/g, " ");
}
