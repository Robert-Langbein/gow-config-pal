import fs from "node:fs/promises";

import { describe, expect, it } from "vitest";

import { WolfConfigService } from "@/services/wolf-config.service";
import { createTempDirectory, withEnv, writeTempConfig } from "../test-helpers";

describe("WolfConfigService", () => {
  it("creates a default config when the target file is missing", async () => {
    const directory = await createTempDirectory("wolf-config-pal-default-");
    const configPath = `${directory}/config.toml`;

    await withEnv("WCP_CONFIG_FILE", configPath, async () => {
      const service = new WolfConfigService();
      const rawToml = await service.readRawToml();
      const parsed = service.parseToml(rawToml);

      expect(parsed.config_version).toBe(6);
      expect(parsed.hostname).toBe("Wolf");
      expect(await fs.readFile(configPath, "utf8")).toContain('hostname = "Wolf"');
    });
  });

  it("parses the repository config.toml and keeps profile/app structure", async () => {
    const rawToml = await fs.readFile("config.toml", "utf8");
    const service = new WolfConfigService();
    const config = service.parseToml(rawToml);

    expect(config.profiles.length).toBeGreaterThan(0);
    expect(config.gstreamer.video.h264_encoders?.length).toBeGreaterThan(0);
  });

  it("serializes a structured config back to toml", async () => {
    const directory = await createTempDirectory("wolf-config-pal-serialize-");
    const source = await fs.readFile("config.toml", "utf8");
    const configPath = await writeTempConfig(directory, source);

    await withEnv("WCP_CONFIG_FILE", configPath, async () => {
      const service = new WolfConfigService();
      const config = await service.getConfig();
      config.hostname = "Renamed Wolf";

      const serialized = service.serializeToml(config);
      expect(serialized).toContain('hostname = "Renamed Wolf"');
    });
  });
});
