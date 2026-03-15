"use client";

import { useEffect, useState } from "react";
import type { PathNode } from "@/types/wolf";
import { Search, Folder, File, X, ChevronRight, Image as ImageIcon, CornerDownRight, MousePointer2, ShieldAlert, Activity } from "lucide-react";

interface PathBrowserPayload {
  currentPath: string;
  entries: PathNode[];
}

export function PathPicker({
  label,
  description,
  value,
  onChange
}: Readonly<{
  label: string;
  description?: string;
  value: string;
  onChange: (nextValue: string) => void;
}>) {
  const [open, setOpen] = useState(false);
  const [currentPath, setCurrentPath] = useState("");
  const [entries, setEntries] = useState<PathNode[]>([]);
  const [selected, setSelected] = useState(value);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    const target = selected || value;
    
    // Logic Fix: Detect external URLs to prevent ENOENT errors on local FS calls
    const isExternal = target?.startsWith("http");
    
    if (isExternal) {
      // If it's an external URL, we don't need to list files, but we might want to reset the browser state
      setEntries([]);
      setCurrentPath("EXTERNAL PROTOCOL");
      setError(null);
      return;
    }

    const listingPath = target && !target.endsWith(".png") && !target.endsWith(".svg") && !target.endsWith(".jpg") && !target.endsWith(".jpeg") ? target : undefined;
    const url = listingPath ? `/api/fs/list?path=${encodeURIComponent(listingPath)}` : "/api/fs/list";

    void fetch(url)
      .then(async (response) => {
        if (!response.ok) {
          const payload = (await response.json()) as { error?: string };
          throw new Error(payload.error ?? "Unable to access secure storage.");
        }
        return response.json() as Promise<PathBrowserPayload>;
      })
      .then((payload) => {
        setCurrentPath(payload.currentPath);
        setEntries(payload.entries);
        setError(null);
      })
      .catch((requestError: unknown) => {
        setError(requestError instanceof Error ? requestError.message : "Security Protocol Exception");
      });
  }, [open, selected, value]);

  const isSelectedImage = selected && (selected.endsWith(".png") || selected.endsWith(".jpg") || selected.endsWith(".jpeg") || selected.endsWith(".svg") || selected.startsWith("http"));

  return (
    <div className="space-y-4 group">
      <div className="flex items-center justify-between px-1">
         <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/50 group-focus-within:text-primary transition-colors">{label}</label>
      </div>
      
      <div className="flex items-center gap-3">
        <div className="relative flex-1 group/input">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-primary/30 group-focus-within/input:text-primary transition-colors">
            <CornerDownRight size={14} />
          </div>
          <input 
            className="technical-input pl-11 pr-4 py-3 rounded-2xl w-full text-xs bg-background/50 border-border/50 focus:border-primary/30 focus:bg-background transition-all"
            value={value} 
            spellCheck={false}
            onChange={(event) => onChange(event.target.value)} 
          />
        </div>
        <button 
          type="button" 
          className="p-3.5 bg-card hover:bg-primary hover:text-primary-foreground rounded-2xl border border-border/60 hover:border-primary shadow-sm hover:shadow-primary/20 transition-all active:scale-95"
          onClick={() => setOpen(true)}
        >
          <Search size={18} strokeWidth={2.5} />
        </button>
      </div>
      {description ? <p className="text-[10px] text-muted-foreground/40 px-1 italic">{description}</p> : null}

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8 lg:p-12 animate-in fade-in duration-500">
          <div className="absolute inset-0 bg-background/60 backdrop-blur-3xl" onClick={() => setOpen(false)} />
          
          <div className="relative w-full max-w-6xl h-full max-h-[850px] bg-card rounded-[3.5rem] border border-border shadow-[0_32px_128px_-16px_rgba(0,0,0,0.1)] flex flex-col overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-8 duration-700">
            <header className="px-10 py-8 border-b border-border flex items-center justify-between bg-muted/30">
              <div className="space-y-3">
                <div className="flex items-center gap-4">
                  <div className="p-2.5 bg-primary/10 rounded-xl text-primary border border-primary/10">
                    <Search size={22} strokeWidth={2.5} />
                  </div>
                  <h3 className="text-2xl font-black tracking-tighter uppercase text-foreground/90">{label}</h3>
                </div>
                <div className="flex items-center gap-3 text-[10px] font-bold text-muted-foreground/60 bg-background/80 px-4 py-2 rounded-xl border border-border shadow-inner">
                   <Folder size={12} className="text-primary/70" />
                   <span className="font-mono uppercase tracking-[0.1em] truncate max-w-xl">{currentPath}</span>
                </div>
              </div>
              <button 
                type="button" 
                className="p-4 text-muted-foreground/40 hover:text-foreground hover:bg-muted rounded-[1.5rem] transition-all"
                onClick={() => setOpen(false)}
              >
                <X size={28} />
              </button>
            </header>

            {error ? (
              <div className="mx-10 mt-8 p-6 bg-destructive/5 border border-destructive/20 rounded-[1.5rem] flex items-center gap-4 text-destructive text-xs font-black uppercase tracking-widest animate-in slide-in-from-top-4">
                 <ShieldAlert size={18} />
                 <span>System Report: {error}</span>
              </div>
            ) : null}

            <div className="flex-1 flex overflow-hidden">
              <div className="w-2/3 border-r border-border overflow-y-auto p-8 space-y-4 scroll-smooth">
                {currentPath !== "/" && currentPath !== "" && currentPath !== "EXTERNAL PROTOCOL" ? (
                  <button 
                    type="button" 
                    className="flex items-center gap-4 w-full p-4 text-[10px] font-black text-muted-foreground/40 hover:text-primary hover:bg-primary/5 rounded-2xl transition-all group/back border border-transparent hover:border-primary/10"
                    onClick={() => {
                        const parts = currentPath.split("/");
                        parts.pop();
                        const next = parts.join("/") || "/";
                        setSelected(next);
                        setCurrentPath(next);
                    }}
                  >
                    <div className="p-2 bg-muted rounded-lg group-hover/back:bg-primary/20 transition-colors">
                       <ChevronRight size={14} className="rotate-180" />
                    </div>
                    ASCEND TO PARENT DIRECTORY
                  </button>
                ) : null}
                
                <div className="grid grid-cols-1 gap-2">
                  {entries.length === 0 && !error && currentPath !== "EXTERNAL PROTOCOL" && (
                     <div className="py-20 flex flex-col items-center justify-center text-muted-foreground/20 gap-4">
                        <Folder size={48} strokeWidth={1} />
                        <p className="text-[10px] font-black uppercase tracking-[0.2em]">Void Directory</p>
                     </div>
                  )}

                  {entries.map((entry) => (
                    <button
                      key={entry.path}
                      type="button"
                      className={`flex items-center justify-between w-full p-4 rounded-2xl transition-all group/row border ${
                        selected === entry.path 
                          ? "bg-primary text-primary-foreground border-primary shadow-xl shadow-primary/20 scale-[1.01]" 
                          : "text-foreground/70 hover:bg-muted border-transparent"
                      }`}
                      onClick={() => {
                        setSelected(entry.path);
                        if (entry.kind === "directory") {
                          setCurrentPath(entry.path);
                        }
                      }}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`p-2.5 rounded-xl transition-colors ${selected === entry.path ? "bg-white/20" : "bg-background text-muted-foreground group-hover/row:text-primary group-hover/row:bg-primary/10 border border-border/50"}`}>
                           {entry.kind === "directory" ? <Folder size={18} /> : <File size={18} />}
                        </div>
                        <div className="text-left">
                           <p className="text-sm font-bold tracking-tight">{entry.name}</p>
                           <p className={`text-[9px] font-black uppercase tracking-widest ${selected === entry.path ? "text-white/60" : "text-muted-foreground/30"}`}>
                             {entry.kind} • {entry.extension?.toUpperCase() ?? "RAW DATA"}
                           </p>
                        </div>
                      </div>
                      {entry.kind === "directory" && (
                        <ChevronRight size={16} className={selected === entry.path ? "text-white/40" : "text-muted-foreground/20"} />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="w-1/3 bg-muted/20 p-10 flex flex-col">
                <div className="flex-1 space-y-10 flex flex-col justify-center">
                  <div className="space-y-6">
                    <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-primary/60 text-center">Visual Stream Preview</h4>
                    <div className="aspect-square w-full bg-background rounded-[3rem] border border-border flex items-center justify-center overflow-hidden shadow-inner group relative">
                      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-primary/5 via-transparent to-transparent opacity-50" />
                      {isSelectedImage ? (
                        <img 
                          src={selected.startsWith("http") ? selected : `/api/fs/file?path=${encodeURIComponent(selected)}`} 
                          alt={selected} 
                          className="w-full h-full object-contain p-10 group-hover:scale-110 transition-transform duration-1000 relative z-10" 
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-5 text-muted-foreground/10 group-hover:text-primary/10 transition-colors relative z-10">
                           <ImageIcon size={80} strokeWidth={1} />
                           <p className="text-[10px] font-black uppercase tracking-widest">No Signal Detected</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {selected ? (
                    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                       <div className="bg-card p-6 rounded-3xl border border-border space-y-3 shadow-sm">
                          <div className="flex items-center gap-2">
                             <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                             <p className="text-[9px] font-black text-muted-foreground/60 uppercase tracking-widest whitespace-nowrap">Source Path Identification</p>
                          </div>
                          <p className="text-xs font-mono text-foreground break-all leading-relaxed bg-muted/50 p-3 rounded-xl border border-border/50">{selected}</p>
                       </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2 opacity-20">
                       <Activity size={24} className="text-primary" />
                       <p className="text-[9px] font-black uppercase tracking-widest">Awaiting Identity</p>
                    </div>
                  )}
                </div>

                <div className="pt-10 border-t border-border mt-auto">
                  <button
                    type="button"
                    disabled={!selected}
                    className="flex items-center justify-center gap-3 w-full py-5 bg-primary text-primary-foreground font-black text-xs rounded-[2rem] shadow-xl shadow-primary/20 hover:shadow-primary/40 hover:-translate-y-1 active:translate-y-0 disabled:opacity-20 disabled:grayscale transition-all uppercase tracking-[0.2em]"
                    onClick={() => {
                      onChange(selected);
                      setOpen(false);
                    }}
                  >
                    <MousePointer2 size={18} />
                    Mount Selected Resource
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
