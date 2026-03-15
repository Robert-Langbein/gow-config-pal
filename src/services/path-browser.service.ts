import fs from "node:fs/promises";
import path from "node:path";

import type { PathNode } from "@/types/wolf";
import { HttpError } from "@/utils/errors";
import { extName } from "@/utils/fs";
import { getRuntimeContext } from "@/utils/runtime";

export class PathBrowserService {
  public async list(targetPath?: string): Promise<{ currentPath: string; entries: PathNode[] }> {
    const currentPath = this.resolveSafePath(targetPath ?? (await this.getDefaultRoot()));
    const stat = await fs.stat(currentPath);
    if (!stat.isDirectory()) {
      throw new HttpError("Only directories can be listed.", 400);
    }

    const directoryEntries = await fs.readdir(currentPath, { withFileTypes: true });
    const entries = await Promise.all(
      directoryEntries
        .filter((entry) => !entry.name.startsWith("."))
        .map(async (entry) => {
          const fullPath = path.join(currentPath, entry.name);
          const info = await fs.stat(fullPath);
          const extension = extName(fullPath);

          return {
            name: entry.name,
            path: fullPath,
            kind: entry.isDirectory() ? "directory" : "file",
            size: entry.isDirectory() ? null : info.size,
            modifiedAt: info.mtime.toISOString(),
            extension,
            previewKind: entry.isDirectory()
              ? "none"
              : extension === ".png" || extension === ".jpg" || extension === ".jpeg" || extension === ".svg"
                ? "image"
                : extension === ".toml" || extension === ".json" || extension === ".xml" || extension === ".txt"
                  ? "text"
                  : "none"
          } satisfies PathNode;
        })
    );

    return {
      currentPath,
      entries: entries.sort((left, right) => {
        if (left.kind !== right.kind) {
          return left.kind === "directory" ? -1 : 1;
        }

        return left.name.localeCompare(right.name);
      })
    };
  }

  public resolveSafePath(targetPath: string): string {
    const normalized = path.resolve(targetPath);
    const allowedRoots = getRuntimeContext().allowedRoots.map((root) => path.resolve(root));

    if (!allowedRoots.some((root) => normalized === root || normalized.startsWith(`${root}${path.sep}`))) {
      throw new HttpError(`Path "${normalized}" is outside the allowed roots.`, 403);
    }

    return normalized;
  }

  public async readFileForPreview(targetPath: string): Promise<{
    filePath: string;
    content: Buffer;
    extension: string | null;
  }> {
    const filePath = this.resolveSafePath(targetPath);
    const stat = await fs.stat(filePath);
    if (!stat.isFile()) {
      throw new HttpError("Only files can be previewed.", 400);
    }

    return {
      filePath,
      content: await fs.readFile(filePath),
      extension: extName(filePath)
    };
  }

  private async getDefaultRoot(): Promise<string> {
    const runtimeContext = getRuntimeContext();
    for (const candidate of runtimeContext.allowedRoots) {
      try {
        const stat = await fs.stat(candidate);
        if (stat.isDirectory()) {
          return candidate;
        }
      } catch {
        continue;
      }
    }

    return path.dirname(runtimeContext.configFilePath);
  }
}
