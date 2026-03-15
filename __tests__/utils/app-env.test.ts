import { describe, expect, it } from "vitest";

import {
  getAvailableAppEnvDefinitions,
  parseDockerEnv,
  serializeDockerEnv,
  setDockerEnvValue
} from "@/utils/app-env";

describe("app env helpers", () => {
  it("parses docker env lines, preserving malformed and duplicate entries", () => {
    const rawEnv = ["PROTON_LOG=0", "BROKEN_ENTRY", "PROTON_LOG=1", "CUSTOM_FLAG=on"];
    const parsed = parseDockerEnv(rawEnv, "ghcr.io/games-on-whales/steam:edge");

    expect(parsed.entries[0].definition?.label).toBe("Proton Logging");
    expect(parsed.entries[1].malformed).toBe(true);
    expect(parsed.entries[2].duplicate).toBe(true);
    expect(parsed.entries[3].definition).toBeUndefined();
    expect(parsed.issues).toEqual([
      {
        type: "duplicate",
        index: 0,
        raw: "PROTON_LOG=0",
        key: "PROTON_LOG"
      },
      {
        type: "malformed",
        index: 1,
        raw: "BROKEN_ENTRY"
      },
      {
        type: "duplicate",
        index: 2,
        raw: "PROTON_LOG=1",
        key: "PROTON_LOG"
      }
    ]);
    expect(serializeDockerEnv(parsed.entries)).toEqual(rawEnv);
  });

  it("filters presets by image and normalizes duplicate updates", () => {
    const steamPresets = getAvailableAppEnvDefinitions("docker", "ghcr.io/games-on-whales/steam:edge");
    const xfcePresets = getAvailableAppEnvDefinitions("docker", "ghcr.io/games-on-whales/xfce:edge");

    expect(steamPresets.some((definition) => definition.key === "STEAM_STARTUP_FLAGS")).toBe(true);
    expect(xfcePresets.some((definition) => definition.key === "STEAM_STARTUP_FLAGS")).toBe(false);
    expect(setDockerEnvValue(["PROTON_LOG=0", "PROTON_LOG=1"], "PROTON_LOG", "2")).toEqual([
      "PROTON_LOG=2"
    ]);
  });
});
