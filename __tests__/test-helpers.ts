import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

export async function createTempDirectory(prefix: string): Promise<string> {
  return fs.mkdtemp(path.join(os.tmpdir(), prefix));
}

export async function writeTempConfig(directory: string, contents: string): Promise<string> {
  const configPath = path.join(directory, "config.toml");
  await fs.writeFile(configPath, contents, "utf8");
  return configPath;
}

export function withEnv<T>(key: string, value: string | undefined, fn: () => Promise<T>): Promise<T> {
  const previousValue = process.env[key];
  if (value === undefined) {
    delete process.env[key];
  } else {
    process.env[key] = value;
  }

  return fn().finally(() => {
    if (previousValue === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = previousValue;
    }
  });
}
