import fs from "node:fs/promises";
import path from "node:path";

import type { RuntimeEnvPatch, ValidationMessage, ValidationResult, WolfConfig } from "@/types/wolf";
import { GpuDetectionService } from "@/services/gpu-detection.service";
import { RuntimeTemplateService } from "@/services/runtime-template.service";
import { WolfConfigService } from "@/services/wolf-config.service";
import { getRuntimeContext } from "@/utils/runtime";

export class ValidationService {
  constructor(
    private readonly wolfConfigService = new WolfConfigService(),
    private readonly gpuDetectionService = new GpuDetectionService(),
    private readonly runtimeTemplateService = new RuntimeTemplateService()
  ) {}

  public async validateDraft(input: {
    mode: "structured" | "raw";
    draftConfig?: WolfConfig;
    rawToml?: string;
    runtimePatch?: RuntimeEnvPatch;
  }): Promise<ValidationResult> {
    const messages: ValidationMessage[] = [];

    const normalizedToml =
      input.mode === "raw"
        ? (input.rawToml ?? "")
        : this.wolfConfigService.serializeToml(input.draftConfig as WolfConfig);

    let draftConfig: WolfConfig;
    try {
      draftConfig = this.wolfConfigService.parseToml(normalizedToml);
    } catch (error) {
      return {
        ok: false,
        draftConfig: (input.draftConfig ?? ({} as WolfConfig)),
        normalizedToml,
        messages: [
          {
            path: "toml",
            level: "error",
            message: error instanceof Error ? error.message : "Unable to parse TOML draft."
          }
        ]
      };
    }

    messages.push(...this.wolfConfigService.buildSemanticMessages(draftConfig));
    messages.push(...(await this.validateRenderNodes(draftConfig)));
    messages.push(...(await this.validateFilePaths(draftConfig)));
    messages.push(...(await this.validateRuntimePatch(input.runtimePatch)));

    return {
      ok: !messages.some((message) => message.level === "error"),
      draftConfig,
      normalizedToml: this.wolfConfigService.serializeToml(draftConfig),
      messages
    };
  }

  private async validateRenderNodes(config: WolfConfig): Promise<ValidationMessage[]> {
    const knownRenderNodes = await this.gpuDetectionService.getRenderNodes();
    const knownPaths = new Set(knownRenderNodes.map((node) => node.path));
    const messages: ValidationMessage[] = [];

    for (const profile of config.profiles) {
      for (const app of profile.apps) {
        if (app.render_node && !knownPaths.has(app.render_node)) {
          messages.push({
            path: `profiles.${profile.id}.apps.${app.title}.render_node`,
            level: "warning",
            message: `Render node "${app.render_node}" is not currently discoverable on this host.`
          });
        }
      }
    }

    return messages;
  }

  private async validateFilePaths(config: WolfConfig): Promise<ValidationMessage[]> {
    const messages: ValidationMessage[] = [];
    const runtimeContext = getRuntimeContext();

    for (const profile of config.profiles) {
      for (const app of profile.apps) {
        if (!app.icon_png_path || app.icon_png_path.startsWith("http")) {
          continue;
        }

        const candidate = app.icon_png_path.startsWith("/")
          ? app.icon_png_path
          : path.join(path.dirname(runtimeContext.configFilePath), app.icon_png_path);

        try {
          await fs.access(candidate);
        } catch {
          messages.push({
            path: `profiles.${profile.id}.apps.${app.title}.icon_png_path`,
            level: "warning",
            message: `Icon path "${app.icon_png_path}" does not exist on the current filesystem.`
          });
        }
      }
    }

    return messages;
  }

  private async validateRuntimePatch(
    runtimePatch: RuntimeEnvPatch | undefined
  ): Promise<ValidationMessage[]> {
    if (!runtimePatch || Object.keys(runtimePatch).length === 0) {
      return [];
    }

    const snapshot = await this.runtimeTemplateService.getSnapshot();
    const messages: ValidationMessage[] = [];

    if (!snapshot.canManageRuntime) {
      messages.push({
        path: "runtime",
        level: "warning",
        message: "Runtime patch requested, but no manageable Wolf container is available."
      });
    }

    for (const [key, value] of Object.entries(runtimePatch)) {
      if (!value) {
        messages.push({
          path: `runtime.${key}`,
          level: "warning",
          message: `Runtime value "${key}" is empty.`
        });
      }
    }

    return messages;
  }
}
