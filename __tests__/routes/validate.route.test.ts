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
});
