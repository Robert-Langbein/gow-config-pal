import fs from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

import type { GraphicDeviceInfo, RenderNodeInfo } from "@/types/wolf";

const execFileAsync = promisify(execFile);

const VENDOR_NAMES: Record<string, string> = {
  "0x10de": "NVIDIA",
  "0x1002": "AMD",
  "0x1022": "AMD",
  "0x8086": "Intel"
};

interface NvidiaGpuDetails {
  name: string;
  pciBusId: string;
  uuid: string;
}

interface RawRenderNodeInfo {
  driverName?: string;
  groupKey: string;
  id: string;
  name: string;
  path: string;
  pciBusId?: string;
  selected: boolean;
  sysDevicePath?: string;
  vendorId?: string;
  vendorName: string;
}

function parseCsvLine(input: string): string[] {
  const values: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let index = 0; index < input.length; index += 1) {
    const character = input[index];

    if (character === "\"") {
      const nextCharacter = input[index + 1];
      if (inQuotes && nextCharacter === "\"") {
        current += "\"";
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (character === "," && !inQuotes) {
      values.push(current.trim());
      current = "";
      continue;
    }

    current += character;
  }

  values.push(current.trim());
  return values;
}

function normalizePciBusId(value: string | null | undefined): string | undefined {
  if (!value) {
    return undefined;
  }

  const match = value.trim().toLowerCase().match(/([0-9a-f]{4,8}):([0-9a-f]{2}):([0-9a-f]{2}\.[0-7])/);
  if (!match) {
    return value.trim().toLowerCase();
  }

  return `${match[1].slice(-4)}:${match[2]}:${match[3]}`;
}

function buildGraphicDeviceName(
  rawRenderNode: RawRenderNodeInfo,
  nvidiaDetails: NvidiaGpuDetails | undefined
): string {
  if (nvidiaDetails?.name) {
    return nvidiaDetails.name;
  }

  if (rawRenderNode.pciBusId) {
    return `${rawRenderNode.vendorName} ${rawRenderNode.pciBusId}`;
  }

  return `${rawRenderNode.vendorName} Graphics Device`;
}

function buildGraphicDeviceLabel(
  deviceName: string,
  rawRenderNode: RawRenderNodeInfo,
  renderNodeCount: number
): string {
  const details = [rawRenderNode.driverName, rawRenderNode.pciBusId]
    .filter((value): value is string => Boolean(value))
    .join(" • ");

  const countLabel = `${renderNodeCount} render node${renderNodeCount === 1 ? "" : "s"}`;
  return [deviceName, details, countLabel].filter(Boolean).join(" • ");
}

function buildRenderNodeLabel(renderNode: RawRenderNodeInfo, graphicDeviceName: string): string {
  const details = [renderNode.path, renderNode.driverName].filter((value): value is string => Boolean(value));
  return `${graphicDeviceName} • ${renderNode.name}${details.length > 0 ? ` • ${details.join(" • ")}` : ""}`;
}

export class GpuDetectionService {
  public async getInventory(selectedRenderNodePath?: string): Promise<{
    graphicDevices: GraphicDeviceInfo[];
    renderNodes: RenderNodeInfo[];
  }> {
    const drmDirectory = "/sys/class/drm";

    try {
      const [entries, nvidiaDetailsByPciBusId] = await Promise.all([
        fs.readdir(drmDirectory),
        this.getNvidiaDetailsByPciBusId()
      ]);
      const renderEntries = entries.filter((entry) => /^renderD\d+$/.test(entry));
      const rawRenderNodes = await Promise.all(
        renderEntries.map((name) => this.readRawRenderNodeInfo(drmDirectory, name, selectedRenderNodePath))
      );

      const groupedRenderNodes = new Map<string, RawRenderNodeInfo[]>();
      for (const rawRenderNode of rawRenderNodes) {
        const bucket = groupedRenderNodes.get(rawRenderNode.groupKey) ?? [];
        bucket.push(rawRenderNode);
        groupedRenderNodes.set(rawRenderNode.groupKey, bucket);
      }

      const graphicDevices = new Map<string, GraphicDeviceInfo>();

      for (const [groupKey, nodes] of groupedRenderNodes.entries()) {
        const primaryNode = nodes[0];
        const nvidiaDetails = primaryNode.pciBusId
          ? nvidiaDetailsByPciBusId.get(primaryNode.pciBusId)
          : undefined;
        const name = buildGraphicDeviceName(primaryNode, nvidiaDetails);
        const renderNodes: RenderNodeInfo[] = nodes
          .map((node) => ({
            id: node.id,
            path: node.path,
            name: node.name,
            label: buildRenderNodeLabel(node, name),
            vendorName: node.vendorName,
            vendorId: node.vendorId,
            driverName: node.driverName,
            devicePath: node.sysDevicePath,
            pciBusId: node.pciBusId,
            graphicDeviceId: nvidiaDetails?.uuid ?? primaryNode.sysDevicePath ?? groupKey,
            graphicDeviceLabel: name,
            selected: node.selected
          }))
          .sort((left, right) => left.name.localeCompare(right.name));

        const deviceId = nvidiaDetails?.uuid ?? primaryNode.sysDevicePath ?? groupKey;
        graphicDevices.set(deviceId, {
          id: deviceId,
          name,
          label: buildGraphicDeviceLabel(name, primaryNode, renderNodes.length),
          vendorName: primaryNode.vendorName,
          vendorId: primaryNode.vendorId,
          driverName: primaryNode.driverName,
          devicePath: primaryNode.sysDevicePath,
          pciBusId: primaryNode.pciBusId,
          nvidiaName: nvidiaDetails?.name,
          nvidiaUuid: nvidiaDetails?.uuid,
          manageable: Boolean(nvidiaDetails?.uuid),
          renderNodes,
          selected: renderNodes.some((renderNode) => renderNode.selected)
        });
      }

      const sortedGraphicDevices = [...graphicDevices.values()].sort((left, right) =>
        left.label.localeCompare(right.label)
      );

      return {
        graphicDevices: sortedGraphicDevices,
        renderNodes: sortedGraphicDevices.flatMap((device) => device.renderNodes)
      };
    } catch {
      return {
        graphicDevices: [],
        renderNodes: []
      };
    }
  }

  public async getRenderNodes(selectedPath?: string): Promise<RenderNodeInfo[]> {
    return (await this.getInventory(selectedPath)).renderNodes;
  }

  public async getGraphicDevices(selectedPath?: string): Promise<GraphicDeviceInfo[]> {
    return (await this.getInventory(selectedPath)).graphicDevices;
  }

  private async readRawRenderNodeInfo(
    drmDirectory: string,
    name: string,
    selectedRenderNodePath?: string
  ): Promise<RawRenderNodeInfo> {
    const sysPath = path.join(drmDirectory, name);
    const devicePath = path.join(sysPath, "device");
    const vendorId = await this.readOptional(path.join(devicePath, "vendor"));
    const driverPath = await this.realPathOptional(path.join(devicePath, "driver"));
    const sysDevicePath = await this.realPathOptional(devicePath);
    const pciBusId = normalizePciBusId(sysDevicePath ? path.basename(sysDevicePath) : undefined);

    return {
      groupKey: sysDevicePath ?? name,
      id: name,
      name,
      path: `/dev/dri/${name}`,
      vendorName: VENDOR_NAMES[vendorId ?? ""] ?? "Unknown",
      vendorId: vendorId ?? undefined,
      driverName: driverPath ? path.basename(driverPath) : undefined,
      sysDevicePath: sysDevicePath ?? undefined,
      pciBusId,
      selected: selectedRenderNodePath === `/dev/dri/${name}`
    };
  }

  private async getNvidiaDetailsByPciBusId(): Promise<Map<string, NvidiaGpuDetails>> {
    try {
      const { stdout } = await execFileAsync("nvidia-smi", [
        "--query-gpu=uuid,name,pci.bus_id",
        "--format=csv,noheader"
      ]);
      const details = new Map<string, NvidiaGpuDetails>();

      for (const line of stdout.split(/\r?\n/).map((entry) => entry.trim()).filter(Boolean)) {
        const [uuid, name, pciBusId] = parseCsvLine(line);
        const normalizedPciBusId = normalizePciBusId(pciBusId);
        if (!uuid || !name || !normalizedPciBusId) {
          continue;
        }

        details.set(normalizedPciBusId, {
          uuid,
          name,
          pciBusId: normalizedPciBusId
        });
      }

      return details;
    } catch {
      return new Map();
    }
  }

  private async readOptional(targetPath: string): Promise<string | null> {
    try {
      return (await fs.readFile(targetPath, "utf8")).trim();
    } catch {
      return null;
    }
  }

  private async realPathOptional(targetPath: string): Promise<string | null> {
    try {
      return await fs.realpath(targetPath);
    } catch {
      return null;
    }
  }
}
