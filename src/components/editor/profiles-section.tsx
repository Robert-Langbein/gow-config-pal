"use client";

import type {
  BaseApp,
  DockerRunner,
  FieldCatalogEntry,
  GraphicDeviceInfo,
  ProcessRunner,
  Profile,
  RenderNodeInfo,
  WolfConfig
} from "@/types/wolf";
import { AppEnvEditor } from "@/components/editor/app-env-editor";
import { Card } from "@/components/common/card";
import { LabelWithHelp } from "@/components/common/label-with-help";
import { ToggleSwitch } from "@/components/common/toggle-switch";
import { PathPicker } from "@/components/editor/path-picker";
import { UserCheck, Plus, Trash2, Box, Cpu, Settings2, Globe, ChevronRight } from "lucide-react";
import { useState } from "react";
import { patchDockerRunnerGraphicDevice, getDockerRunnerGraphicDeviceId, parseDockerBaseCreateJson } from "@/utils/docker-runner";
import { findGraphicDeviceById, formatGraphicDeviceLabel, formatRenderNodeLabel } from "@/utils/graphics";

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

function updateDockerRunner(app: BaseApp, updater: (runner: DockerRunner) => DockerRunner): BaseApp {
  if (app.runner.type !== "docker") {
    return app;
  }

  return {
    ...app,
    runner: updater(app.runner)
  };
}

function updateProcessRunner(app: BaseApp, updater: (runner: ProcessRunner) => ProcessRunner): BaseApp {
  if (app.runner.type !== "process") {
    return app;
  }

  return {
    ...app,
    runner: updater(app.runner)
  };
}

