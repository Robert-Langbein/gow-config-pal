"use client";

import type { PairedClient, WolfConfig } from "@/types/wolf";
import { Card } from "@/components/common/card";
import { LabelWithHelp } from "@/components/common/label-with-help";
import { Smartphone, ShieldCheck, Activity, MousePointer2, Gamepad2, FolderOpen, Fingerprint } from "lucide-react";

const CONTROLLER_OPTIONS = ["AUTO", "XBOX", "PS", "NINTENDO"] as const;

export function PairedClientsSection({
  config,
  onConfigChange
}: Readonly<{
  config: WolfConfig;
  onConfigChange: (nextConfig: WolfConfig) => void;
}>) {
  function updateClient(clientIndex: number, updater: (client: PairedClient) => PairedClient) {
    onConfigChange({
      ...config,
      paired_clients: config.paired_clients.map((client, index) =>
        index === clientIndex ? updater(client) : client
      )
    });
  }

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-3xl font-black tracking-tighter text-foreground/90 uppercase">Paired Devices</h2>
          <p className="text-muted-foreground text-sm max-w-xl">
             Authenticated Moonlight clients authorized for direct hardware access and secure streaming.
          </p>
        </div>
        <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-[0.2em] text-primary bg-primary/5 px-6 py-3 rounded-2xl border border-primary/10 shadow-lg shadow-primary/5">
          <Activity size={16} className="animate-pulse" />
          <span>REAL-TIME SESSION HANDSHAKE ACTIVE</span>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {config.paired_clients.map((client, index) => (
          <div key={`${client.app_state_folder}-${index}`} className="glass-panel p-8 rounded-[2.5rem] group hover:border-primary/40 transition-all duration-700 hover:shadow-primary/5">
            <header className="flex items-start justify-between mb-8">
               <div className="p-4 rounded-[1.5rem] bg-secondary/50 text-primary border border-white/5 shadow-inner group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-500">
                  <Smartphone size={32} />
               </div>
               <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 text-primary border border-primary/10 text-[10px] font-black uppercase tracking-widest">
                  <ShieldCheck size={12} />
                  <span>SECURE</span>
               </div>
            </header>

            <div className="space-y-2 mb-10">
               <h3 className="text-xl font-bold text-foreground/90 truncate group-hover:text-primary transition-colors">Client Session #{index + 1}</h3>
               <div className="flex items-center gap-2">
                 <Fingerprint size={12} className="text-muted-foreground/40" />
                 <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground/40">
                    Persistence Scope: {client.app_state_folder.split("/").pop()}
                 </p>
               </div>
            </div>

            <div className="space-y-6 pt-8 border-t border-white/5">
              <div className="space-y-4">
                 <div className="flex items-center gap-2">
                    <FolderOpen size={14} className="text-primary/60" />
                    <LabelWithHelp label="State Directory" />
                 </div>
                 <input
                   className="technical-input px-4 py-2.5 text-xs rounded-xl w-full bg-secondary/30"
                   value={client.app_state_folder}
                   onChange={(event) =>
                     updateClient(index, (current) => ({
                       ...current,
                       app_state_folder: event.target.value
                     }))
                   }
                 />
              </div>

              <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-3">
                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40">Launch UID</p>
                    <input
                      type="number"
                      className="technical-input px-4 py-2 text-xs rounded-xl w-full bg-secondary/30"
                      value={client.settings?.run_uid ?? 1000}
                      onChange={(event) =>
                        updateClient(index, (current) => ({
                          ...current,
                          settings: {
                            ...current.settings,
                            run_uid: Number(event.target.value)
                          }
                        }))
                      }
                    />
                 </div>
                 <div className="space-y-3">
                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40">Launch GID</p>
                    <input
                      type="number"
                      className="technical-input px-4 py-2 text-xs rounded-xl w-full bg-secondary/30"
                      value={client.settings?.run_gid ?? 1000}
                      onChange={(event) =>
                        updateClient(index, (current) => ({
                          ...current,
                          settings: {
                            ...current.settings,
                            run_gid: Number(event.target.value)
                          }
                        }))
                      }
                    />
                 </div>
              </div>

              <div className="space-y-6 bg-secondary/20 p-5 rounded-2xl border border-white/5">
                 <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                       <MousePointer2 size={14} className="text-primary/60" />
                       <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Acceleration</span>
                    </div>
                    <input
                      type="number"
                      step="0.1"
                      className="technical-input px-3 py-1 text-xs rounded-lg w-16 bg-background text-center focus:ring-0"
                      value={client.settings?.mouse_acceleration ?? 1}
                      onChange={(event) =>
                        updateClient(index, (current) => ({
                          ...current,
                          settings: {
                            ...current.settings,
                            mouse_acceleration: Number(event.target.value)
                          }
                        }))
                      }
                    />
                 </div>
                 <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                       <Gamepad2 size={14} className="text-primary/60" />
                       <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Input Logic</span>
                    </div>
                    <select
                      className="bg-transparent text-[10px] font-bold text-foreground focus:outline-none cursor-pointer"
                      value={client.settings?.controllers_override?.[0] ?? "AUTO"}
                      onChange={(event) =>
                        updateClient(index, (current) => ({
                          ...current,
                          settings: {
                            ...current.settings,
                            controllers_override: [event.target.value as (typeof CONTROLLER_OPTIONS)[number]]
                          }
                        }))
                      }
                    >
                      {CONTROLLER_OPTIONS.map((option) => (
                        <option key={option} value={option} className="bg-card">
                          {option}
                        </option>
                      ))}
                    </select>
                 </div>
              </div>
            </div>
          </div>
        ))}
        {config.paired_clients.length === 0 ? (
          <div className="lg:col-span-3 glass-panel p-12 rounded-[2.5rem] border-white/5 flex flex-col items-center justify-center text-center space-y-4">
             <div className="p-6 rounded-full bg-secondary/50 text-muted-foreground/20">
                <Smartphone size={48} />
             </div>
             <div className="space-y-1">
                <p className="text-lg font-bold text-foreground/40 lowercase italic">listening for secure handshakes...</p>
                <p className="text-xs text-muted-foreground/40 uppercase tracking-widest">no paired clients detected in system core</p>
             </div>
          </div>
        ) : null}
      </div>

      <Card
        title="Handshake Certificates"
        description="Encrypted Moonlight x509 certificates generated by the system. Provided as reference only."
        icon={ShieldCheck}
      >
        <div className="grid grid-cols-1 gap-6 mt-4">
           {config.paired_clients.map((client, index) => (
             <div key={index} className="space-y-3">
                <div className="flex items-center gap-2">
                   <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                   <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Cert Authority • {client.app_state_folder}</p>
                </div>
                <div className="bg-[#050807] p-6 rounded-2xl border border-white/5">
                   <textarea 
                     rows={5} 
                     className="w-full bg-transparent text-primary/60 font-mono text-[10px] leading-relaxed focus:outline-none resize-none scrollbar-hide" 
                     value={client.client_cert} 
                     readOnly 
                   />
                </div>
             </div>
           ))}
        </div>
      </Card>
    </div>
  );
}
