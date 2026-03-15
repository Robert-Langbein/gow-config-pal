"use client";

import type { FieldCatalogEntry, WolfConfig } from "@/types/wolf";
import { Card } from "@/components/common/card";
import { LabelWithHelp } from "@/components/common/label-with-help";
import { Cpu, Fingerprint, Hash, LayoutDashboard } from "lucide-react";

function entryFor(catalog: FieldCatalogEntry[], path: string): FieldCatalogEntry | undefined {
  return catalog.find((entry) => entry.path === path);
}

export function OverviewSection({
  config,
  catalog,
  onConfigChange
}: Readonly<{
  config: WolfConfig;
  catalog: FieldCatalogEntry[];
  onConfigChange: (nextConfig: WolfConfig) => void;
}>) {
  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <Card
        title="Host Overview"
        description="Core Wolf identity and environment configuration. Technical identifiers are read-only for system stability."
        icon={LayoutDashboard}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-4">
          <div className="space-y-3">
            <div className="flex items-start gap-2">
              <Cpu size={14} className="text-primary/60 mt-0.5" />
              <LabelWithHelp
                label="Hostname"
                description={entryFor(catalog, "hostname")?.description}
              />
            </div>
            <input
              className="technical-input px-4 py-3 rounded-xl w-full"
              value={config.hostname}
              onChange={(event) =>
                onConfigChange({
                  ...config,
                  hostname: event.target.value
                })
              }
            />
          </div>

          <div className="space-y-3 opacity-80">
            <div className="flex items-start gap-2">
              <Fingerprint size={14} className="text-primary/40 mt-0.5" />
              <LabelWithHelp label="UUID" description={entryFor(catalog, "uuid")?.description} />
            </div>
            <input 
              className="technical-input px-4 py-3 rounded-xl w-full bg-secondary/30" 
              value={config.uuid} 
              readOnly 
            />
          </div>

          <div className="space-y-3 opacity-80">
            <div className="flex items-start gap-2">
              <Hash size={14} className="text-primary/40 mt-0.5" />
              <LabelWithHelp
                label="Version"
                description={entryFor(catalog, "config_version")?.description}
              />
            </div>
            <input 
              className="technical-input px-4 py-3 rounded-xl w-full bg-secondary/30" 
              value={String(config.config_version)} 
              readOnly 
            />
          </div>
        </div>
      </Card>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
        <div className="glass-panel p-6 rounded-2xl border-primary/10">
          <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/60 mb-2">Engine System</h4>
          <p className="text-foreground/90 font-mono text-sm uppercase">GStreamer Core</p>
        </div>
        <div className="glass-panel p-6 rounded-2xl border-primary/10">
          <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/60 mb-2">Environment</h4>
          <p className="text-foreground/90 font-mono text-sm uppercase">Unraid Node</p>
        </div>
        <div className="glass-panel p-6 rounded-2xl border-primary/10">
          <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/60 mb-2">Capabilities</h4>
          <p className="text-foreground/90 font-mono text-sm uppercase">HEVC • AV1 • HDR10</p>
        </div>
      </div>
    </div>
  );
}
