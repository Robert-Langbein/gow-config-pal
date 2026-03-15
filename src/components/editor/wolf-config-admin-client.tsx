"use client";

import { useEffect, useState } from "react";

import type {
  ApplyResult,
  BootstrapPayload,
  RuntimeEnvPatch,
  ValidationResult,
  WolfConfig
} from "@/types/wolf";
import { StatusMessages } from "@/components/common/status-messages";
import { AdvancedSection } from "@/components/editor/advanced-section";
import { ApplyPanel } from "@/components/editor/apply-panel";
import { OverviewSection } from "@/components/editor/overview-section";
import { PairedClientsSection } from "@/components/editor/paired-clients-section";
import { ProfilesSection } from "@/components/editor/profiles-section";
import { ReviewSection } from "@/components/editor/review-section";
import { RuntimeSection } from "@/components/editor/runtime-section";
import { Activity, ShieldCheck } from "lucide-react";

export function WolfConfigAdminClient({
  payload,
  initialSection
}: Readonly<{
  payload: BootstrapPayload;
  initialSection: "overview" | "profiles" | "paired-clients" | "runtime" | "advanced" | "review";
}>) {
  const activeSection = initialSection;
  const mode: "structured" | "raw" = "structured";
  const [config, setConfig] = useState<WolfConfig>(payload.config);
  const [rawToml, setRawToml] = useState(payload.rawToml);
  const [runtimePatch, setRuntimePatch] = useState<RuntimeEnvPatch>({});
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [applyResult, setApplyResult] = useState<ApplyResult | null>(null);
  const [restartWolf, setRestartWolf] = useState(true);
  const [pending, setPending] = useState(false);
  const [mutationToken, setMutationToken] = useState("");

  useEffect(() => {
    const existingToken = window.localStorage.getItem("wcp-mutation-token");
    if (existingToken) {
      setMutationToken(existingToken);
    }
  }, []);

  useEffect(() => {
    if (mutationToken) {
      window.localStorage.setItem("wcp-mutation-token", mutationToken);
    } else {
      window.localStorage.removeItem("wcp-mutation-token");
    }
  }, [mutationToken]);

  function mutationHeaders(): HeadersInit {
    return mutationToken
      ? {
          "Content-Type": "application/json",
          "x-wcp-token": mutationToken
        }
      : {
          "Content-Type": "application/json"
        };
  }

  async function validateDraft() {
    setPending(true);
    try {
      const response = await fetch("/api/validate", {
        method: "POST",
        headers: mutationHeaders(),
        body: JSON.stringify({
          mode,
          draftConfig: config,
          rawToml,
          runtimePatch
        })
      });
      const result = (await response.json()) as ValidationResult;
      setValidation(result);
      setApplyResult(null);
      if (result.ok) {
        setConfig(result.draftConfig);
        setRawToml(result.normalizedToml);
      }
    } finally {
      setPending(false);
    }
  }

  async function applyDraft() {
    setPending(true);
    try {
      const response = await fetch("/api/apply", {
        method: "POST",
        headers: mutationHeaders(),
        body: JSON.stringify({
          mode,
          draftConfig: config,
          rawToml,
          runtimePatch,
          restartWolf
        })
      });
      const result = (await response.json()) as ApplyResult;
      setApplyResult(result);
      if (result.ok) {
        await validateDraft();
      }
    } finally {
      setPending(false);
    }
  }

  async function rollback(backupId?: string) {
    setPending(true);
    try {
      const response = await fetch("/api/rollback", {
        method: "POST",
        headers: mutationHeaders(),
        body: JSON.stringify({ backupId })
      });
      const result = (await response.json()) as { messages: ValidationResult["messages"] };
      setValidation({
        ok: response.ok,
        draftConfig: config,
        normalizedToml: rawToml,
        messages: result.messages
      });
      setApplyResult(null);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-12 pb-24">
      <main className="animate-in fade-in duration-1000">
        {activeSection === "overview" && (
          <OverviewSection
            config={config}
            catalog={payload.fieldCatalog}
            runtime={payload.runtime}
            onConfigChange={setConfig}
          />
        )}
        {activeSection === "profiles" && (
          <ProfilesSection
            config={config}
            catalog={payload.fieldCatalog}
            renderNodes={payload.runtime.availableRenderNodes}
            graphicDevices={payload.runtime.availableGraphicDevices}
            onConfigChange={setConfig}
          />
        )}
        {activeSection === "paired-clients" && (
          <PairedClientsSection config={config} onConfigChange={setConfig} />
        )}
        {activeSection === "runtime" && (
          <RuntimeSection runtime={payload.runtime} patch={runtimePatch} onPatchChange={setRuntimePatch} />
        )}
        {activeSection === "advanced" && (
          <AdvancedSection
            config={config}
            rawToml={rawToml}
            onConfigChange={setConfig}
            onRawTomlChange={setRawToml}
          />
        )}
        {activeSection === "review" && (
          <ReviewSection
            config={config}
            backups={payload.backups}
            diagnostics={payload.diagnostics}
            validation={validation}
            applyResult={applyResult}
          />
        )}
      </main>

      <div className="max-w-4xl mx-auto">
        <section className="bg-card/50 backdrop-blur-md p-6 rounded-[2rem] border border-border shadow-sm">
           <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-4 flex-1 w-full">
                <div className="p-2 bg-primary/10 rounded-xl text-primary border border-primary/10">
                  <ShieldCheck size={18} />
                </div>
                <div className="relative group flex-1">
                  <input
                    type="password"
                    value={mutationToken}
                    placeholder="Security Access Token Required for Mutations"
                    className="technical-input w-full pl-4 pr-10 py-3 rounded-xl bg-background border-border focus:border-primary/30 transition-all text-xs"
                    onChange={(event) => setMutationToken(event.target.value)}
                  />
                </div>
              </div>
              
              <div className="flex items-center gap-4 text-right">
                 <p className="text-[10px] font-bold text-muted-foreground/40 uppercase tracking-widest whitespace-nowrap">
                   {pending ? (
                     <span className="flex items-center gap-2 text-primary animate-pulse">
                        <Activity size={10} className="animate-spin" />
                        SYSTEM PROCESSING
                     </span>
                   ) : "SYSTEM READY"}
                 </p>
                 <StatusMessages messages={payload.diagnostics.map((message) => ({ path: "diagnostics", level: "info", message }))} />
              </div>
           </div>
        </section>
      </div>

      <ApplyPanel
        mode={mode}
        validation={validation}
        applyResult={applyResult}
        restartWolf={restartWolf}
        onRestartChange={setRestartWolf}
        onValidate={() => {
          void validateDraft();
        }}
        onApply={() => {
          void applyDraft();
        }}
        onRollback={(backupId) => {
          void rollback(backupId);
        }}
      />
    </div>
  );
}
