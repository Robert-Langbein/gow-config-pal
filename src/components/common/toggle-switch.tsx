"use client";

export function ToggleSwitch({
  checked,
  onChange,
  label,
  size = "md",
  labelClassName
}: Readonly<{
  checked: boolean;
  onChange: (nextValue: boolean) => void;
  label: string;
  size?: "sm" | "md";
  labelClassName?: string;
}>) {
  const trackClassName =
    size === "sm"
      ? "h-5 w-9 p-0.5"
      : "h-6 w-10 p-1";

  const thumbClassName =
    size === "sm"
      ? "h-4 w-4"
      : "h-4 w-4";

  const thumbTranslateClassName =
    size === "sm"
      ? "translate-x-4"
      : "translate-x-4";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className="inline-flex items-center gap-3 text-left select-none"
      onClick={() => onChange(!checked)}
    >
      <span
        className={`flex shrink-0 rounded-full transition-all duration-200 ${trackClassName} ${
          checked
            ? "border border-primary/70 bg-primary shadow-[0_0_0_4px_hsl(var(--primary)/0.16)]"
            : "border border-foreground/15 bg-muted shadow-inner"
        }`}
      >
        <span
          className={`rounded-full border border-foreground/10 bg-card shadow-sm transition-transform duration-200 -mt-px ${thumbClassName} ${
            checked ? thumbTranslateClassName : ""
          }`}
        />
      </span>
      <span className={labelClassName ?? "text-sm font-medium text-foreground/80"}>{label}</span>
    </button>
  );
}
