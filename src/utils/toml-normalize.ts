import type { TomlValue } from "@/types/wolf";

export function normalizeTomlValue(input: unknown): TomlValue {
  if (
    input === null ||
    typeof input === "string" ||
    typeof input === "number" ||
    typeof input === "boolean"
  ) {
    return input;
  }

  if (Array.isArray(input)) {
    return input.map((entry) => normalizeTomlValue(entry));
  }

  if (typeof input === "object") {
    const output: Record<string, TomlValue> = {};
    for (const [key, value] of Object.entries(input)) {
      output[key] = normalizeTomlValue(value);
    }
    return output;
  }

  return "";
}
