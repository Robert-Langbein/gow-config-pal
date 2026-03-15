import fs from "node:fs/promises";

import { describe, expect, it } from "vitest";

import { GET as bootstrap } from "@/app/api/bootstrap/route";
import { createTempDirectory, withEnv, writeTempConfig } from "../test-helpers";

describe("GET /api/bootstrap", () => {
  it("returns bootstrap payload for the configured file", async () => {
    const directory = await createTempDirectory("wolf-config-pal-bootstrap-");
    const configContents = await fs.readFile("config.toml", "utf8");
    const configPath = await writeTempConfig(directory, configContents);

    await withEnv("WCP_CONFIG_FILE", configPath, async () => {
      const response = await bootstrap();
      const payload = (await response.json()) as {
        config: { hostname: string };
        configPath: string;
        runtime: { availableGraphicDevices: unknown[]; availableRenderNodes: unknown[] };
      };

      expect(response.status).toBe(200);
      expect(payload.config.hostname).toBeDefined();
      expect(payload.configPath).toBe(configPath);
      expect(Array.isArray(payload.runtime.availableGraphicDevices)).toBe(true);
      expect(Array.isArray(payload.runtime.availableRenderNodes)).toBe(true);
    });
  });
});
