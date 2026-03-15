import { createPatch } from "diff";

import type { ApplyRequest, ApplyResult, ValidationMessage } from "@/types/wolf";
import { BackupService } from "@/services/backup.service";
import { RollbackService } from "@/services/rollback.service";
import { RuntimeTemplateService } from "@/services/runtime-template.service";
import { ValidationService } from "@/services/validation.service";
import { WolfConfigService } from "@/services/wolf-config.service";
import { atomicWriteFile } from "@/utils/fs";
import { getRuntimeContext } from "@/utils/runtime";

export class ApplyEngineService {
  constructor(
    private readonly wolfConfigService = new WolfConfigService(),
    private readonly validationService = new ValidationService(),
    private readonly runtimeTemplateService = new RuntimeTemplateService(),
    private readonly backupService = new BackupService(),
    private readonly rollbackService = new RollbackService()
  ) {}

  public async apply(request: ApplyRequest): Promise<ApplyResult> {
    const validation = await this.validationService.validateDraft(request);
    if (!validation.ok) {
      return {
        ok: false,
        configDiff: "",
        runtimeDiff: "",
        messages: validation.messages,
        rolledBack: false
      };
    }

    const existingToml = await this.wolfConfigService.readRawToml();
    const runtimeBefore = await this.runtimeTemplateService.getSnapshot();
    const configDiff = createPatch(
      getRuntimeContext().configFilePath,
      existingToml,
      validation.normalizedToml
    );
    const runtimeDiff = this.runtimeTemplateService.runtimeDiff(
      runtimeBefore,
      request.runtimePatch ?? {}
    );

    const templateContents = await this.runtimeTemplateService.readTemplateContents();
    const containerInspect = await this.runtimeTemplateService.readContainerInspect();
    const backup = await this.backupService.createBackup({
      notes: ["Automatic backup before apply"],
      configContents: existingToml,
      templateContents,
      containerInspect: containerInspect ? JSON.stringify(containerInspect, null, 2) : undefined
    });

    const messages: ValidationMessage[] = [...validation.messages];
    try {
      await atomicWriteFile(getRuntimeContext().configFilePath, validation.normalizedToml);
      messages.push({
        path: "apply.config",
        level: "info",
        message: "Wrote normalized Wolf config.toml."
      });

      const runtimeMessages = await this.runtimeTemplateService.applyPatch(
        request.runtimePatch ?? {},
        request.restartWolf ?? false
      );
      messages.push(...runtimeMessages);

      this.wolfConfigService.parseToml(await this.wolfConfigService.readRawToml());
      return {
        ok: true,
        backupId: backup.id,
        configDiff,
        runtimeDiff,
        messages,
        rolledBack: false
      };
    } catch (error) {
      const rollback = await this.rollbackService.rollback(backup.id);
      messages.push({
        path: "apply",
        level: "error",
        message: error instanceof Error ? error.message : "Apply failed."
      });
      messages.push(...rollback.messages);
      return {
        ok: false,
        backupId: backup.id,
        configDiff,
        runtimeDiff,
        messages,
        rolledBack: rollback.ok
      };
    }
  }
}