function AppInstance({
  app,
  appIndex,
  catalog,
  renderNodes,
  graphicDevices,
  onUpdate,
  onRemove
}: {
  app: BaseApp;
  appIndex: number;
  catalog: FieldCatalogEntry[];
  renderNodes: RenderNodeInfo[];
  graphicDevices: GraphicDeviceInfo[];
  onUpdate: (updater: (currentApp: BaseApp) => BaseApp) => void;
  onRemove: () => void;
}) {
  const [isCollapsed, setIsCollapsed] = useState(true);
  const selectedGraphicDeviceId =
    app.runner.type === "docker" ? getDockerRunnerGraphicDeviceId(app.runner) : undefined;
  const selectedGraphicDevice =
    app.runner.type === "docker"
      ? findGraphicDeviceById(graphicDevices, selectedGraphicDeviceId)
      : undefined;
  const manageableGraphicDevices = graphicDevices.filter((device) => device.manageable);
  const baseCreateJsonState =
    app.runner.type === "docker" ? parseDockerBaseCreateJson(app.runner.base_create_json) : { value: undefined };
  const graphicDeviceDisabledReason =
    app.runner.type !== "docker"
      ? "Graphic Device is only available for Docker apps."
      : baseCreateJsonState.error
        ? "Graphic Device is locked until base_create_json contains valid JSON."
        : manageableGraphicDevices.length === 0
          ? "No manageable NVIDIA GPUs were discovered on this host."
          : undefined;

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
               <div className="flex items-start gap-2 mb-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2" />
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

            <div className="p-6 rounded-[1.5rem] bg-secondary/10 border border-white/5 space-y-6">
               <div className="flex items-center gap-2">
                  <div className="w-1 h-1 rounded-full bg-primary" />
                  <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/60">Hardware Configuration</h5>
               </div>
               
               <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                  <div className="space-y-3">
                     <div className="flex items-center gap-2">
                        <Settings2 size={13} className="text-muted-foreground/40" />
                        <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Engine Type</p>
                     </div>
                     <select
                       className="technical-input px-4 py-3 rounded-xl w-full bg-secondary/30 text-sm"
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
                       <option value="docker">Docker Orchestration</option>
                       <option value="process">Host Process</option>
                     </select>
                     <p className="text-[10px] leading-relaxed text-muted-foreground/30 font-medium px-1">
                        How Wolf launches this application instance.
                     </p>
                  </div>

                  <div className="space-y-3">
                     <div className="flex items-center gap-2">
                        <Globe size={13} className="text-muted-foreground/40" />
                        <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Render Node</p>
                     </div>
                     <select
                       className="technical-input px-4 py-3 rounded-xl w-full bg-secondary/30 text-sm"
                       value={app.render_node ?? ""}
                       onChange={(event) => onUpdate((current) => ({ ...current, render_node: event.target.value || undefined }))}
                     >
                       <option value="">Default Controller</option>
                       {renderNodes.map((node) => (
                         <option key={node.path} value={node.path}>
                           {formatRenderNodeLabel(node)}
                         </option>
                       ))}
                     </select>
                     <p className="text-[10px] leading-relaxed text-muted-foreground/30 font-medium px-1">
                        Optional override for the display render node.
                     </p>
                  </div>

                  <div className="space-y-3">
                     <div className="flex items-center gap-2">
                        <Cpu size={13} className="text-muted-foreground/40" />
                        <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Graphic Device</p>
                     </div>
                     <select
                       className="technical-input px-4 py-3 rounded-xl w-full bg-secondary/30 text-sm"
                       value={selectedGraphicDevice?.id ?? selectedGraphicDeviceId ?? ""}
                       disabled={Boolean(graphicDeviceDisabledReason)}
                       onChange={(event) =>
                         onUpdate((current) =>
                           updateDockerRunner(current, (runner) =>
                             patchDockerRunnerGraphicDevice(
                               runner,
                               findGraphicDeviceById(graphicDevices, event.target.value)
                             )
                           )
                         )
                       }
                     >
                       <option value="">No dedicated GPU pinning</option>
                       {selectedGraphicDeviceId && !selectedGraphicDevice ? (
                         <option value={selectedGraphicDeviceId}>
                           Unavailable: {selectedGraphicDeviceId}
                         </option>
                       ) : null}
                       {manageableGraphicDevices.map((device) => (
                         <option key={device.id} value={device.id}>
                           {formatGraphicDeviceLabel(device)}
                         </option>
                       ))}
                     </select>
                     {graphicDeviceDisabledReason ? (
                        <p className="text-[9px] leading-relaxed text-amber-500/60 font-medium px-1 italic">
                           {graphicDeviceDisabledReason}
                        </p>
                     ) : (
                        <p className="text-[10px] leading-relaxed text-muted-foreground/30 font-medium px-1">
                           Pin instance to a concrete hardware GPU.
                        </p>
                     )}
                  </div>
               </div>
            </div>
          </div>

          <div className="space-y-8 bg-secondary/20 p-8 rounded-[1.5rem] border border-white/5">
             <div className="space-y-6">
                <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/60">Execution Framework</h5>
                <div className="space-y-4 flex flex-col">
                  <ToggleSwitch
                    checked={app.start_virtual_compositor ?? false}
                    onChange={(nextValue) => onUpdate((current) => ({ ...current, start_virtual_compositor: nextValue }))}
                    label="Virtual Compositor"
                  />
                  <ToggleSwitch
                    checked={app.start_audio_server ?? false}
                    onChange={(nextValue) => onUpdate((current) => ({ ...current, start_audio_server: nextValue }))}
                    label="Audio Server (Pulse/Pipe)"
                  />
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
                         onChange={(event) =>
                           onUpdate((current) =>
                             updateDockerRunner(current, (runner) => ({
                               ...runner,
                               name: event.target.value
                             }))
                           )
                         }
                       />
                    </div>
                    <div className="space-y-2">
                       <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">Registry Image</p>
                       <input
                         className="technical-input px-4 py-2 text-sm rounded-xl w-full"
                         value={app.runner.image}
                         onChange={(event) =>
                           onUpdate((current) =>
                             updateDockerRunner(current, (runner) => ({
                               ...runner,
                               image: event.target.value
                             }))
                           )
                         }
                       />
                    </div>
                    <AppEnvEditor
                      runner={app.runner}
                      onRunnerChange={(nextRunner) =>
                        onUpdate((current) =>
                          updateDockerRunner(current, () => nextRunner)
                        )
                      }
                    />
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
                      onChange={(event) =>
                        onUpdate((current) =>
                          updateProcessRunner(current, (runner) => ({
                            ...runner,
                            run_cmd: event.target.value
                          }))
                        )
                      }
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
  graphicDevices,
  onConfigChange
}: Readonly<{
  config: WolfConfig;
  catalog: FieldCatalogEntry[];
  renderNodes: RenderNodeInfo[];
  graphicDevices: GraphicDeviceInfo[];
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
                        catalog={catalog}
                        renderNodes={renderNodes}
                        graphicDevices={graphicDevices}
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
