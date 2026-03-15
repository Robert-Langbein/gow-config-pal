import { AlertCircle, AlertTriangle, Info } from "lucide-react";
import type { ValidationMessage } from "@/types/wolf";

export function StatusMessages({
  messages
}: Readonly<{
  messages: ValidationMessage[];
}>) {
  if (messages.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-3">
      {messages.map((message, index) => {
        const Icon = message.level === "error" ? AlertCircle : message.level === "warning" ? AlertTriangle : Info;
        const tone =
          message.level === "error"
            ? {
                container: "border-destructive/30 bg-destructive/8",
                badge: "border-destructive/25 bg-destructive/12 text-destructive",
                icon: "border-destructive/20 bg-destructive/12 text-destructive"
              }
            : message.level === "warning"
              ? {
                  container: "border-amber-500/35 bg-amber-500/10",
                  badge: "border-amber-500/25 bg-amber-500/15 text-amber-700 dark:text-amber-300",
                  icon: "border-amber-500/25 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                }
              : {
                  container: "border-primary/25 bg-primary/8",
                  badge: "border-primary/20 bg-primary/12 text-primary",
                  icon: "border-primary/20 bg-primary/12 text-primary"
                };

        return (
          <div 
            key={`${message.path}-${index}`} 
            className={`glass-panel flex items-start gap-3 rounded-xl border p-4 ${tone.container}`}
          >
            <div className={`mt-0.5 rounded-lg border p-2 ${tone.icon}`}>
              <Icon size={18} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest ${tone.badge}`}>
                  {message.level}
                </span>
                <span className="text-xs font-mono truncate text-foreground/65">
                  {message.path}
                </span>
              </div>
              <p className="text-sm leading-relaxed font-medium text-foreground">
                {message.message}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
