import { describe, expect, it } from "vitest";

import type { DockerRunner, GraphicDeviceInfo } from "@/types/wolf";
import {
  getDockerBaseCreateNvidiaDeviceIds,
  getDockerRunnerGraphicDeviceId,
  patchDockerRunnerGraphicDevice
} from "@/utils/docker-runner";

const baseRunner: DockerRunner = {
  type: "docker",
  name: "WolfSteam",
  image: "ghcr.io/games-on-whales/steam:edge",
  mounts: [],
  env: ["RUN_SWAY=true"],
  devices: [],
  ports: [],
  base_create_json: JSON.stringify(
    {
      HostConfig: {
        DeviceRequests: [
          {
            Driver: "nvidia",
            DeviceIDs: ["GPU-old"],
            Capabilities: [["gpu"], ["utility"], ["compute"]]
          }
        ]
      }
    },
    null,
    2
  )
};

const graphicDevice: GraphicDeviceInfo = {
  id: "GPU-123",
  name: "NVIDIA RTX 6000 Ada",
  label: "NVIDIA RTX 6000 Ada • nvidia • 0000:65:00.0 • 1 render node",
  vendorName: "NVIDIA",
  vendorId: "0x10de",
  driverName: "nvidia",
  devicePath: "/sys/devices/pci0000:65/0000:65:00.0",
  pciBusId: "0000:65:00.0",
  nvidiaName: "NVIDIA RTX 6000 Ada",
  nvidiaUuid: "GPU-123",
  manageable: true,
  renderNodes: []
};

describe("docker runner helpers", () => {
  it("synchronizes NVIDIA env and DeviceRequests when a graphic device is selected", () => {
    const patchedRunner = patchDockerRunnerGraphicDevice(baseRunner, graphicDevice);

    expect(getDockerRunnerGraphicDeviceId(patchedRunner)).toBe("GPU-123");
    expect(patchedRunner.env).toContain("NVIDIA_VISIBLE_DEVICES=GPU-123");
    expect(getDockerBaseCreateNvidiaDeviceIds(patchedRunner.base_create_json)).toEqual(["GPU-123"]);
  });

  it("removes managed NVIDIA settings when the graphic device is cleared", () => {
    const runnerWithSelection = patchDockerRunnerGraphicDevice(baseRunner, graphicDevice);
    const clearedRunner = patchDockerRunnerGraphicDevice(runnerWithSelection, undefined);

    expect(getDockerRunnerGraphicDeviceId(clearedRunner)).toBeUndefined();
    expect(clearedRunner.env.some((entry) => entry.startsWith("NVIDIA_VISIBLE_DEVICES="))).toBe(false);
    expect(getDockerBaseCreateNvidiaDeviceIds(clearedRunner.base_create_json)).toEqual([]);
  });
});
