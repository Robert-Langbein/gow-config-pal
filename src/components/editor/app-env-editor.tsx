"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Pencil, Plus, ShieldCheck, Trash2, WandSparkles } from "lucide-react";

import type { AppEnvFieldDefinition, DockerRunner, ParsedDockerEnvEntry } from "@/types/wolf";
import { LabelWithHelp } from "@/components/common/label-with-help";
import { Modal } from "@/components/common/modal";
import {
  appendDockerEnvEntry,
  getAppEnvFieldDefinition,
  getAvailableAppEnvDefinitions,
  hasDockerEnvKey,
  parseDockerEnv,
  removeDockerEnvEntry,
  replaceDockerEnvEntry
} from "@/utils/app-env";

type EnvModalState =
  | {
      kind: "preset";
      definitionKey: string;
      value: string;
      error: string | null;
    }
  | {
      kind: "custom";
      key: string;
      value: string;
      error: string | null;
    }
  | {
      kind: "edit";
      index: number;
      key: string;
      value: string;
      malformed: boolean;
      error: string | null;
    };

function previewValue(value: string): string {
  const compactValue = value.replace(/\s+/g, " ").trim();
  if (compactValue.length === 0) {
    return "<empty>";
  }

  return compactValue.length > 72 ? `${compactValue.slice(0, 69)}...` : compactValue;
}

