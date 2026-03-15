import { BackupService } from "@/services/backup.service";
import { RuntimeTemplateService } from "@/services/runtime-template.service";
import { WolfConfigService } from "@/services/wolf-config.service";
import { WolfConfigAdminClient } from "@/components/editor/wolf-config-admin-client";
import { SectionNav } from "@/components/layout/section-nav";
import { ShieldCheck, Cpu, Layout } from "lucide-react";

export async function AdminPage({
  initialSection,
  currentPath
}: Readonly<{
  initialSection: "overview" | "profiles" | "paired-clients" | "runtime" | "advanced" | "review";
  currentPath: string;
}>) {
  const runtimeService = new RuntimeTemplateService();
  const backupService = new BackupService();
  const configService = new WolfConfigService();

  const payload = await configService.buildBootstrapPayload(
    await runtimeService.getSnapshot(),
    await backupService.listBackups()
  );

  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/5 via-background to-background p-3 md:p-6 pb-24">
      <div className="max-w-none mx-auto space-y-8 px-2 md:px-4">
        <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 px-6 py-4 bg-card/80 backdrop-blur-xl rounded-[1.5rem] border border-border shadow-sm">
          <div className="flex items-center gap-4 flex-shrink-0">
            <div className="p-2.5 bg-primary/10 rounded-xl text-primary shadow-sm border border-primary/10">
               <ShieldCheck size={28} strokeWidth={2.5} />
            </div>
            <div className="space-y-0.5">
               <h1 className="text-2xl md:text-3xl font-black tracking-tighter text-foreground leading-none uppercase whitespace-nowrap">
                 Wolf <span className="text-primary italic">Pal</span>
               </h1>
               <div className="flex items-center gap-2 text-[9px] font-bold text-muted-foreground/50 uppercase tracking-[0.15em]">
                  <span className="text-primary/70">ORCHESTRATOR</span>
                  <span className="w-1 h-1 rounded-full bg-border" />
                  <span>v0.1.0</span>
               </div>
            </div>
          </div>
          <div className="overflow-x-auto scrollbar-hide pb-1 xl:pb-0">
            <SectionNav currentPath={currentPath} />
          </div>
        </header>

        <div className="relative">
          <div className="absolute -inset-4 bg-primary/5 blur-3xl rounded-[4rem] -z-10" />
          <WolfConfigAdminClient payload={payload} initialSection={initialSection} />
        </div>
        
        <footer className="pt-12 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-4 text-xs font-medium text-muted-foreground/40 uppercase tracking-widest">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <Cpu size={14} />
              <span>System Core v0.1.0</span>
            </div>
            <div className="flex items-center gap-2">
              <Layout size={14} />
              <span>Adaptive Interface</span>
            </div>
          </div>
          <p>© 2026 Games on Whales Config Pal</p>
        </footer>
      </div>
    </main>
  );
}
