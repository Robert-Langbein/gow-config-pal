"use client";

import type { ApplyResult, BackupRecord, ValidationResult, WolfConfig } from "@/types/wolf";
import { Card } from "@/components/common/card";
import { StatusMessages } from "@/components/common/status-messages";
import { Search, FileDiff, History, ShieldCheck, Clock3 } from "lucide-react";

const reviewDateFormatter = new Intl.DateTimeFormat("de-DE", {
  dateStyle: "medium",
  timeStyle: "short"
});

function formatBackupDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : reviewDateFormatter.format(date);
}

export function ReviewSection({
  config,
  backups,
  diagnostics,
  validation,
  applyResult
}: Readonly<{
  config: WolfConfig;
  backups: BackupRecord[];
  diagnostics: string[];
  validation: ValidationResult | null;
  applyResult: ApplyResult | null;
}>) {
  const diagnosticsMessages = diagnostics.map((message) => ({
    path: "bootstrap",
    level: "info" as const,
    message
  }));

  const stagedMessages = (applyResult?.messages ?? validation?.messages ?? []).filter(
    (message) => message.level !== "info"
  );

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-3xl font-black tracking-tighter text-foreground/90 uppercase">Review & Recovery</h2>
          <p className="text-muted-foreground text-sm max-w-2xl">
            Inspect staged diagnostics, check the current deployment workflow and review the most recent recovery snapshots before committing changes.
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-primary/15 bg-primary/8 px-5 py-3 text-[10px] font-black uppercase tracking-[0.2em] text-primary shadow-lg shadow-primary/5">
          <Search size={14} />
          <span>Pre-Commit Inspection Surface</span>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-panel rounded-[2rem] border-primary/10 p-6">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/70">Profiles in Draft</p>
          <p className="mt-3 text-3xl font-black tracking-tight text-foreground">{config.profiles.length}</p>
          <p className="mt-2 text-sm text-muted-foreground">Configured identity stacks currently loaded in the editor.</p>
        </div>
        <div className="glass-panel rounded-[2rem] border-primary/10 p-6">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/70">Paired Devices</p>
          <p className="mt-3 text-3xl font-black tracking-tight text-foreground">{config.paired_clients.length}</p>
          <p className="mt-2 text-sm text-muted-foreground">Trusted Moonlight endpoints participating in the active draft.</p>
        </div>
        <div className="glass-panel rounded-[2rem] border-primary/10 p-6">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/70">Stored Backups</p>
          <p className="mt-3 text-3xl font-black tracking-tight text-foreground">{backups.length}</p>
          <p className="mt-2 text-sm text-muted-foreground">Recovery snapshots available before the next mutation is applied.</p>
        </div>
      </div>

      <Card
        title="Review Workflow"
        description="The deployment bar stays available on this page. Validate first, inspect the generated report and only then commit the draft."
        icon={FileDiff}
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
          <div className="rounded-2xl border border-white/5 bg-secondary/20 p-5">
            <div className="flex items-center gap-2 text-primary">
              <ShieldCheck size={14} />
              <span className="text-[10px] font-black uppercase tracking-[0.2em]">1. Validate</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-foreground/80">
              Generate a normalized TOML draft and collect validation messages before any write operation happens.
            </p>
          </div>
          <div className="rounded-2xl border border-white/5 bg-secondary/20 p-5">
            <div className="flex items-center gap-2 text-primary">
              <Search size={14} />
              <span className="text-[10px] font-black uppercase tracking-[0.2em]">2. Inspect</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-foreground/80">
              Open the report in the deployment hub to compare validation output, config diff and runtime diff side by side.
            </p>
          </div>
          <div className="rounded-2xl border border-white/5 bg-secondary/20 p-5">
            <div className="flex items-center gap-2 text-primary">
              <History size={14} />
              <span className="text-[10px] font-black uppercase tracking-[0.2em]">3. Recover</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-foreground/80">
              If anything looks off after applying, use the latest backup snapshot as your rollback target.
            </p>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-[1.1fr_1.4fr] gap-8">
        <Card
          title="Bootstrap Diagnostics"
          description="Runtime and bootstrap messages collected while the editor payload was assembled."
          icon={ShieldCheck}
        >
          <div className="mt-4">
            {diagnosticsMessages.length > 0 ? (
              <StatusMessages messages={diagnosticsMessages} />
            ) : (
              <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/8 px-5 py-4 text-sm text-foreground">
                No bootstrap diagnostics were reported for the current editor payload.
              </div>
            )}
          </div>
        </Card>

        <Card
          title="Backup Timeline"
          description="Recent recovery artifacts written by the apply workflow."
          icon={Clock3}
        >
          <div className="mt-4 space-y-4">
            {backups.length > 0 ? (
              backups.slice(0, 6).map((backup) => (
                <div key={backup.id} className="rounded-2xl border border-white/5 bg-secondary/20 p-5">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/70">Snapshot</p>
                      <p className="mt-1 text-sm font-semibold text-foreground">{formatBackupDate(backup.createdAt)}</p>
                    </div>
                    <p className="text-xs font-mono text-muted-foreground/80 break-all">{backup.id}</p>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2 text-[10px] font-black uppercase tracking-widest">
                    <span className="rounded-full border border-primary/15 bg-primary/10 px-2.5 py-1 text-primary">Config</span>
                    {backup.templateBackupPath ? (
                      <span className="rounded-full border border-primary/15 bg-primary/10 px-2.5 py-1 text-primary">Template</span>
                    ) : null}
                    {backup.containerInspectPath ? (
                      <span className="rounded-full border border-primary/15 bg-primary/10 px-2.5 py-1 text-primary">Container Inspect</span>
                    ) : null}
                  </div>
                  {backup.notes.length > 0 ? (
                    <ul className="mt-4 space-y-2 text-sm text-foreground/80">
                      {backup.notes.map((note) => (
                        <li key={note} className="flex items-start gap-2">
                          <span className="mt-2 h-1.5 w-1.5 rounded-full bg-primary" />
                          <span>{note}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-4 text-sm text-muted-foreground">No notes were attached to this backup record.</p>
                  )}
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-white/5 bg-secondary/20 px-5 py-4 text-sm text-muted-foreground">
                No backups have been written yet. The first successful apply operation will create a recovery snapshot here.
              </div>
            )}
          </div>
        </Card>
      </div>

      {stagedMessages.length > 0 ? (
        <Card
          title="Latest Review Messages"
          description="High-signal validation or apply findings currently attached to the active draft."
          icon={ShieldCheck}
        >
          <div className="mt-4">
            <StatusMessages messages={stagedMessages} />
          </div>
        </Card>
      ) : null}
    </div>
  );
}
