"use client";

import type { WolfConfig } from "@/types/wolf";
import { Card } from "@/components/common/card";
import { LabelWithHelp } from "@/components/common/label-with-help";
import { Code2, Terminal, Zap } from "lucide-react";

export function AdvancedSection({
  config,
  rawToml,
  onConfigChange,
  onRawTomlChange
}: Readonly<{
  config: WolfConfig;
  rawToml: string;
  onConfigChange: (nextConfig: WolfConfig) => void;
  onRawTomlChange: (nextToml: string) => void;
}>) {
  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <Card
        title="GStreamer Core"
        description="Directly edit the high-signal GStreamer defaults. Modifications here affect all stream negotiations."
        icon={Zap}
      >
        <div className="grid grid-cols-1 gap-8 mt-4">
          <div className="space-y-4">
            <LabelWithHelp label="Video Source Template" description="Base video source pipeline for GStreamer." />
            <textarea
              className="technical-input p-6 rounded-2xl w-full h-40 font-mono text-sm leading-relaxed"
              value={config.gstreamer.video.default_source}
              onChange={(event) =>
                onConfigChange({
                  ...config,
                  gstreamer: {
                    ...config.gstreamer,
                    video: {
                      ...config.gstreamer.video,
                      default_source: event.target.value
                    }
                  }
                })
              }
            />
          </div>
          <div className="space-y-4">
            <LabelWithHelp label="Audio Source Template" description="Base audio source pipeline for GStreamer." />
            <textarea
              className="technical-input p-6 rounded-2xl w-full h-40 font-mono text-sm leading-relaxed"
              value={config.gstreamer.audio.default_source}
              onChange={(event) =>
                onConfigChange({
                  ...config,
                  gstreamer: {
                    ...config.gstreamer,
                    audio: {
                      ...config.gstreamer.audio,
                      default_source: event.target.value
                    }
                  }
                })
              }
            />
          </div>
        </div>
      </Card>

      <Card
        title="Raw Schema Editor"
        description="Expert mode. Direct TOML manipulation with server-side schema validation."
        icon={Code2}
      >
        <div className="rounded-2xl overflow-hidden border border-white/5 bg-[#0a0f0d] shadow-2xl mt-4">
          <div className="bg-secondary/50 px-4 py-3 flex items-center justify-between border-b border-white/5">
            <div className="flex items-center gap-2">
              <Terminal size={14} className="text-primary" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">config.toml</span>
            </div>
            <div className="flex gap-1.5 grayscale opacity-40">
              <div className="w-2 h-2 rounded-full bg-red-500" />
              <div className="w-2 h-2 rounded-full bg-amber-500" />
              <div className="w-2 h-2 rounded-full bg-primary" />
            </div>
          </div>
          <textarea 
            rows={22} 
            className="w-full bg-transparent p-8 text-primary font-mono text-sm leading-relaxed focus:outline-none resize-none selection:bg-primary/20" 
            value={rawToml} 
            onChange={(event) => onRawTomlChange(event.target.value)}
            spellCheck={false}
          />
        </div>
      </Card>
    </div>
  );
}
