import fs from "node:fs/promises";
import path from "node:path";

export async function fileExists(targetPath: string): Promise<boolean> {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

export async function ensureDirectory(targetPath: string): Promise<void> {
  await fs.mkdir(targetPath, { recursive: true });
}

export async function atomicWriteFile(targetPath: string, contents: string): Promise<void> {
  const directory = path.dirname(targetPath);
  await ensureDirectory(directory);
  const tempPath = path.join(
    directory,
    `.${path.basename(targetPath)}.${process.pid}.${Date.now()}.tmp`
  );

  await fs.writeFile(tempPath, contents, "utf8");
  await fs.rename(tempPath, targetPath);
}

export function extName(targetPath: string): string | null {
  const extension = path.extname(targetPath);
  return extension.length > 0 ? extension.toLowerCase() : null;
}