function modalValueInput({
  definition,
  value,
  onChange
}: {
  definition?: AppEnvFieldDefinition;
  value: string;
  onChange: (nextValue: string) => void;
}) {
  if (definition?.input === "select" && definition.options) {
    return (
      <select
        className="technical-input px-4 py-3 rounded-xl w-full bg-background/70"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {definition.options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  }

  if (definition?.input === "textarea") {
    return (
      <textarea
        className="technical-input px-4 py-3 rounded-xl w-full h-32 font-mono text-sm bg-background/70"
        value={value}
        placeholder={definition.placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    );
  }

  return (
    <input
      className="technical-input px-4 py-3 rounded-xl w-full bg-background/70"
      value={value}
      placeholder={definition?.placeholder ?? "Value"}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

export function AppEnvEditor({
  runner,
  onRunnerChange
}: Readonly<{
  runner: DockerRunner;
  onRunnerChange: (nextRunner: DockerRunner) => void;
}>) {
  const [selectedPresetKey, setSelectedPresetKey] = useState("");
  const [modalState, setModalState] = useState<EnvModalState | null>(null);
  const [isManagerOpen, setIsManagerOpen] = useState(false);

  const parsedEnv = parseDockerEnv(runner.env, runner.image);
  const managedEntries = parsedEnv.entries.filter((entry) => entry.definition?.managedBy === "graphic-device");
  const editableEntries = parsedEnv.entries.filter((entry) => entry.definition?.managedBy !== "graphic-device");
  const activeKeys = new Set(parsedEnv.entries.map((entry) => entry.key).filter((key): key is string => Boolean(key)));
  const presetDefinitions = getAvailableAppEnvDefinitions("docker", runner.image).filter(
    (definition) => definition.managedBy !== "graphic-device" && !activeKeys.has(definition.key)
  );
  const fallbackPresetKey = presetDefinitions[0]?.key ?? "";
  const activePresetKey = presetDefinitions.some((definition) => definition.key === selectedPresetKey)
    ? selectedPresetKey
    : fallbackPresetKey;

  const activeModalDefinition = useMemo(() => {
    if (!modalState) {
      return undefined;
    }

    if (modalState.kind === "preset") {
      return presetDefinitions.find((definition) => definition.key === modalState.definitionKey)
        ?? getAppEnvFieldDefinition(modalState.definitionKey, "docker", runner.image);
    }

    return getAppEnvFieldDefinition(modalState.key, "docker", runner.image);
  }, [modalState, presetDefinitions, runner.image]);

  function openPresetModal() {
    if (!activePresetKey) {
      return;
    }

    const definition = presetDefinitions.find((entry) => entry.key === activePresetKey);
    setModalState({
      kind: "preset",
      definitionKey: activePresetKey,
      value: definition?.defaultValue ?? "",
      error: null
    });
  }

  function openCustomModal() {
    setModalState({
      kind: "custom",
      key: "",
      value: "",
      error: null
    });
  }

  function openEditModal(entry: ParsedDockerEnvEntry) {
    setModalState({
      kind: "edit",
      index: entry.index,
      key: entry.key ?? "",
      value: entry.value,
      malformed: entry.malformed,
      error: null
    });
  }

  function updateModalState(nextState: EnvModalState) {
    setModalState(nextState);
  }

  function setModalError(error: string) {
    if (!modalState) {
      return;
    }

    updateModalState({
      ...modalState,
      error
    });
  }

  function persistModal() {
    if (!modalState) {
      return;
    }

    if (modalState.kind === "preset") {
      const definition = getAppEnvFieldDefinition(modalState.definitionKey, "docker", runner.image);
      if (!definition) {
        setModalError("The selected preset is no longer available.");
        return;
      }

      onRunnerChange({
        ...runner,
        env: appendDockerEnvEntry(runner.env, definition.key, modalState.value)
      });
      setModalState(null);
      return;
    }

    const sanitizedKey = modalState.key.replaceAll("=", "").trim();
    if (sanitizedKey.length === 0) {
      setModalError("Environment keys need a non-empty key name.");
      return;
    }

    if (
      parsedEnv.entries.some(
        (entry) => entry.index !== (modalState.kind === "edit" ? modalState.index : undefined) && entry.key === sanitizedKey
      )
    ) {
      setModalError(`The key "${sanitizedKey}" already exists in this app.`);
      return;
    }

    if (modalState.kind === "custom") {
      if (hasDockerEnvKey(runner.env, sanitizedKey)) {
        setModalError(`The key "${sanitizedKey}" already exists in this app.`);
        return;
      }

      onRunnerChange({
        ...runner,
        env: appendDockerEnvEntry(runner.env, sanitizedKey, modalState.value)
      });
      setModalState(null);
      return;
    }

    onRunnerChange({
      ...runner,
      env: replaceDockerEnvEntry(runner.env, modalState.index, sanitizedKey, modalState.value)
    });
    setModalState(null);
  }

  function modalTitle(): string {
    if (modalState?.kind === "preset") return "Add Preset Variable";
    if (modalState?.kind === "custom") return "Add Custom Variable";
    if (modalState?.kind === "edit") return "Edit Variable";
    return "Environment Management";
  }

  function modalDescription(): string {
    if (!modalState) return "Manage application environment variables, presets, and specialized hardware synchronization.";
    if (modalState.kind === "preset") return "Choose a curated app environment preset and set its value.";
    if (modalState.kind === "custom") return "Define a custom KEY=VALUE pair for this container.";
    if (activeModalDefinition) return activeModalDefinition.description;
    return modalState.malformed ? "Normalize a malformed legacy environment line." : "Edit a custom environment key.";
  }

  function modalSubmitLabel(): string {
    if (!modalState) return "Done";
    return modalState.kind === "edit" ? "Save Changes" : "Add Variable";
  }

  return (
    <div className="space-y-4">
       <div className="flex items-center justify-between">
         <div className="space-y-0.5">
           <LabelWithHelp
             label="Environment Stack"
             description="Manage internal container variables and deployment presets."
           />
           <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/30">
             {editableEntries.length} active overrides • {managedEntries.length} hardware syncs
           </p>
         </div>
         <button
           type="button"
           className="px-4 py-2 bg-secondary text-foreground text-[10px] font-black uppercase tracking-widest rounded-xl border border-white/5 hover:bg-white/5 transition-all active:scale-95"
           onClick={() => setIsManagerOpen(true)}
         >
           <Pencil size={12} className="inline mr-2 opacity-60" />
           <span>Manage Stack</span>
         </button>
       </div>

       <div className="flex flex-wrap gap-2">
         {editableEntries.length === 0 && (
           <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/20 italic p-1">No active overrides</p>
         )}
         {editableEntries.map((entry) => (
           <div
             key={`${entry.index}-${entry.raw}`}
             className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-white/5 bg-secondary/10 hover:border-primary/20 hover:bg-secondary/20 transition-all cursor-help"
             title={entry.value}
           >
             <span className="text-[9px] font-black uppercase tracking-widest text-primary/60">{entry.key || "MALFORMED"}</span>
             <div className="w-px h-2 bg-white/5" />
             <span className="text-[9px] text-muted-foreground/40 font-mono truncate max-w-[8rem]">{previewValue(entry.value)}</span>
           </div>
         ))}
       </div>

       {managedEntries.length > 0 && (
         <div className="flex flex-wrap gap-2 mt-1 opacity-50 grayscale">
           {managedEntries.map((entry) => (
             <div
               key={`${entry.index}-${entry.raw}`}
               className="flex items-center gap-2 px-2 py-1 rounded-md border border-primary/10 bg-primary/5"
             >
               <span className="text-[8px] font-black uppercase tracking-widest text-primary/40">{entry.key}</span>
               <div className="w-px h-1.5 bg-primary/10" />
               <span className="text-[8px] text-primary/30 font-mono truncate max-w-[6rem]">{previewValue(entry.value)}</span>
             </div>
           ))}
         </div>
       )}

      <Modal
        title={modalTitle()}
        description={modalDescription()}
        isOpen={isManagerOpen}
        onClose={() => {
          if (modalState) {
            setModalState(null);
          } else {
            setIsManagerOpen(false);
          }
        }}
        footer={
          modalState ? (
            <div className="flex items-center gap-3 w-full">
               <button
                 type="button"
                 className="flex-1 px-4 py-3 bg-secondary text-foreground text-sm font-bold rounded-xl border border-white/5 hover:bg-white/5 transition-all"
                 onClick={() => setModalState(null)}
               >
                 Go Back
               </button>
               <button
                 type="button"
                 className="flex-1 px-4 py-3 bg-primary text-primary-foreground text-sm font-black rounded-xl shadow-xl shadow-primary/20 hover:brightness-110 active:scale-95 transition-all"
                 onClick={persistModal}
               >
                 {modalSubmitLabel()}
               </button>
            </div>
          ) : (
            <button
               type="button"
               className="w-full px-4 py-3 bg-secondary text-foreground text-sm font-bold rounded-xl border border-white/5 hover:bg-white/5 transition-all"
               onClick={() => setIsManagerOpen(false)}
             >
               Done
             </button>
          )
        }
      >
        <div className="space-y-6">
          {modalState ? (
            <div className="animate-in fade-in slide-in-from-right-4 duration-300 space-y-6">
               {modalState.kind === "preset" && (
                 <div className="space-y-3">
                   <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/60">Choose Preset</p>
                   <select
                     className="technical-input px-4 py-3 rounded-xl w-full bg-secondary/30"
                     value={modalState.definitionKey}
                     onChange={(event) => {
                       const definition = getAppEnvFieldDefinition(event.target.value, "docker", runner.image);
                       updateModalState({
                         kind: "preset",
                         definitionKey: event.target.value,
                         value: definition?.defaultValue ?? "",
                         error: null
                       });
                     }}
                   >
                     {presetDefinitions.map((definition) => (
                       <option key={definition.key} value={definition.key}>{definition.label}</option>
                     ))}
                   </select>
                 </div>
               )}

               <div className="space-y-3">
                 <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60">Define Key</p>
                 <input
                   className={`technical-input px-4 py-3 rounded-xl w-full font-mono text-sm ${
                     activeModalDefinition && modalState.kind === "edit" && !modalState.malformed
                       ? "bg-secondary/10 opacity-60"
                       : "bg-secondary/30"
                   }`}
                   value={modalState.kind === "preset" ? modalState.definitionKey : modalState.key}
                   placeholder="ENV_KEY_NAME"
                   readOnly={Boolean(activeModalDefinition && modalState.kind === "edit" && !modalState.malformed) || modalState.kind === "preset"}
                   onChange={(event) => {
                     if (modalState.kind === "custom" || modalState.kind === "edit") {
                       updateModalState({ ...modalState, key: event.target.value, error: null });
                     }
                   }}
                 />
               </div>

               <div className="space-y-3">
                 <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60">Configure Value</p>
                 {modalValueInput({
                   definition: activeModalDefinition,
                   value: modalState.value,
                   onChange: (v) => updateModalState({ ...modalState, value: v, error: null })
                 })}
               </div>

               {modalState.error && (
                 <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-xs text-destructive font-bold uppercase tracking-widest text-center animate-pulse">
                   {modalState.error}
                 </div>
               )}

               {activeModalDefinition?.options && activeModalDefinition.input === "select" && (
                 <div className="grid grid-cols-1 gap-3 pt-2">
                   {activeModalDefinition.options.map((opt: { value: string; label: string; description?: string }) => (
                     <div key={opt.value} className="p-4 rounded-2xl border border-white/5 bg-secondary/10">
                       <p className="text-xs font-black text-foreground/80 uppercase tracking-widest">{opt.label}</p>
                       <p className="mt-1 font-mono text-[10px] text-primary/60">{opt.value}</p>
                       {opt.description && <p className="mt-2 text-[11px] text-muted-foreground/60 leading-relaxed">{opt.description}</p>}
                     </div>
                   ))}
                 </div>
               )}
            </div>
          ) : (
            <div className="animate-in fade-in slide-in-from-left-4 duration-300 space-y-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 p-6 rounded-[2rem] bg-secondary/20 border border-white/5">
                <div className="flex-1 space-y-3">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/60">Deployment Presets</p>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <select
                      className="technical-input px-4 py-3 rounded-xl flex-1 bg-secondary/30"
                      value={activePresetKey}
                      onChange={(event) => setSelectedPresetKey(event.target.value)}
                    >
                      {presetDefinitions.length > 0 ? (
                        presetDefinitions.map((d) => (
                          <option key={d.key} value={d.key}>{d.label}</option>
                        ))
                      ) : (
                        <option value="">No presets available</option>
                      )}
                    </select>
                    <button
                      type="button"
                      disabled={presetDefinitions.length === 0}
                      className="px-6 py-3 bg-primary text-primary-foreground rounded-xl text-xs font-black shadow-xl shadow-primary/20 hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:grayscale"
                      onClick={openPresetModal}
                    >
                      <Plus size={16} className="inline mr-2" strokeWidth={3} />
                      APPLY
                    </button>
                  </div>
                </div>
                <div className="flex flex-col items-center justify-center h-full pb-1 px-4 text-muted-foreground/20 font-black text-xs">
                  OR
                </div>
                <button
                  type="button"
                  className="px-6 py-[1.1rem] bg-secondary hover:bg-white/5 text-foreground rounded-xl text-xs font-black border border-white/10 transition-all active:scale-95"
                  onClick={openCustomModal}
                >
                  <WandSparkles size={16} className="inline mr-2 opacity-60" />
                  CUSTOM
                </button>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between px-2">
                  <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/40">Active Configuration</h5>
                  <span className="text-[10px] font-bold text-primary/40 uppercase tracking-widest">{editableEntries.length} items</span>
                </div>
                
                {editableEntries.length === 0 ? (
                  <div className="p-12 text-center rounded-[2rem] border border-dashed border-white/5 bg-secondary/5">
                     <p className="text-sm font-bold text-muted-foreground/30 uppercase tracking-[0.2em]">Stack is empty</p>
                  </div>
                ) : (
                  <div className="space-y-3 py-1">
                    {editableEntries.map((entry) => (
                      <div key={`${entry.index}-${entry.raw}`} className="group relative flex items-center justify-between gap-4 p-4 rounded-[1.25rem] bg-secondary/10 border border-white/5 hover:border-primary/20 hover:bg-secondary/20 transition-all duration-300">
                        <div className="flex-1 min-w-0">
                           <div className="flex items-center gap-2 mb-1">
                             <div className="w-1.5 h-1.5 rounded-full bg-primary/40 group-hover:bg-primary transition-colors" />
                             <span className="text-[10px] font-black uppercase tracking-widest text-foreground/80 truncate">
                               {entry.definition?.label ?? entry.key ?? "MALFORMED"}
                             </span>
                           </div>
                           <div className="flex items-center gap-3">
                             <span className="font-mono text-[10px] text-muted-foreground/40 px-2 py-0.5 rounded bg-black/20 border border-white/5 shrink-0">
                               {entry.key || entry.raw}
                             </span>
                             <span className="font-mono text-[10px] text-foreground/60 truncate italic shrink-1">
                               {previewValue(entry.value)}
                             </span>
                           </div>
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all transform translate-x-2 group-hover:translate-x-0">
                          <button
                            type="button"
                            className="p-2.5 rounded-xl text-muted-foreground/40 hover:text-foreground hover:bg-secondary transition-all"
                            onClick={() => openEditModal(entry)}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="p-2.5 rounded-xl text-muted-foreground/40 hover:text-destructive hover:bg-destructive/10 transition-all"
                            onClick={() => onRunnerChange({ ...runner, env: removeDockerEnvEntry(runner.env, entry.index) })}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {managedEntries.length > 0 && (
                <div className="p-5 rounded-[1.5rem] bg-primary/5 border border-primary/10">
                   <div className="flex items-center gap-2 mb-2">
                     <ShieldCheck size={14} className="text-primary/60" />
                     <p className="text-[10px] font-black uppercase tracking-widest text-primary/60">Hardware Synced Variables</p>
                   </div>
                   <p className="text-[11px] leading-relaxed text-muted-foreground/60">
                     The following variables are managed by the Graphic Device selector and cannot be edited manually: 
                     <span className="text-primary/70 font-mono ml-1">
                       {managedEntries.map(e => e.key).join(", ")}
                     </span>
                   </p>
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
