import path from "node:path";
import fs from "node:fs/promises";

import * as TomlParser from "toml-eslint-parser";
import { parse, stringify } from "@iarna/toml";

import type { BootstrapPayload, ValidationMessage, WolfConfig } from "@/types/wolf";
import { FIELD_CATALOG } from "@/utils/constants";
import { parseDockerEnv } from "@/utils/app-env";
import { parseDockerBaseCreateJson } from "@/utils/docker-runner";
import { ensureDirectory, fileExists } from "@/utils/fs";
import { getRuntimeContext, getDefaultWolfConfig } from "@/utils/runtime";
import { normalizeTomlValue } from "@/utils/toml-normalize";
import { wolfConfigSchema } from "@/utils/zod";

type TomlJsonMap = Parameters<typeof stringify>[0];

export class WolfConfigService {
  public async readRawToml(): Promise<string> {
    const { configFilePath } = getRuntimeContext();
    if (!(await fileExists(configFilePath))) {
      const defaultConfig = stringify(getDefaultWolfConfig());
      await ensureDirectory(path.dirname(configFilePath));
      await fs.writeFile(configFilePath, defaultConfig, "utf8");
      return defaultConfig;
    }

    return fs.readFile(configFilePath, "utf8");
  }

  public parseToml(rawToml: string): WolfConfig {
    this.validateTomlSyntax(rawToml);
    const parsed = normalizeTomlValue(parse(rawToml));
    return wolfConfigSchema.parse(parsed) as WolfConfig;
  }

  public serializeToml(config: WolfConfig): string {
    return stringify(JSON.parse(JSON.stringify(config)) as TomlJsonMap);
  }

  public validateTomlSyntax(rawToml: string): void {
    TomlParser.parseForESLint(rawToml);
  }

  public async getConfig(): Promise<WolfConfig> {
    const rawToml = await this.readRawToml();
    return this.parseToml(rawToml);
  }

  public buildSemanticMessages(config: WolfConfig): ValidationMessage[] {
    const messages: ValidationMessage[] = [];

    const profileIds = new Set<string>();
    for (const profile of config.profiles) {
      if (profileIds.has(profile.id)) {
        messages.push({
          path: `profiles.${profile.id}`,
          level: "error",
          message: `Profile ID "${profile.id}" is duplicated.`
        });
      }
      profileIds.add(profile.id);

      const appTitles = new Set<string>();
      for (const app of profile.apps) {
        if (appTitles.has(app.title)) {
          messages.push({
            path: `profiles.${profile.id}.apps.${app.title}`,
            level: "warning",
            message: `App title "${app.title}" is duplicated inside profile "${profile.id}".`
          });
        }
        appTitles.add(app.title);

        if (app.runner.type === "docker" && app.runner.env.length === 0) {
          messages.push({
            path: `profiles.${profile.id}.apps.${app.title}.runner.env`,
            level: "info",
            message: "Docker runner has no environment variables configured."
          });
        }

        if (app.runner.type === "docker") {
          const parsedEnv = parseDockerEnv(app.runner.env, app.runner.image);
          for (const issue of parsedEnv.issues) {
            messages.push({
              path: `profiles.${profile.id}.apps.${app.title}.runner.env.${issue.index + 1}`,
              level: issue.type === "malformed" ? "error" : "warning",
              message:
                issue.type === "malformed"
                  ? `Environment line "${issue.raw}" is malformed. Use KEY=VALUE syntax.`
                  : `Environment key "${issue.key}" is defined multiple times.`
            });
          }

          const baseCreateJson = parseDockerBaseCreateJson(app.runner.base_create_json);
          if (baseCreateJson.error) {
            messages.push({
              path: `profiles.${profile.id}.apps.${app.title}.runner.base_create_json`,
              level: "error",
              message: baseCreateJson.error
            });
          }
        }
      }
    }

    if (config.config_version !== 6) {
      messages.push({
        path: "config_version",
        level: "warning",
        message: `Config version is ${config.config_version}. This tool targets Wolf config version 6.`
      });
    }

    return messages;
  }

  public async buildBootstrapPayload(
    runtime: BootstrapPayload["runtime"],
    backups: BootstrapPayload["backups"],
    diagnostics: string[] = []
  ): Promise<BootstrapPayload> {
    const rawToml = await this.readRawToml();
    const config = this.parseToml(rawToml);
    const { configFilePath } = getRuntimeContext();

    return {
      config,
      rawToml,
      fieldCatalog: FIELD_CATALOG,
      runtime,
      backups,
      configPath: configFilePath,
      generatedAt: new Date().toISOString(),
      diagnostics
    };
  }
}
