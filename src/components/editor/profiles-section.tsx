"use client";

import type { BaseApp, FieldCatalogEntry, Profile, RenderNodeInfo, WolfConfig } from "@/types/wolf";
import { Card } from "@/components/common/card";
import { LabelWithHelp } from "@/components/common/label-with-help";
import { PathPicker } from "@/components/editor/path-picker";
import { UserCheck, Plus, Trash2, Box, Cpu, Settings2, Globe, ChevronRight } from "lucide-react";
import { useState } from "react";

function getCatalogEntry(catalog: FieldCatalogEntry[], path: string): FieldCatalogEntry | undefined {
  return catalog.find((entry) => entry.path === path);
}

function createDockerApp(): BaseApp {
  return {
    title: "New App",
    start_virtual_compositor: true,
    start_audio_server: true,
    runner: {
      type: "docker",
      name: "WolfApp",
      image: "ghcr.io/games-on-whales/wolf-ui:main",
      mounts: [],
      env: [],
      devices: [],
      ports: []
    }
  };
}

function AppInstance({
  app,
  appIndex,
  profileId,
  catalog,
  renderNodes,
  onUpdate,
  onRemove
}: {
  app: BaseApp;
  appIndex: number;
  profileId: string;
  catalog: FieldCatalogEntry[];
  renderNodes: RenderNodeInfo[];
  onUpdate: (updater: (currentApp: BaseApp) => BaseApp) => void;
  onRemove: () => void;
}) {
  const [isCollapsed, setIsCollapsed] = useState(true);

  return (
    <div className={`bg-card rounded-[2rem] border border-border hover:border-primary/20 transition-all duration-500 shadow-sm overflow-hidden ${isCollapsed ? "hover:bg-muted/10" : "p-8"}`}>
      <header className={`flex items-center justify-between transition-all ${isCollapsed ? "p-6 cursor-pointer" : "mb-8 pb-6 border-b border-border"}`} onClick={() => setIsCollapsed(!isCollapsed)}>
        <div className="flex items-center gap-4">
          <div className={`flex-shrink-0 flex items-center justify-center overflow-hidden transition-all ${isCollapsed ? "w-10 h-10 rounded-xl bg-secondary/50" : "w-16 h-16 rounded-[1.5rem] bg-secondary border border-border shadow-inner"}`}>
            {app.icon_png_path ? (
              <img 
                src={app.icon_png_path.startsWith("http") ? app.icon_png_path : `/api/fs/file?path=${encodeURIComponent(app.icon_png_path)}`} 
                alt={app.title} 
                className="w-full h-full object-cover" 
              />
            ) : (
              <Cpu size={isCollapsed ? 18 : 28} />
            )}
          </div>
          <div>
             <h4 className={`font-black text-foreground/90 uppercase truncate transition-all ${isCollapsed ? "text-sm tracking-tight" : "text-xl"}`}>{app.title}</h4>
             <p className={`font-bold tracking-[0.2em] text-muted-foreground/40 uppercase transition-all ${isCollapsed ? "text-[8px] mt-0.5" : "text-[10px] mt-1"}`}>
               {app.runner.type} Orchestration • Instance #{appIndex + 1}
             </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="p-2.5 text-muted-foreground/40 hover:text-destructive hover:bg-destructive/10 rounded-xl transition-all"
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
          >
            <Trash2 size={isCollapsed ? 16 : 20} />
          </button>
          <div className={`p-2 rounded-xl bg-muted/50 text-muted-foreground/40 transition-transform duration-300 ${isCollapsed ? "" : "rotate-90"}`}>
            <ChevronRight size={16} />
          </div>
        </div>
      </header>

      {!isCollapsed && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 animate-in fade-in slide-in-from-top-4 duration-500">
          <div className="space-y-8">
            <div className="space-y-3 text-sm">
               <div className="flex items-center gap-2 mb-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                  <LabelWithHelp
                    label="Instance Name"
                    description={catalog.find((entry) => entry.path === "profiles[].apps[].title")?.description}
                  />
               </div>
               <input
                 className="technical-input px-4 py-3 rounded-xl w-full"
                 value={app.title}
                 onChange={(event) => onUpdate((current) => ({ ...current, title: event.target.value }))}
               />
            </div>

            <PathPicker
              label="App Visual Assets"
              description={catalog.find((entry) => entry.path === "profiles[].apps[].icon_png_path")?.description}
              value={app.icon_png_path ?? ""}
              onChange={(nextValue) => onUpdate((current) => ({ ...current, icon_png_path: nextValue }))}
            />

            <div className="grid grid-cols-2 gap-6">
               <div className="space-y-4">
                  <div className="flex items-center gap-2">
                     <Settings2 size={14} className="text-primary/60" />
                     <LabelWithHelp label="Engine Type" />
                  </div>
                  <select
                    className="technical-input px-4 py-3 rounded-xl w-full bg-secondary/50"
                    value={app.runner.type}
                    onChange={(event) =>
                      onUpdate((current) => 
                        event.target.value === "process"
                          ? { ...current, runner: { type: "process", run_cmd: "" } }
                          : { ...current, runner: { 
                              type: "docker", 
                              name: "WolfApp", 
                              image: "ghcr.io/games-on-whales/wolf-ui:main",
                              mounts: [], env: [], devices: [], ports: [] 
                            } }
                      )
                    }
                  >
                    <option value="docker">Docker Hub</option>
                    <option value="process">Host Process</option>
                  </select>
               </div>
               <div className="space-y-4">
                  <div className="flex items-center gap-2">
                     <Globe size={14} className="text-primary/60" />
                     <LabelWithHelp label="Render Node" />
                  </div>
                  <select
                    className="technical-input px-4 py-3 rounded-xl w-full bg-secondary/50"
                    value={app.render_node ?? ""}
                    onChange={(event) => onUpdate((current) => ({ ...current, render_node: event.target.value || undefined }))}
                  >
                    <option value="">Default Controller</option>
                    {renderNodes.map((node) => (
                      <option key={node.path} value={node.path}>
                        {node.vendorName} • {node.path.split("/").pop()}
                      </option>
                    ))}
                  </select>
               </div>
            </div>
          </div>

          <div className="space-y-8 bg-secondary/20 p-8 rounded-[1.5rem] border border-white/5">
             <div className="space-y-6">
                <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/60">Execution Framework</h5>
                <div className="space-y-4">
                  <label className="flex items-center gap-3 cursor-pointer group">
                    <div className={`w-10 h-6 rounded-full p-1 transition-all ${app.start_virtual_compositor ? "bg-primary" : "bg-white/10"}`}>
                       <div className={`w-4 h-4 rounded-full bg-white transition-all transform ${app.start_virtual_compositor ? "translate-x-4" : ""}`} />
                    </div>
                    <input
                      type="checkbox"
                      className="hidden"
                      checked={app.start_virtual_compositor ?? false}
                      onChange={(event) => onUpdate((current) => ({ ...current, start_virtual_compositor: event.target.checked }))}
                    />
                    <span className="text-sm font-medium text-foreground/70 group-hover:text-foreground transition-colors">Virtual Compositor</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer group">
                    <div className={`w-10 h-6 rounded-full p-1 transition-all ${app.start_audio_server ? "bg-primary" : "bg-white/10"}`}>
                       <div className={`w-4 h-4 rounded-full bg-white transition-all transform ${app.start_audio_server ? "translate-x-4" : ""}`} />
                    </div>
                    <input
                      type="checkbox"
                      className="hidden"
                      checked={app.start_audio_server ?? false}
                      onChange={(event) => onUpdate((current) => ({ ...current, start_audio_server: event.target.checked }))}
                    />
                    <span className="text-sm font-medium text-foreground/70 group-hover:text-foreground transition-colors">Audio Server (Pulse/Pipe)</span>
                  </label>
                </div>
             </div>

             {app.runner.type === "docker" ? (
               <div className="space-y-6">
                  <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/60">Runner Parameters</h5>
                  <div className="space-y-4">
                    <div className="space-y-2">
                       <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">Container Name</p>
                       <input
                         className="technical-input px-4 py-2 text-sm rounded-xl w-full"
                         value={app.runner.name}
                         onChange={(event) => onUpdate((current) => ({
                           ...current,
                           runner: { ...current.runner as any, name: event.target.value }
                         }))}
                       />
                    </div>
                    <div className="space-y-2">
                       <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">Registry Image</p>
                       <input
                         className="technical-input px-4 py-2 text-sm rounded-xl w-full"
                         value={app.runner.image}
                         onChange={(event) => onUpdate((current) => ({
                           ...current,
                           runner: { ...current.runner as any, image: event.target.value }
                         }))}
                       />
                    </div>
                    <div className="space-y-2">
                       <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">Environment (KEY=VAL)</p>
                       <textarea
                         className="technical-input px-4 py-3 text-sm rounded-xl w-full h-32 font-mono scrollbar-hide"
                         value={app.runner.env.join("\n")}
                         onChange={(event) => onUpdate((current) => ({
                           ...current,
                           runner: { ...current.runner as any, env: event.target.value.split("\n").filter(Boolean) }
                         }))}
                       />
                    </div>
                  </div>
               </div>
             ) : (
               <div className="space-y-6">
                  <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/60">Execution Terminal</h5>
                  <div className="space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">Binary/Shell Command</p>
                    <textarea
                      className="technical-input px-4 py-3 text-sm rounded-xl w-full h-40 font-mono text-primary bg-[#050807]"
                      value={app.runner.run_cmd}
                      onChange={(event) => onUpdate((current) => ({
                        ...current,
                        runner: { ...current.runner as any, run_cmd: event.target.value }
                      }))}
                    />
                  </div>
               </div>
             )}
          </div>
        </div>
      )}
    </div>
  );
}

