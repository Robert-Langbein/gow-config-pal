"use client";

import type { RuntimeEnvPatch, RuntimeSnapshot, WolfRuntimeEnvKey } from "@/types/wolf";
import { Card } from "@/components/common/card";
import { LabelWithHelp } from "@/components/common/label-with-help";
import { WOLF_RUNTIME_ENV_KEYS } from "@/utils/constants";
import { Cpu, Container, FileCode, AlertCircle, Settings2, Database } from "lucide-react";

export function RuntimeSection({
  runtime,
  patch,
  onPatchChange
}: Readonly<{
  runtime: RuntimeSnapshot;
  patch: RuntimeEnvPatch;
  onPatchChange: (nextPatch: RuntimeEnvPatch) => void;
}>) {
  function updateKey(key: WolfRuntimeEnvKey, value: string) {
    onPatchChange({
      ...patch,
      [key]: value
    });
  }

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
       <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-3xl font-black tracking-tighter text-foreground/90 uppercase">Runtime Architecture</h2>
          <p className="text-muted-foreground text-sm max-w-xl">
            Configure the underlying container environment and Docker template abstractions.
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
         <div className="glass-panel p-8 rounded-[2rem] border border-white/5 flex items-center gap-6">
            <div className={`p-4 rounded-2xl ${runtime.container?.running ? "bg-emerald-500/10 text-emerald-500" : "bg-muted/10 text-muted-foreground"} border border-white/5`}>
               <Container size={32} />
            </div>
            <div>
               <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60 mb-1">Docker Instance</p>
               <h4 className="text-xl font-bold text-foreground/90 truncate max-w-[200px]">
                 {runtime.container?.name ?? "UNREGISTERED"}
               </h4>
               <div className="flex items-center gap-2 mt-2">
                  <div className={`w-2 h-2 rounded-full ${runtime.container?.running ? "bg-emerald-500 animate-pulse" : "bg-muted-foreground/30"}`} />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/40">
                    {runtime.container?.status.toUpperCase() ?? "OFFLINE"}
                  </span>
               </div>
            </div>
         </div>

         <div className="glass-panel p-8 rounded-[2rem] border border-white/5 flex items-center gap-6">
            <div className={`p-4 rounded-2xl ${runtime.template ? "bg-primary/10 text-primary" : "bg-muted/10 text-muted-foreground"} border border-white/5`}>
               <FileCode size={32} />
            </div>
            <div>
               <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60 mb-1">Unraid Template</p>
               <h4 className="text-xl font-bold text-foreground/90 truncate max-w-[200px]">
                 {runtime.template?.path.split("/").pop() ?? "INTERNAL ONLY"}
               </h4>
               <div className="flex items-center gap-2 mt-2">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/40">
                    {runtime.template?.writable ? "READ/WRITE ACCESS" : "PROTECTED SOURCE"}
                  </span>
               </div>
            </div>
         </div>
      </div>

      <Card
        title="Environment Variables"
        description="Core technical keys passed to the Wolf process. Values here represent draft overrides."
        icon={Settings2}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-y-10 gap-x-12 p-6">
          {WOLF_RUNTIME_ENV_KEYS.map((key) => (
            <div key={key} className="space-y-4 group">
               <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-1 h-1 rounded-full bg-primary/40 group-focus-within:bg-primary transition-colors" />
                    <LabelWithHelp label={key} description={`Internal identifier: ${key}. Redefines the standard Wolf environment behavior.`} />
                  </div>
                  {patch[key] !== undefined && (
                    <span className="text-[9px] font-black bg-primary/10 text-primary px-2 py-0.5 rounded-full border border-primary/10">MODIFIED</span>
                  )}
               </div>
              {key === "WOLF_RENDER_NODE" || key === "WOLF_ENCODER_NODE" ? (
                <div className="relative">
                  <Database size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground/40" />
                  <select
                    className="technical-input pl-11 pr-4 py-3 rounded-xl w-full bg-secondary/30 appearance-none cursor-pointer"
                    value={patch[key] ?? runtime.env[key] ?? ""}
                    onChange={(event) => updateKey(key, event.target.value)}
                  >
                    <option value="" className="bg-card">System Default Controller</option>
                    {runtime.availableRenderNodes.map((node) => (
                      <option key={node.path} value={node.path} className="bg-card">
                        {node.vendorName} • {node.path}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="relative">
                  <Cpu size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground/40" />
                  <input
                    className="technical-input pl-11 pr-4 py-3 rounded-xl w-full bg-secondary/30"
                    value={patch[key] ?? runtime.env[key] ?? ""}
                    onChange={(event) => updateKey(key, event.target.value)}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>

      {runtime.warnings.length > 0 ? (
        <div className="space-y-4">
           <div className="flex items-center gap-2 px-1">
              <AlertCircle size={16} className="text-amber-500" />
              <h3 className="text-xs font-black uppercase tracking-widest text-amber-500/80">System Anomalies Detected</h3>
           </div>
           <div className="grid grid-cols-1 gap-3">
              {runtime.warnings.map((warning, i) => (
                <div key={i} className="flex items-start gap-4 p-5 bg-amber-500/5 rounded-2xl border border-amber-500/10 text-sm text-amber-200/70 leading-relaxed">
                   <div className="mt-1 w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0" />
                   {warning}
                </div>
              ))}
           </div>
        </div>
      ) : null}
    </div>
  );
}
