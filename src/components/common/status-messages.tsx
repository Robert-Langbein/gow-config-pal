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
        const colorClass = message.level === "error" ? "bg-destructive/10 text-destructive border-destructive/20" : message.level === "warning" ? "bg-yellow-500/10 text-yellow-500 border-yellow-500/20" : "bg-primary/10 text-primary border-primary/20";

        return (
          <div 
            key={`${message.path}-${index}`} 
            className={`flex items-start gap-3 p-4 rounded-xl border ${colorClass} glass-panel`}
          >
            <div className="mt-0.5">
              <Icon size={18} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-bold uppercase tracking-widest opacity-70">
                  {message.level}
                </span>
                <span className="text-xs font-mono truncate opacity-60">
                  {message.path}
                </span>
              </div>
              <p className="text-sm leading-relaxed font-medium">
                {message.message}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
