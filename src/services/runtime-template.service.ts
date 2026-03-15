import fs from "node:fs/promises";
import path from "node:path";

import { XMLBuilder, XMLParser } from "fast-xml-parser";

import type Docker from "dockerode";

import type {
  RuntimeEnvPatch,
  RuntimeSnapshot,
  ValidationMessage,
  WolfRuntimeEnvKey
} from "@/types/wolf";
import type { TemplateConfigNode, TemplateContainerNode } from "@/types/xml";
import { WOLF_RUNTIME_ENV_KEYS } from "@/utils/constants";
import { atomicWriteFile, fileExists } from "@/utils/fs";
import { getRuntimeContext } from "@/utils/runtime";
import { GpuDetectionService } from "@/services/gpu-detection.service";
import { DockerodeAdapter, type DockerAdapter } from "@/services/docker-adapter";

export class RuntimeTemplateService {
  private readonly xmlParser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "@_",
    trimValues: true
  });

  private readonly xmlBuilder = new XMLBuilder({
    ignoreAttributes: false,
    attributeNamePrefix: "@_",
    format: true
  });

  constructor(
    private readonly dockerAdapter: DockerAdapter = new DockerodeAdapter(),
    private readonly gpuDetectionService = new GpuDetectionService()
  ) {}

  public async getSnapshot(): Promise<RuntimeSnapshot> {
    const containerInspect = await this.findWolfContainerInspect();
    const env = this.pickWolfEnv(containerInspect?.Config.Env ?? []);
    const graphicsInventory = await this.gpuDetectionService.getInventory(env.WOLF_RENDER_NODE);
    const templatePath = containerInspect
      ? await this.findTemplatePath(containerInspect.Name.replace(/^\//, ""))
      : null;

    const warnings: string[] = [];
    if (!containerInspect) {
      warnings.push("No Wolf container could be discovered. Runtime management is limited.");
    }
    if (!templatePath) {
      warnings.push("No matching Unraid Docker template was found for the Wolf container.");
    }

    return {
      container: containerInspect
        ? {
            id: containerInspect.Id,
            name: containerInspect.Name.replace(/^\//, ""),
            image: containerInspect.Config.Image,
            status: containerInspect.State.Status,
            running: containerInspect.State.Running
          }
        : undefined,
      template: templatePath
        ? {
            path: templatePath,
            writable: await this.isWritable(templatePath)
          }
        : undefined,
      env,
      availableRenderNodes: graphicsInventory.renderNodes,
      availableGraphicDevices: graphicsInventory.graphicDevices,
      warnings,
      canManageRuntime: Boolean(containerInspect)
    };
  }

  public async readTemplateContents(): Promise<string | undefined> {
    const containerInspect = await this.findWolfContainerInspect();
    if (!containerInspect) {
      return undefined;
    }

    const templatePath = await this.findTemplatePath(containerInspect.Name.replace(/^\//, ""));
    if (!templatePath || !(await fileExists(templatePath))) {
      return undefined;
    }

    return fs.readFile(templatePath, "utf8");
  }

  public async readContainerInspect(): Promise<Docker.ContainerInspectInfo | undefined> {
    return this.findWolfContainerInspect();
  }

  public async applyPatch(
    patch: RuntimeEnvPatch,
    restartOnly = false
  ): Promise<ValidationMessage[]> {
    const messages: ValidationMessage[] = [];
    const containerInspect = await this.findWolfContainerInspect();
    if (!containerInspect) {
      messages.push({
        path: "runtime",
        level: "warning",
        message: "Runtime patch skipped because no Wolf container could be discovered."
      });
      return messages;
    }

    if (Object.keys(patch).length === 0 && restartOnly) {
      await this.dockerAdapter.restartContainer(containerInspect.Id);
      messages.push({
        path: "runtime",
        level: "info",
        message: `Restarted Wolf container "${containerInspect.Name.replace(/^\//, "")}".`
      });
      return messages;
    }

    const templatePath = await this.findTemplatePath(containerInspect.Name.replace(/^\//, ""));
    if (templatePath && (await fileExists(templatePath))) {
      const existingTemplate = await fs.readFile(templatePath, "utf8");
      const nextTemplate = this.patchTemplate(existingTemplate, patch);
      await atomicWriteFile(templatePath, nextTemplate);
      messages.push({
        path: "runtime.template",
        level: "info",
        message: `Updated template file at ${templatePath}.`
      });
    }

    const createOptions = this.buildCreateOptions(containerInspect, patch);
    await this.dockerAdapter.stopContainer(containerInspect.Id);
    await this.dockerAdapter.removeContainer(containerInspect.Id);

    const createdContainer = await this.dockerAdapter.createContainer(createOptions);
    await createdContainer.start();

    messages.push({
      path: "runtime.container",
      level: "info",
      message: `Recreated Wolf container "${createOptions.name ?? containerInspect.Name.replace(/^\//, "")}".`
    });

    return messages;
  }

  public runtimeDiff(before: RuntimeSnapshot, patch: RuntimeEnvPatch): string {
    const lines: string[] = [];
    for (const key of WOLF_RUNTIME_ENV_KEYS) {
      const previous = before.env[key];
      const next = patch[key];
      if (next !== undefined && previous !== next) {
        lines.push(`${key}: ${previous ?? "<unset>"} -> ${next}`);
      }
    }

    return lines.length > 0 ? lines.join("\n") : "No runtime changes.";
  }

  public containerInspectToCreateOptions(
    inspect: Docker.ContainerInspectInfo
  ): Docker.ContainerCreateOptions {
    const networks = inspect.NetworkSettings.Networks as
      | Record<
          string,
          {
            Aliases?: string[];
            IPAMConfig?: Record<string, string> | undefined;
            Links?: string[] | undefined;
          }
        >
      | undefined;

    const endpointConfig = networks
      ? Object.fromEntries(
          Object.entries(networks).map(([name, network]) => [
            name,
            {
              Aliases: network.Aliases,
              IPAMConfig: network.IPAMConfig,
              Links: network.Links
            }
          ])
        )
      : undefined;

    const hostConfig = inspect.HostConfig as {
      Binds?: string[];
      NetworkMode?: string;
      PortBindings?: Record<string, Array<{ HostPort?: string; HostIp?: string }>>;
      RestartPolicy?: { Name?: string; MaximumRetryCount?: number };
      ExtraHosts?: string[];
      Devices?: Array<Record<string, string>>;
      DeviceRequests?: Array<Record<string, unknown>>;
      Privileged?: boolean;
      CapAdd?: string[];
      SecurityOpt?: string[];
      ShmSize?: number;
      IpcMode?: string;
      Runtime?: string;
      Tmpfs?: Record<string, string>;
    };

    return {
      name: inspect.Name.replace(/^\//, ""),
      Image: inspect.Config.Image,
      Cmd: inspect.Config.Cmd,
      Env: inspect.Config.Env,
      Entrypoint: inspect.Config.Entrypoint,
      ExposedPorts: inspect.Config.ExposedPorts,
      HostConfig: {
        Binds: hostConfig.Binds,
        NetworkMode: hostConfig.NetworkMode,
        PortBindings: hostConfig.PortBindings,
        RestartPolicy: hostConfig.RestartPolicy?.Name
          ? {
              Name: hostConfig.RestartPolicy.Name,
              MaximumRetryCount: hostConfig.RestartPolicy.MaximumRetryCount
            }
          : undefined,
        ExtraHosts: hostConfig.ExtraHosts,
        Devices: hostConfig.Devices,
        DeviceRequests: hostConfig.DeviceRequests,
        Privileged: hostConfig.Privileged,
        CapAdd: hostConfig.CapAdd,
        SecurityOpt: hostConfig.SecurityOpt,
        ShmSize: hostConfig.ShmSize,
        IpcMode: hostConfig.IpcMode,
        Runtime: hostConfig.Runtime,
        Tmpfs: hostConfig.Tmpfs
      },
      Labels: inspect.Config.Labels,
      WorkingDir: inspect.Config.WorkingDir,
      User: inspect.Config.User,
      Tty: inspect.Config.Tty,
      OpenStdin: inspect.Config.OpenStdin,
      StdinOnce: inspect.Config.StdinOnce,
      AttachStdin: inspect.Config.AttachStdin,
      AttachStdout: inspect.Config.AttachStdout,
      AttachStderr: inspect.Config.AttachStderr,
      NetworkingConfig: endpointConfig ? { EndpointsConfig: endpointConfig } : undefined
    };
  }

  private buildCreateOptions(
    inspect: Docker.ContainerInspectInfo,
    patch: RuntimeEnvPatch
  ): Docker.ContainerCreateOptions {
    const baseOptions = this.containerInspectToCreateOptions(inspect);
    const envMap = this.pickWolfEnv(inspect.Config.Env ?? []);
    for (const [key, value] of Object.entries(patch)) {
      if (value !== undefined) {
        envMap[key as WolfRuntimeEnvKey] = value;
      }
    }

    const passthrough = (inspect.Config.Env ?? []).filter((entry) => {
      const separatorIndex = entry.indexOf("=");
      const key = separatorIndex === -1 ? entry : entry.slice(0, separatorIndex);
      return !WOLF_RUNTIME_ENV_KEYS.includes(key as WolfRuntimeEnvKey);
    });

    baseOptions.Env = [
      ...passthrough,
      ...Object.entries(envMap).map(([key, value]) => `${key}=${value}`)
    ];
    return baseOptions;
  }

  private patchTemplate(templateXml: string, patch: RuntimeEnvPatch): string {
    const parsed = this.xmlParser.parse(templateXml) as TemplateContainerNode;
    const configNodes = parsed.Container.Config;

    const nodes = Array.isArray(configNodes)
      ? [...configNodes]
      : configNodes
        ? [configNodes]
        : [];

    for (const [key, value] of Object.entries(patch)) {
      if (value === undefined) {
        continue;
      }

      const existingNode = nodes.find(
        (node) => node["@_Type"] === "Variable" && node["@_Target"] === key
      );

      if (existingNode) {
        existingNode["#text"] = value;
      } else {
        nodes.push({
          "@_Name": key,
          "@_Target": key,
          "@_Type": "Variable",
          "@_Description": `Managed by Wolf Config Pal: ${key}`,
          "@_Display": "always",
          "#text": value
        } satisfies TemplateConfigNode);
      }
    }

    parsed.Container.Config = nodes;
    return this.xmlBuilder.build(parsed);
  }

  private pickWolfEnv(sourceEnv: string[]): Partial<Record<WolfRuntimeEnvKey, string>> {
    const envMap: Partial<Record<WolfRuntimeEnvKey, string>> = {};
    for (const entry of sourceEnv) {
      const separatorIndex = entry.indexOf("=");
      if (separatorIndex === -1) {
        continue;
      }

      const key = entry.slice(0, separatorIndex);
      const value = entry.slice(separatorIndex + 1);
      if (WOLF_RUNTIME_ENV_KEYS.includes(key as WolfRuntimeEnvKey)) {
        envMap[key as WolfRuntimeEnvKey] = value;
      }
    }

    return envMap;
  }

  private async findWolfContainerInspect(): Promise<Docker.ContainerInspectInfo | undefined> {
    const runtimeContext = getRuntimeContext();
    const containers = await this.dockerAdapter.listContainers().catch(() => []);

    const byName = runtimeContext.wolfContainerName
      ? containers.find((container) =>
          container.Names.some((name) => name.replace(/^\//, "") === runtimeContext.wolfContainerName)
        )
      : undefined;

    const candidates = byName ? [byName] : containers.filter((container) => this.isWolfCandidate(container));
    for (const candidate of candidates) {
      const inspect = await this.dockerAdapter.inspectContainer(candidate.Id).catch(() => undefined);
      if (!inspect) {
        continue;
      }

      if (byName) {
        return inspect;
      }

      const env = this.pickWolfEnv(inspect.Config.Env ?? []);
      if (env.WOLF_CFG_FILE || inspect.Config.Image.toLowerCase().includes("wolf")) {
        return inspect;
      }
    }

    return undefined;
  }

  private isWolfCandidate(container: Docker.ContainerInfo): boolean {
    return container.Names.some((name) => name.toLowerCase().includes("wolf")) ||
      container.Image.toLowerCase().includes("games-on-whales/wolf");
  }

  private async findTemplatePath(containerName: string): Promise<string | null> {
    const { templateDirectories } = getRuntimeContext();
    for (const directory of templateDirectories) {
      try {
        const entries = await fs.readdir(directory);
        for (const entry of entries) {
          if (!entry.endsWith(".xml")) {
            continue;
          }

          const fullPath = path.join(directory, entry);
          const contents = await fs.readFile(fullPath, "utf8");
          if (contents.includes(`<Name>${containerName}</Name>`)) {
            return fullPath;
          }
        }
      } catch {
        continue;
      }
    }

    return null;
  }

  private async isWritable(targetPath: string): Promise<boolean> {
    try {
      await fs.access(targetPath, fs.constants.W_OK);
      return true;
    } catch {
      return false;
    }
  }
}