export function ProfilesSection({
  config,
  catalog,
  renderNodes,
  onConfigChange
}: Readonly<{
  config: WolfConfig;
  catalog: FieldCatalogEntry[];
  renderNodes: RenderNodeInfo[];
  onConfigChange: (nextConfig: WolfConfig) => void;
}>) {
  function updateProfile(profileIndex: number, updater: (profile: Profile) => Profile) {
    const profiles = config.profiles.map((profile, index) =>
      index === profileIndex ? updater(profile) : profile
    );
    onConfigChange({ ...config, profiles });
  }

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-3xl font-black tracking-tighter text-foreground/90 uppercase">Identity & Apps</h2>
          <p className="text-muted-foreground text-sm max-w-xl">
            Orchestrate workstation profiles and their associated containerized application ecosystems.
          </p>
        </div>
        <button
          type="button"
          className="flex items-center gap-2.5 px-6 py-3 bg-primary text-primary-foreground rounded-2xl text-sm font-black shadow-xl shadow-primary/20 hover:scale-105 active:scale-95 transition-all"
          onClick={() =>
            onConfigChange({
              ...config,
              profiles: [
                ...config.profiles,
                {
                  id: `profile-${config.profiles.length + 1}`,
                  name: `Profile ${config.profiles.length + 1}`,
                  apps: []
                }
              ]
            })
          }
        >
          <Plus size={20} strokeWidth={3} />
          <span>INITIALIZE PROFILE</span>
        </button>
      </header>

      <div className="space-y-16">
        {config.profiles.map((profile, profileIndex) => (
          <section key={profile.id} className="relative">
             <Card
              title={profile.name || profile.id}
              description={`Secure workstation profile managing ${profile.apps.length} application runners.`}
              icon={UserCheck}
              image={profile.icon_png_path}
              actions={
                <button
                  type="button"
                  className="p-2.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-xl transition-all"
                  onClick={() =>
                    onConfigChange({
                      ...config,
                      profiles: config.profiles.filter((_, index) => index !== profileIndex)
                    })
                  }
                >
                  <Trash2 size={20} />
                </button>
              }
            >
              <div className="space-y-8 mt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 p-6 bg-secondary/30 rounded-2xl border border-white/5">
                  <div className="space-y-3">
                    <LabelWithHelp
                      label="Profile ID"
                      description={getCatalogEntry(catalog, "profiles[].id")?.description}
                    />
                    <input
                      className="technical-input px-4 py-3 rounded-xl w-full"
                      value={profile.id}
                      onChange={(event) =>
                        updateProfile(profileIndex, (current) => ({
                          ...current,
                          id: event.target.value
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-3">
                    <LabelWithHelp
                      label="Visual Name"
                      description={getCatalogEntry(catalog, "profiles[].name")?.description}
                    />
                    <input
                      className="technical-input px-4 py-3 rounded-xl w-full"
                      value={profile.name ?? ""}
                      onChange={(event) =>
                        updateProfile(profileIndex, (current) => ({
                          ...current,
                          name: event.target.value
                        }))
                      }
                    />
                  </div>
                  <div className="lg:col-span-1">
                    <PathPicker
                      label="Icon Resource"
                      description={getCatalogEntry(catalog, "profiles[].icon_png_path")?.description}
                      value={profile.icon_png_path ?? ""}
                      onChange={(nextValue) =>
                        updateProfile(profileIndex, (current) => ({
                          ...current,
                          icon_png_path: nextValue
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="space-y-8">
                  <div className="flex items-center justify-between border-b border-white/5 pb-4">
                    <div className="flex items-center gap-3">
                      <Box size={18} className="text-primary" />
                      <h3 className="text-lg font-bold tracking-tight text-foreground/80 uppercase">Application Stacks</h3>
                    </div>
                    <button
                      type="button"
                      className="flex items-center gap-2 px-4 py-2 bg-secondary text-foreground text-xs font-bold rounded-xl border border-white/10 hover:bg-white/5 transition-colors"
                      onClick={() =>
                        updateProfile(profileIndex, (current) => ({
                          ...current,
                          apps: [...current.apps, createDockerApp()]
                        }))
                      }
                    >
                      <Plus size={14} strokeWidth={3} />
                      <span>DEPLOY APP</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-8">
                    {profile.apps.map((app, appIndex) => (
                      <AppInstance
                        key={`${profile.id}-${app.title}-${appIndex}`}
                        app={app}
                        appIndex={appIndex}
                        profileId={profile.id}
                        catalog={catalog}
                        renderNodes={renderNodes}
                        onRemove={() =>
                          updateProfile(profileIndex, (current) => ({
                            ...current,
                            apps: current.apps.filter((_, index) => index !== appIndex)
                          }))
                        }
                        onUpdate={(updater) =>
                          updateProfile(profileIndex, (current) => ({
                            ...current,
                            apps: current.apps.map((currentApp, index) =>
                              index === appIndex ? updater(currentApp) : currentApp
                            )
                          }))
                        }
                      />
                    ))}
                  </div>
                </div>
              </div>
            </Card>
          </section>
        ))}
      </div>
    </div>
  );
}
