import fs from "node:fs/promises";
import path from "node:path";

import type { RenderNodeInfo } from "@/types/wolf";

const VENDOR_NAMES: Record<string, string> = {
  "0x10de": "NVIDIA",
  "0x1002": "AMD",
  "0x1022": "AMD",
  "0x8086": "Intel"
};

export class GpuDetectionService {
  public async getRenderNodes(selectedPath?: string): Promise<RenderNodeInfo[]> {
    const drmDirectory = "/sys/class/drm";

    try {
      const entries = await fs.readdir(drmDirectory);
      const renderEntries = entries.filter((entry) => /^renderD\d+$/.test(entry));

      const renderNodes = await Promise.all(
        renderEntries.map(async (name) => {
          const sysPath = path.join(drmDirectory, name);
          const devicePath = path.join(sysPath, "device");
          const vendorId = await this.readOptional(path.join(devicePath, "vendor"));
          const driverPath = await this.realPathOptional(path.join(devicePath, "driver"));
          const vendorName = VENDOR_NAMES[vendorId ?? ""] ?? "Unknown";

          return {
            id: name,
            path: `/dev/dri/${name}`,
            name,
            vendorName,
            vendorId: vendorId ?? undefined,
            driverName: driverPath ? path.basename(driverPath) : undefined,
            devicePath: (await this.realPathOptional(devicePath)) ?? undefined,
            selected: selectedPath === `/dev/dri/${name}`
          } satisfies RenderNodeInfo;
        })
      );

      return renderNodes.sort((left, right) => left.name.localeCompare(right.name));
    } catch {
      return [];
    }
  }

  private async readOptional(targetPath: string): Promise<string | null> {
    try {
      return (await fs.readFile(targetPath, "utf8")).trim();
    } catch {
      return null;
    }
  }

  private async realPathOptional(targetPath: string): Promise<string | null> {
    try {
      return await fs.realpath(targetPath);
    } catch {
      return null;
    }
  }
}
