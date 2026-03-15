import path from "node:path";

import { DEFAULT_CONFIG_VERSION } from "@/utils/constants";

export interface AppRuntimeContext {
  configFilePath: string;
  backupDirectory: string;
  templateDirectories: string[];
  allowedRoots: string[];
  wolfContainerName?: string;
}

export function getRuntimeContext(): AppRuntimeContext {
  const configFilePath = process.env.WCP_CONFIG_FILE ?? path.resolve(process.cwd(), "config.toml");
  const configDirectory = path.dirname(configFilePath);

  const templateDirectories = (
    process.env.WCP_DOCKER_TEMPLATE_DIRS ??
    "/boot/config/plugins/dockerMan/templates-user,/boot/config/plugins/dockerMan/templates"
  )
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);

  const extraRoots = (process.env.WCP_ALLOWED_ROOTS ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);

  return {
    configFilePath,
    backupDirectory:
      process.env.WCP_BACKUP_DIR ?? path.join(configDirectory, ".wolf-config-pal-backups"),
    templateDirectories,
    allowedRoots: [
      "/mnt/user",
      "/mnt/cache",
      "/boot/config",
      configDirectory,
      ...templateDirectories,
      ...extraRoots
    ],
    wolfContainerName: process.env.WCP_WOLF_CONTAINER_NAME,
  };
}

export function getDefaultWolfConfig() {
  return {
    hostname: "Wolf",
    uuid: crypto.randomUUID(),
    config_version: DEFAULT_CONFIG_VERSION,
    paired_clients: [],
    profiles: [],
    gstreamer: {
      video: {
        default_source: "",
        default_sink: "",
        defaults: {},
        av1_encoders: [],
        hevc_encoders: [],
        h264_encoders: []
      },
      audio: {
        default_source: "",
        default_audio_params: "",
        default_opus_encoder: "",
        default_sink: ""
      }
    }
  };
}
