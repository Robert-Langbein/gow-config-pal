import type {
  DockerBaseCreateConfig,
  DockerDeviceRequest,
  DockerRunner,
  GraphicDeviceInfo
} from "@/types/wolf";
import { getDockerEnvValue, removeDockerEnvKey, setDockerEnvValue } from "@/utils/app-env";

interface ParseDockerBaseCreateJsonResult {
  value?: DockerBaseCreateConfig;
  error?: string;
}

const DEFAULT_NVIDIA_DEVICE_REQUEST: DockerDeviceRequest = {
  Driver: "nvidia",
  DeviceIDs: [],
  Capabilities: [["gpu"], ["utility"], ["compute"]]
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function hasKeys(value: Record<string, unknown>): boolean {
  return Object.keys(value).length > 0;
}

function isNvidiaRequest(request: DockerDeviceRequest): boolean {
  return request.Driver?.toLowerCase() === "nvidia";
}

export function parseDockerBaseCreateJson(raw: string | undefined): ParseDockerBaseCreateJsonResult {
  if (!raw || raw.trim().length === 0) {
    return { value: undefined };
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!isRecord(parsed)) {
      return {
        error: "base_create_json must contain a JSON object."
      };
    }

    return {
      value: parsed as DockerBaseCreateConfig
    };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "base_create_json is not valid JSON."
    };
  }
}

export function getDockerRunnerGraphicDeviceId(runner: DockerRunner): string | undefined {
  const envValue = getDockerEnvValue(runner.env, "NVIDIA_VISIBLE_DEVICES");
  if (envValue) {
    return envValue;
  }

  const ids = getDockerBaseCreateNvidiaDeviceIds(runner.base_create_json);

  return ids[0];
}

export function getDockerBaseCreateNvidiaDeviceIds(raw: string | undefined): string[] {
  const baseCreateJson = parseDockerBaseCreateJson(raw).value;
  return (
    baseCreateJson?.HostConfig?.DeviceRequests
      ?.filter(isNvidiaRequest)
      .flatMap((request) => request.DeviceIDs ?? []) ?? []
  );
}

export function patchDockerRunnerGraphicDevice(
  runner: DockerRunner,
  device: GraphicDeviceInfo | undefined
): DockerRunner {
  const nextEnv = device?.nvidiaUuid
    ? setDockerEnvValue(runner.env, "NVIDIA_VISIBLE_DEVICES", device.nvidiaUuid)
    : removeDockerEnvKey(runner.env, "NVIDIA_VISIBLE_DEVICES");

  const parsedBaseCreateJson = parseDockerBaseCreateJson(runner.base_create_json);
  if (parsedBaseCreateJson.error) {
    return {
      ...runner,
      env: nextEnv
    };
  }

  const baseCreateJson = parsedBaseCreateJson.value ?? {};
  const hostConfig = isRecord(baseCreateJson.HostConfig)
    ? { ...baseCreateJson.HostConfig }
    : {};
  const existingRequests = Array.isArray(hostConfig.DeviceRequests)
    ? hostConfig.DeviceRequests.map((request) => ({ ...request }))
    : [];

  let nextRequests = existingRequests.filter((request): request is DockerDeviceRequest => isRecord(request));

  const nvidiaUuid = device?.nvidiaUuid;

  if (nvidiaUuid) {
    let updated = false;
    nextRequests = nextRequests.map((request) => {
      if (!isNvidiaRequest(request)) {
        return request;
      }

      updated = true;
      return {
        ...request,
        DeviceIDs: [nvidiaUuid]
      };
    });

    if (!updated) {
      nextRequests.push({
        ...DEFAULT_NVIDIA_DEVICE_REQUEST,
        DeviceIDs: [nvidiaUuid]
      });
    }
  } else {
    nextRequests = nextRequests.filter((request) => !isNvidiaRequest(request));
  }

  if (nextRequests.length > 0) {
    hostConfig.DeviceRequests = nextRequests;
  } else {
    delete hostConfig.DeviceRequests;
  }

  const nextBaseCreateJson: DockerBaseCreateConfig = { ...baseCreateJson };
  if (hasKeys(hostConfig)) {
    nextBaseCreateJson.HostConfig = hostConfig;
  } else {
    delete nextBaseCreateJson.HostConfig;
  }

  return {
    ...runner,
    env: nextEnv,
    base_create_json: hasKeys(nextBaseCreateJson)
      ? JSON.stringify(nextBaseCreateJson, null, 2)
      : undefined
  };
}
