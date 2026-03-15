import type { GraphicDeviceInfo, RenderNodeInfo } from "@/types/wolf";

export function formatRenderNodeLabel(node: RenderNodeInfo): string {
  return node.label;
}

export function formatGraphicDeviceLabel(device: GraphicDeviceInfo): string {
  return device.label;
}

export function findGraphicDeviceByRenderNode(
  devices: GraphicDeviceInfo[],
  renderNodePath: string | undefined
): GraphicDeviceInfo | undefined {
  if (!renderNodePath) {
    return undefined;
  }

  return devices.find((device) =>
    device.renderNodes.some((renderNode) => renderNode.path === renderNodePath)
  );
}

export function findGraphicDeviceById(
  devices: GraphicDeviceInfo[],
  deviceId: string | undefined
): GraphicDeviceInfo | undefined {
  if (!deviceId) {
    return undefined;
  }

  return devices.find(
    (device) => device.id === deviceId || device.nvidiaUuid === deviceId || device.devicePath === deviceId
  );
}
