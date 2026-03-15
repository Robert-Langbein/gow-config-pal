import fs from "node:fs/promises";

import { describe, expect, it } from "vitest";

import { POST as validate } from "@/app/api/validate/route";
import { WolfConfigService } from "@/services/wolf-config.service";

describe("POST /api/validate", () => {
  it("accepts a valid structured draft", async () => {
    const service = new WolfConfigService();
    const config = service.parseToml(await fs.readFile("config.toml", "utf8"));

    const response = await validate(
      new Request("http://localhost/api/validate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          mode: "structured",
          draftConfig: config
        })
      })
    );

    expect(response.status).toBe(200);
  });

  it("rejects invalid raw toml", async () => {
    const response = await validate(
      new Request("http://localhost/api/validate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          mode: "raw",
          rawToml: "hostname = {"
        })
      })
    );

    expect(response.status).toBe(422);
  });

  it("rejects malformed docker env entries in structured drafts", async () => {
    const service = new WolfConfigService();
    const config = service.parseToml(await fs.readFile("config.toml", "utf8"));
    const firstApp = config.profiles[0]?.apps[0];
    if (!firstApp || firstApp.runner.type !== "docker") {
      throw new Error("Expected the repository config to contain a docker-based first app.");
    }

    firstApp.runner.env = ["BROKEN_ENV_ENTRY"];

    const response = await validate(
      new Request("http://localhost/api/validate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          mode: "structured",
          draftConfig: config
        })
      })
    );
    const payload = (await response.json()) as { messages: Array<{ message: string }> };

    expect(response.status).toBe(422);
    expect(payload.messages.some((message) => message.message.includes("malformed"))).toBe(true);
  });

  it("keeps duplicate docker env keys as warnings", async () => {
    const service = new WolfConfigService();
    const config = service.parseToml(await fs.readFile("config.toml", "utf8"));
    const firstApp = config.profiles[0]?.apps[0];
    if (!firstApp || firstApp.runner.type !== "docker") {
      throw new Error("Expected the repository config to contain a docker-based first app.");
    }

    firstApp.runner.env = ["PROTON_LOG=0", "PROTON_LOG=1"];

    const response = await validate(
      new Request("http://localhost/api/validate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          mode: "structured",
          draftConfig: config
        })
      })
    );
    const payload = (await response.json()) as { messages: Array<{ message: string }> };

    expect(response.status).toBe(200);
    expect(payload.messages.some((message) => message.message.includes("defined multiple times"))).toBe(true);
  });
});
