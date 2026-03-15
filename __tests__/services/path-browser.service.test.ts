import fs from "node:fs/promises";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { PathBrowserService } from "@/services/path-browser.service";
import { createTempDirectory, withEnv } from "../test-helpers";

describe("PathBrowserService", () => {
  it("lists directories and image previews inside allowed roots", async () => {
    const directory = await createTempDirectory("wolf-config-pal-paths-");
    const nestedDirectory = path.join(directory, "nested");
    await fs.mkdir(nestedDirectory);
    await fs.writeFile(path.join(directory, "icon.png"), "png", "utf8");

    await withEnv("WCP_ALLOWED_ROOTS", directory, async () => {
      const service = new PathBrowserService();
      const result = await service.list(directory);

      expect(result.entries[0]?.kind).toBe("directory");
      expect(result.entries.some((entry) => entry.previewKind === "image")).toBe(true);
    });
  });

  it("rejects paths outside the allowed roots", async () => {
    const directory = await createTempDirectory("wolf-config-pal-paths-guard-");

    await withEnv("WCP_ALLOWED_ROOTS", directory, () => {
      const service = new PathBrowserService();
      expect(() => service.resolveSafePath("/etc/passwd")).toThrowError(/outside the allowed roots/i);
      return Promise.resolve();
    });
  });
});
