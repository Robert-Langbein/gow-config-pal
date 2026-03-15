import type {
  AppEnvFieldDefinition,
  DockerEnvIssue,
  ParsedDockerEnvEntry,
  RunnerConfig
} from "@/types/wolf";
import { APP_ENV_FIELD_DEFINITIONS } from "@/utils/constants";

function normalizePattern(value: string): string {
  return value.trim().toLowerCase();
}

function imageMatchesDefinition(definition: AppEnvFieldDefinition, image?: string): boolean {
  if (!definition.imagePatterns || definition.imagePatterns.length === 0) {
    return true;
  }

  if (!image) {
    return false;
  }

  const normalizedImage = normalizePattern(image);
  return definition.imagePatterns.some((pattern) => normalizedImage.includes(normalizePattern(pattern)));
}

export function matchesAppEnvDefinition(
  definition: AppEnvFieldDefinition,
  runnerType: RunnerConfig["type"],
  image?: string
): boolean {
  if (definition.runnerTypes && !definition.runnerTypes.includes(runnerType)) {
    return false;
  }

  return imageMatchesDefinition(definition, image);
}

export function getAppEnvFieldDefinition(
  key: string,
  runnerType: RunnerConfig["type"] = "docker",
  image?: string
): AppEnvFieldDefinition | undefined {
  return APP_ENV_FIELD_DEFINITIONS.find(
    (definition) => definition.key === key && matchesAppEnvDefinition(definition, runnerType, image)
  );
}

export function getAvailableAppEnvDefinitions(
  runnerType: RunnerConfig["type"],
  image?: string
): AppEnvFieldDefinition[] {
  return APP_ENV_FIELD_DEFINITIONS.filter((definition) =>
    matchesAppEnvDefinition(definition, runnerType, image)
  );
}

export function parseDockerEnv(
  envLines: string[],
  image?: string
): { entries: ParsedDockerEnvEntry[]; issues: DockerEnvIssue[] } {
  const keyCounts = new Map<string, number>();

  for (const raw of envLines) {
    const separatorIndex = raw.indexOf("=");
    if (separatorIndex <= 0) {
      continue;
    }

    const key = raw.slice(0, separatorIndex);
    keyCounts.set(key, (keyCounts.get(key) ?? 0) + 1);
  }

  const issues: DockerEnvIssue[] = [];
  const entries = envLines.map((raw, index) => {
    const separatorIndex = raw.indexOf("=");
    const malformed = separatorIndex <= 0;
    const key = malformed ? null : raw.slice(0, separatorIndex);
    const value = malformed ? "" : raw.slice(separatorIndex + 1);
    const duplicate = key ? (keyCounts.get(key) ?? 0) > 1 : false;
    const definition = key ? getAppEnvFieldDefinition(key, "docker", image) : undefined;

    if (malformed) {
      issues.push({
        type: "malformed",
        index,
        raw
      });
    } else if (duplicate) {
      issues.push({
        type: "duplicate",
        index,
        raw,
        key: key ?? undefined
      });
    }

    return {
      index,
      raw,
      key,
      value,
      malformed,
      duplicate,
      definition
    } satisfies ParsedDockerEnvEntry;
  });

  return {
    entries,
    issues
  };
}

export function serializeDockerEnv(
  entries: Array<Pick<ParsedDockerEnvEntry, "raw" | "key" | "value" | "malformed">>
): string[] {
  return entries.map((entry) =>
    entry.malformed || entry.key === null ? entry.raw : `${entry.key}=${entry.value}`
  );
}

export function replaceDockerEnvEntry(
  envLines: string[],
  index: number,
  nextKey: string,
  nextValue: string
): string[] {
  const nextEnv = [...envLines];
  const sanitizedKey = nextKey.replaceAll("=", "").trim();
  nextEnv[index] = sanitizedKey.length > 0 ? `${sanitizedKey}=${nextValue}` : `=${nextValue}`;
  return nextEnv;
}

export function appendDockerEnvEntry(envLines: string[], key: string, value: string): string[] {
  const sanitizedKey = key.replaceAll("=", "").trim();
  if (sanitizedKey.length === 0) {
    return envLines;
  }

  return [...envLines, `${sanitizedKey}=${value}`];
}

export function removeDockerEnvEntry(envLines: string[], index: number): string[] {
  return envLines.filter((_, currentIndex) => currentIndex !== index);
}

export function hasDockerEnvKey(envLines: string[], key: string): boolean {
  return parseDockerEnv(envLines).entries.some((entry) => entry.key === key);
}

export function getDockerEnvValue(envLines: string[], key: string): string | undefined {
  const entries = parseDockerEnv(envLines).entries;
  const match = [...entries].reverse().find((entry) => entry.key === key);
  return match?.value;
}

export function setDockerEnvValue(envLines: string[], key: string, value: string): string[] {
  const nextEnv = [...envLines];
  let replaced = false;

  for (let index = 0; index < nextEnv.length; index += 1) {
    const raw = nextEnv[index];
    const separatorIndex = raw.indexOf("=");
    if (separatorIndex <= 0) {
      continue;
    }

    if (raw.slice(0, separatorIndex) === key) {
      if (!replaced) {
        nextEnv[index] = `${key}=${value}`;
        replaced = true;
        continue;
      }

      nextEnv.splice(index, 1);
      index -= 1;
    }
  }

  if (!replaced) {
    nextEnv.push(`${key}=${value}`);
  }

  return nextEnv;
}

export function removeDockerEnvKey(envLines: string[], key: string): string[] {
  return envLines.filter((raw) => {
    const separatorIndex = raw.indexOf("=");
    return separatorIndex <= 0 || raw.slice(0, separatorIndex) !== key;
  });
}
