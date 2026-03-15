export function LabelWithHelp({
  label,
  description
}: Readonly<{
  label: string;
  description?: string;
}>) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-semibold tracking-wide text-foreground/80 uppercase">
        {label}
      </label>
      {description ? (
        <span className="text-sm leading-relaxed text-muted-foreground/80" title={description}>
          {description}
        </span>
      ) : null}
    </div>
  );
}
