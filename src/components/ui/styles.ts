// Shared class names so buttons and links look the same everywhere.
export const buttonStyles = {
  primary:
    "inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-5 py-3 font-semibold text-accent-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50",
  secondary:
    "inline-flex items-center justify-center gap-2 rounded-lg border border-border px-5 py-3 hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50",
} as const;

export const inputStyles =
  "w-full rounded-lg border border-border bg-surface px-4 py-3 text-foreground placeholder:text-muted aria-invalid:border-danger";
