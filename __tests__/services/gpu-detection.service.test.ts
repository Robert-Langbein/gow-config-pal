import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const fs = {
    readdir: vi.fn(),
    readFile: vi.fn(),
    realpath: vi.fn()
  };
  const execFile = vi.fn();
  const execFileAsync = vi.fn();

  Object.defineProperty(execFile, Symbol.for("nodejs.util.promisify.custom"), {
    value: execFileAsync
  });

  return {
    fs,
    execFile,
    execFileAsync
  };
});

vi.mock("node:fs/promises", () => ({
  default: mocks.fs
}));

vi.mock("node:child_process", () => ({
  default: {
    execFile: mocks.execFile
  },
  execFile: mocks.execFile
}));

import { GpuDetectionService } from "@/services/gpu-detection.service";

describe("GpuDetectionService", () => {
  beforeEach(() => {
    mocks.fs.readdir.mockReset();
    mocks.fs.readFile.mockReset();
    mocks.fs.realpath.mockReset();
    mocks.execFile.mockReset();
    mocks.execFileAsync.mockReset();
  });

  it("groups DRM render nodes into a single physical graphic device without NVIDIA enrichment", async () => {
    mocks.fs.readdir.mockResolvedValue(["card0", "renderD129", "renderD128"]);
    mocks.fs.readFile.mockImplementation((targetPath: string) => {
      if (targetPath.endsWith("/vendor")) {
        return "0x10de\n";
      }

      throw new Error(`Unexpected readFile path: ${targetPath}`);
    });
    mocks.fs.realpath.mockImplementation((targetPath: string) => {
      if (targetPath.endsWith("/driver")) {
        return "/sys/bus/pci/drivers/nvidia";
      }

      if (targetPath.includes("renderD128/device") || targetPath.includes("renderD129/device")) {
        return "/sys/devices/pci0000:65/0000:65:00.0";
      }

      throw new Error(`Unexpected realpath: ${targetPath}`);
    });
    mocks.execFileAsync.mockRejectedValue(new Error("nvidia-smi unavailable"));

    const inventory = await new GpuDetectionService().getInventory("/dev/dri/renderD128");

    expect(inventory.graphicDevices).toHaveLength(1);
    expect(inventory.graphicDevices[0]).toMatchObject({
      vendorName: "NVIDIA",
      manageable: false,
      pciBusId: "0000:65:00.0"
    });
    expect(inventory.renderNodes).toHaveLength(2);
    expect(inventory.renderNodes[0].selected).toBe(true);
    expect(inventory.renderNodes[0].graphicDeviceId).toBe(
      "/sys/devices/pci0000:65/0000:65:00.0"
    );
  });

  it("enriches graphic devices with NVIDIA UUID and model name when nvidia-smi is available", async () => {
    mocks.fs.readdir.mockResolvedValue(["renderD128"]);
    mocks.fs.readFile.mockImplementation((targetPath: string) => {
      if (targetPath.endsWith("/vendor")) {
        return "0x10de\n";
      }

      throw new Error(`Unexpected readFile path: ${targetPath}`);
    });
    mocks.fs.realpath.mockImplementation((targetPath: string) => {
      if (targetPath.endsWith("/driver")) {
        return "/sys/bus/pci/drivers/nvidia";
      }

      if (targetPath.includes("renderD128/device")) {
        return "/sys/devices/pci0000:65/0000:65:00.0";
      }

      throw new Error(`Unexpected realpath: ${targetPath}`);
    });
    mocks.execFileAsync.mockResolvedValue({
      stdout: "GPU-123, NVIDIA RTX 6000 Ada, 00000000:65:00.0\n",
      stderr: ""
    });

    const inventory = await new GpuDetectionService().getInventory("/dev/dri/renderD128");

    expect(inventory.graphicDevices[0]).toMatchObject({
      id: "GPU-123",
      manageable: true,
      nvidiaUuid: "GPU-123",
      nvidiaName: "NVIDIA RTX 6000 Ada"
    });
    expect(inventory.renderNodes[0]).toMatchObject({
      graphicDeviceId: "GPU-123",
      graphicDeviceLabel: "NVIDIA RTX 6000 Ada"
    });
  });
});
