"use client";

import type { FieldCatalogEntry, RuntimeSnapshot, WolfConfig } from "@/types/wolf";
import { Card } from "@/components/common/card";
import { LabelWithHelp } from "@/components/common/label-with-help";
import { StatusMessages } from "@/components/common/status-messages";
import { findGraphicDeviceByRenderNode, formatGraphicDeviceLabel, formatRenderNodeLabel } from "@/utils/graphics";
import { Container, Cpu, FileCode, Fingerprint, Hash, LayoutDashboard, MonitorCog } from "lucide-react";

function entryFor(catalog: FieldCatalogEntry[], path: string): FieldCatalogEntry | undefined {
  return catalog.find((entry) => entry.path === path);
}

export function OverviewSection({
  config,
  catalog,
  runtime,
  onConfigChange
}: Readonly<{
  config: WolfConfig;
  catalog: FieldCatalogEntry[];
  runtime: RuntimeSnapshot;
  onConfigChange: (nextConfig: WolfConfig) => void;
}>) {
  const activeRenderNode = runtime.availableRenderNodes.find(
    (renderNode) => renderNode.path === runtime.env.WOLF_RENDER_NODE
  );
  const activeEncoderNode = runtime.availableRenderNodes.find(
    (renderNode) => renderNode.path === runtime.env.WOLF_ENCODER_NODE
  );
  const activeGraphicDevice =
    runtime.availableGraphicDevices.find((device) => device.selected) ??
    findGraphicDeviceByRenderNode(runtime.availableGraphicDevices, runtime.env.WOLF_RENDER_NODE);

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
      
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mt-12">
        <div className="glass-panel p-6 rounded-2xl border-primary/10">
          <div className="flex items-center gap-3 mb-3">
            <Container size={18} className="text-primary/70" />
            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/60">Wolf Container</h4>
          </div>
          <p className="text-foreground/90 font-mono text-sm uppercase">
            {runtime.container?.name ?? "Not Detected"}
          </p>
          <p className="mt-2 text-xs text-muted-foreground/80 uppercase tracking-[0.14em]">
            {runtime.container?.status ?? "offline"}
          </p>
        </div>
        <div className="glass-panel p-6 rounded-2xl border-primary/10">
          <div className="flex items-center gap-3 mb-3">
            <FileCode size={18} className="text-primary/70" />
            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/60">Template</h4>
          </div>
          <p className="text-foreground/90 font-mono text-sm uppercase break-all">
            {runtime.template?.path.split("/").pop() ?? "Internal Only"}
          </p>
          <p className="mt-2 text-xs text-muted-foreground/80 uppercase tracking-[0.14em]">
            {runtime.template?.writable ? "read/write access" : "protected source"}
          </p>
        </div>
        <div className="glass-panel p-6 rounded-2xl border-primary/10">
          <div className="flex items-center gap-3 mb-3">
            <Cpu size={18} className="text-primary/70" />
            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/60">Graphic Device</h4>
          </div>
          <p className="text-foreground/90 font-mono text-sm uppercase">
            {activeGraphicDevice ? formatGraphicDeviceLabel(activeGraphicDevice) : "Not Pinned"}
          </p>
          <p className="mt-2 text-xs text-muted-foreground/80 uppercase tracking-[0.14em]">
            {runtime.availableGraphicDevices.length} detected
          </p>
        </div>
        <div className="glass-panel p-6 rounded-2xl border-primary/10">
          <div className="flex items-center gap-3 mb-3">
            <MonitorCog size={18} className="text-primary/70" />
            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/60">Render / Encoder</h4>
          </div>
          <p className="text-foreground/90 font-mono text-sm uppercase">
            {activeRenderNode ? formatRenderNodeLabel(activeRenderNode) : "Default Runtime Node"}
          </p>
          <p className="mt-2 text-xs text-muted-foreground/80 uppercase tracking-[0.14em]">
            {activeEncoderNode ? formatRenderNodeLabel(activeEncoderNode) : "Encoder follows render node"}
          </p>
        </div>
      </div>

      <Card
        title="Detected Graphic Devices"
        description="Live host GPU inventory resolved from render nodes and optional NVIDIA runtime data."
        icon={Cpu}
      >
        <div className="space-y-4 mt-2">
          {runtime.availableGraphicDevices.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/10 bg-background/20 px-5 py-6 text-sm text-muted-foreground">
              No graphic devices were discovered in the current runtime.
            </div>
          ) : (
            runtime.availableGraphicDevices.map((device) => (
              <div
                key={device.id}
                className="rounded-[1.5rem] border border-white/10 bg-background/20 px-5 py-4"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-foreground/90">{formatGraphicDeviceLabel(device)}</p>
                    <p className="mt-1 text-xs uppercase tracking-[0.16em] text-muted-foreground/70">
                      {device.manageable ? "manageable for Docker pinning" : "detected, but not directly manageable"}
                    </p>
                  </div>
                  <div className="text-xs text-muted-foreground/80">
                    {device.renderNodes.map((renderNode) => renderNode.name).join(" • ")}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      {runtime.warnings.length > 0 ? (
        <StatusMessages
          messages={runtime.warnings.map((warning, index) => ({
            path: `overview.runtime.${index + 1}`,
            level: "warning",
            message: warning
          }))}
        />
      ) : null}
    </div>
  );
}
