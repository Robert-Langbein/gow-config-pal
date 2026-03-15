import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { OverviewSection } from "@/components/editor/overview-section";
import type { RuntimeSnapshot, WolfConfig } from "@/types/wolf";

const baseConfig: WolfConfig = {
  hostname: "Wolf",
  uuid: "1234",
  config_version: 6,
  paired_clients: [],
  profiles: [],
  gstreamer: {
    video: {
      default_source: "",
      default_sink: ""
    },
    audio: {
      default_source: "",
      default_audio_params: "",
      default_opus_encoder: "",
      default_sink: ""
    }
  }
};

const runtime: RuntimeSnapshot = {
  container: {
    id: "container-1",
    name: "wolf",
    image: "ghcr.io/games-on-whales/wolf:edge",
    status: "running",
    running: true
  },
  template: {
    path: "/boot/config/plugins/dockerMan/templates-user/wolf.xml",
    writable: true
  },
  env: {
    WOLF_RENDER_NODE: "/dev/dri/renderD128",
    WOLF_ENCODER_NODE: "/dev/dri/renderD129"
  },
  availableRenderNodes: [
    {
      id: "renderD128",
      path: "/dev/dri/renderD128",
      name: "renderD128",
      label: "NVIDIA RTX 6000 Ada • renderD128 • /dev/dri/renderD128 • nvidia",
      vendorName: "NVIDIA",
      driverName: "nvidia",
      devicePath: "/sys/devices/pci0000:65/0000:65:00.0",
      pciBusId: "0000:65:00.0",
      graphicDeviceId: "GPU-123",
      graphicDeviceLabel: "NVIDIA RTX 6000 Ada",
      selected: true
    },
    {
      id: "renderD129",
      path: "/dev/dri/renderD129",
      name: "renderD129",
      label: "NVIDIA RTX 6000 Ada • renderD129 • /dev/dri/renderD129 • nvidia",
      vendorName: "NVIDIA",
      driverName: "nvidia",
      devicePath: "/sys/devices/pci0000:65/0000:65:00.0",
      pciBusId: "0000:65:00.0",
      graphicDeviceId: "GPU-123",
      graphicDeviceLabel: "NVIDIA RTX 6000 Ada"
    }
  ],
  availableGraphicDevices: [
    {
      id: "GPU-123",
      name: "NVIDIA RTX 6000 Ada",
      label: "NVIDIA RTX 6000 Ada • nvidia • 0000:65:00.0 • 2 render nodes",
      vendorName: "NVIDIA",
      driverName: "nvidia",
      devicePath: "/sys/devices/pci0000:65/0000:65:00.0",
      pciBusId: "0000:65:00.0",
      nvidiaName: "NVIDIA RTX 6000 Ada",
      nvidiaUuid: "GPU-123",
      manageable: true,
      renderNodes: []
    }
  ],
  warnings: [],
  canManageRuntime: true
};

describe("OverviewSection", () => {
  it("emits config updates when hostname changes", () => {
    const onConfigChange = vi.fn();
    render(
      <OverviewSection
        config={baseConfig}
        catalog={[]}
        runtime={runtime}
        onConfigChange={onConfigChange}
      />
    );

    fireEvent.change(screen.getByDisplayValue("Wolf"), {
      target: { value: "Updated Wolf" }
    });

    expect(onConfigChange).toHaveBeenCalledWith({
      ...baseConfig,
      hostname: "Updated Wolf"
    });
  });

  it("renders live runtime and GPU overview data", () => {
    render(
      <OverviewSection
        config={baseConfig}
        catalog={[]}
        runtime={runtime}
        onConfigChange={vi.fn()}
      />
    );

    expect(screen.getAllByText("wolf").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/NVIDIA RTX 6000 Ada/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Detected Graphic Devices/i).length).toBeGreaterThan(0);
  });
});
