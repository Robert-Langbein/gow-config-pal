import fs from "node:fs/promises";

import type { RollbackResult, ValidationMessage } from "@/types/wolf";
import { BackupService } from "@/services/backup.service";
import { DockerodeAdapter } from "@/services/docker-adapter";
import { RuntimeTemplateService } from "@/services/runtime-template.service";
import { WolfConfigService } from "@/services/wolf-config.service";
import { atomicWriteFile } from "@/utils/fs";
import { getRuntimeContext } from "@/utils/runtime";

export class RollbackService {
  constructor(
    private readonly backupService = new BackupService(),
    private readonly wolfConfigService = new WolfConfigService(),
    private readonly runtimeTemplateService = new RuntimeTemplateService(new DockerodeAdapter())
  ) {}

  public async rollback(backupId?: string): Promise<RollbackResult> {
    const messages: ValidationMessage[] = [];
    const backup = await this.backupService.getBackup(backupId);
    if (!backup) {
      return {
        ok: false,
        messages: [
          {
            path: "rollback",
            level: "error",
            message: "No backup is available for rollback."
          }
        ]
      };
    }

    const configContents = await fs.readFile(backup.configBackupPath, "utf8");
    await atomicWriteFile(getRuntimeContext().configFilePath, configContents);
    messages.push({
      path: "rollback.config",
      level: "info",
      message: "Restored config.toml from backup."
    });

    if (backup.templateBackupPath) {
      const templateContents = await fs.readFile(backup.templateBackupPath, "utf8");
      const snapshot = await this.runtimeTemplateService.getSnapshot();
      if (snapshot.template?.path) {
        await atomicWriteFile(snapshot.template.path, templateContents);
        messages.push({
          path: "rollback.template",
          level: "info",
          message: "Restored Wolf Docker template from backup."
        });
      }
    }

    if (backup.containerInspectPath) {
      const inspectData = JSON.parse(
        await fs.readFile(backup.containerInspectPath, "utf8")
      ) as Parameters<RuntimeTemplateService["containerInspectToCreateOptions"]>[0];

      const dockerAdapter = new DockerodeAdapter();
      const createOptions = this.runtimeTemplateService.containerInspectToCreateOptions(inspectData);
      const snapshot = await this.runtimeTemplateService.getSnapshot();

      if (snapshot.container) {
        await dockerAdapter.stopContainer(snapshot.container.id);
        await dockerAdapter.removeContainer(snapshot.container.id);
      }

      const createdContainer = await dockerAdapter.createContainer(createOptions);
      await createdContainer.start();
      messages.push({
        path: "rollback.container",
        level: "info",
        message: "Recreated Wolf container from backup inspect data."
      });
    }

    this.wolfConfigService.parseToml(await this.wolfConfigService.readRawToml());
    return {
      ok: true,
      backupId: backup.id,
      messages
    };
  }
}
