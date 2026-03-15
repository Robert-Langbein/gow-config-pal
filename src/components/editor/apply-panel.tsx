"use client";

import { useState } from "react";
import type { ApplyResult, ValidationResult, WolfConfig } from "@/types/wolf";
import { StatusMessages } from "@/components/common/status-messages";
import { CheckCircle2, Play, RotateCcw, ShieldAlert, Terminal, FileDiff, Zap, ChevronUp, ChevronDown, Activity, Settings2 } from "lucide-react";

export function ApplyPanel({
  mode,
  config,
  rawToml,
  validation,
  applyResult,
  restartWolf,
  onRestartChange,
  onValidate,
  onApply,
  onRollback
}: Readonly<{
  mode: "structured" | "raw";
  config: WolfConfig;
  rawToml: string;
  validation: ValidationResult | null;
  applyResult: ApplyResult | null;
  restartWolf: boolean;
  onRestartChange: (nextValue: boolean) => void;
  onValidate: () => void;
  onApply: () => void;
  onRollback: (backupId?: string) => void;
}>) {
  const [showDetails, setShowDetails] = useState(false);
  const hasDetails = !!validation || !!applyResult;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-5xl animate-in slide-in-from-bottom-8 duration-700">
      <div className={`
        relative bg-card/90 backdrop-blur-2xl rounded-[2.5rem] border border-primary/20 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)] transition-all duration-500 overflow-hidden
        ${showDetails && hasDetails ? "max-h-[80vh]" : "max-h-32"}
      `}>
        {/* Main Control Bar */}
        <div className="p-4 md:p-6 flex flex-col md:flex-row items-center gap-6">
          <div className="flex items-center gap-4 flex-1">
            <div className={`p-3 rounded-2xl ${hasDetails ? "bg-primary/20 text-primary animate-pulse" : "bg-muted text-muted-foreground/40"}`}>
               <Zap size={20} fill={hasDetails ? "currentColor" : "none"} />
            </div>
            <div className="hidden lg:block">
              <h2 className="text-sm font-black tracking-tighter text-foreground uppercase leading-tight">Deployment Hub</h2>
              <p className="text-[9px] font-bold text-muted-foreground/40 uppercase tracking-widest whitespace-nowrap">
                {hasDetails ? "Pending Staged Changes" : "System Synchronized"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-3 bg-secondary/50 p-1.5 rounded-xl border border-border">
               <label className="flex items-center gap-2 cursor-pointer select-none px-2 group">
                 <div className={`w-7 h-4 rounded-full p-0.5 transition-all ${restartWolf ? "bg-primary" : "bg-muted-foreground/20"}`}>
                    <div className={`w-3 h-3 rounded-full bg-white transition-all transform ${restartWolf ? "translate-x-3" : ""}`} />
                 </div>
                 <input
                   type="checkbox"
                   className="hidden"
                   checked={restartWolf}
                   onChange={(event) => onRestartChange(event.target.checked)}
                 />
                 <span className="text-[9px] font-black text-muted-foreground/60 uppercase tracking-widest">Reboot</span>
               </label>
               <div className="h-3 w-px bg-border" />
               <div className="px-2">
                 <span className="text-[9px] font-black text-primary uppercase tracking-widest opacity-80">{mode}</span>
               </div>
            </div>

            <div className="flex items-center gap-2">
              <button 
                type="button" 
                className="btn-secondary px-5 py-2.5 rounded-xl gap-2 text-[9px]"
                onClick={onValidate}
              >
                <Terminal size={12} />
                <span>Validate</span>
              </button>
              
              <button 
                type="button" 
                className="btn-primary px-7 py-3 rounded-2xl gap-2.5 text-xs shadow-lg shadow-primary/10"
                onClick={onApply}
              >
                <Play size={14} fill="currentColor" />
                <span>Commit</span>
              </button>

              <button 
                type="button" 
                className="p-2 text-muted-foreground/30 hover:text-destructive transition-colors"
                onClick={() => onRollback(applyResult?.backupId)}
              >
                <RotateCcw size={16} />
              </button>
            </div>

            {hasDetails && (
              <>
                <div className="h-6 w-px bg-border mx-2" />
                <button 
                  onClick={() => setShowDetails(!showDetails)}
                  className="flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary rounded-xl hover:bg-primary/20 transition-all"
                >
                  <Settings2 size={14} />
                  <span className="text-[10px] font-black uppercase tracking-widest">{showDetails ? "Hide" : "Report"}</span>
                  {showDetails ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Details Section (Collapsible) */}
        {showDetails && hasDetails && (
          <div className="px-8 pb-8 animate-in slide-in-from-top-4 duration-500 overflow-y-auto max-h-[calc(80vh-100px)]">
            <div className="pt-8 border-t border-border grid grid-cols-1 lg:grid-cols-2 gap-8">
              {validation && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                     <CheckCircle2 size={14} className="text-emerald-500" />
                     <h3 className="text-[10px] font-black uppercase tracking-widest text-emerald-500">Validation Artifact</h3>
                  </div>
                  <StatusMessages messages={validation.messages} />
                  <textarea 
                    className="technical-input w-full p-4 h-[300px] text-[10px] font-mono bg-background/50 rounded-2xl border-border scrollbar-hide focus:ring-0" 
                    value={validation.normalizedToml} 
                    readOnly 
                  />
                </div>
              )}

              {applyResult && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                     <ShieldAlert size={14} className="text-primary" />
                     <h3 className="text-[10px] font-black uppercase tracking-widest text-primary">Deployment Manifest</h3>
                  </div>
                  <StatusMessages messages={applyResult.messages} />
                  <div className="grid grid-cols-1 gap-4">
                    <div className="space-y-2">
                      <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/40 px-1">Source Logic Delta</p>
                      <textarea 
                        className="technical-input w-full p-4 h-[135px] text-[10px] font-mono bg-background/50 rounded-xl border-border scrollbar-hide" 
                        value={applyResult.configDiff} 
                        readOnly 
                      />
                    </div>
                    <div className="space-y-2">
                      <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/40 px-1">Runtime Environment Delta</p>
                      <textarea 
                        className="technical-input w-full p-4 h-[135px] text-[10px] font-mono bg-background/50 rounded-xl border-border scrollbar-hide" 
                        value={applyResult.runtimeDiff} 
                        readOnly 
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
