import fs from "node:fs/promises";
import path from "node:path";

import type { BackupRecord } from "@/types/wolf";
import { ensureDirectory } from "@/utils/fs";
import { getRuntimeContext } from "@/utils/runtime";

interface BackupCreateInput {
  notes: string[];
  configContents: string;
  templateContents?: string;
  containerInspect?: string;
}

export class BackupService {
  public async listBackups(): Promise<BackupRecord[]> {
    const { backupDirectory } = getRuntimeContext();
    await ensureDirectory(backupDirectory);
    const entries = await fs.readdir(backupDirectory, { withFileTypes: true });
    const manifests = await Promise.all(
      entries
        .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
        .map(async (entry) => {
          const manifestPath = path.join(backupDirectory, entry.name);
          const manifest = JSON.parse(await fs.readFile(manifestPath, "utf8")) as BackupRecord;
          return manifest;
        })
    );

    return manifests.sort((left, right) => right.createdAt.localeCompare(left.createdAt));
  }

  public async createBackup(input: BackupCreateInput): Promise<BackupRecord> {
    const { backupDirectory } = getRuntimeContext();
    await ensureDirectory(backupDirectory);

    const id = `${new Date().toISOString().replaceAll(":", "-")}-${crypto.randomUUID()}`;
    const configBackupPath = path.join(backupDirectory, `${id}.config.toml`);
    await fs.writeFile(configBackupPath, input.configContents, "utf8");

    let templateBackupPath: string | undefined;
    if (input.templateContents) {
      templateBackupPath = path.join(backupDirectory, `${id}.template.xml`);
      await fs.writeFile(templateBackupPath, input.templateContents, "utf8");
    }

    let containerInspectPath: string | undefined;
    if (input.containerInspect) {
      containerInspectPath = path.join(backupDirectory, `${id}.container.json`);
      await fs.writeFile(containerInspectPath, input.containerInspect, "utf8");
    }

    const record: BackupRecord = {
      id,
      createdAt: new Date().toISOString(),
      configBackupPath,
      templateBackupPath,
      containerInspectPath,
      notes: input.notes
    };

    await fs.writeFile(
      path.join(backupDirectory, `${id}.json`),
      JSON.stringify(record, null, 2),
      "utf8"
    );

    return record;
  }

  public async getBackup(backupId?: string): Promise<BackupRecord | null> {
    const backups = await this.listBackups();
    if (backups.length === 0) {
      return null;
    }

    if (!backupId) {
      return backups[0] ?? null;
    }

    return backups.find((backup) => backup.id === backupId) ?? null;
  }
}
