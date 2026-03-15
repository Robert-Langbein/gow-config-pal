import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ProfilesSection } from "@/components/editor/profiles-section";
import type { GraphicDeviceInfo, RenderNodeInfo, WolfConfig } from "@/types/wolf";
import { FIELD_CATALOG } from "@/utils/constants";

const renderNodes: RenderNodeInfo[] = [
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
    graphicDeviceLabel: "NVIDIA RTX 6000 Ada"
  }
];

const graphicDevices: GraphicDeviceInfo[] = [
  {
    id: "GPU-123",
    name: "NVIDIA RTX 6000 Ada",
    label: "NVIDIA RTX 6000 Ada • nvidia • 0000:65:00.0 • 1 render node",
    vendorName: "NVIDIA",
    driverName: "nvidia",
    devicePath: "/sys/devices/pci0000:65/0000:65:00.0",
    pciBusId: "0000:65:00.0",
    nvidiaName: "NVIDIA RTX 6000 Ada",
    nvidiaUuid: "GPU-123",
    manageable: true,
    renderNodes
  }
];

const config: WolfConfig = {
  hostname: "Wolf",
  uuid: "1234",
  config_version: 6,
  paired_clients: [],
  profiles: [
    {
      id: "main",
      name: "Main",
      apps: [
        {
          title: "Desktop",
          start_virtual_compositor: true,
          start_audio_server: true,
          runner: {
            type: "docker",
            name: "Desktop",
            image: "ghcr.io/games-on-whales/steam:edge",
            mounts: [],
            env: ["RUN_SWAY=true"],
            devices: [],
            ports: []
          }
        }
      ]
    }
  ],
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

describe("ProfilesSection", () => {
  it("updates docker GPU pinning through the Graphic Device selector", () => {
    const onConfigChange = vi.fn();
    render(
      <ProfilesSection
        config={config}
        catalog={FIELD_CATALOG}
        renderNodes={renderNodes}
        graphicDevices={graphicDevices}
        onConfigChange={onConfigChange}
      />
    );

    fireEvent.click(screen.getByText("Desktop"));
    fireEvent.change(screen.getByDisplayValue("No dedicated GPU pinning"), {
      target: { value: "GPU-123" }
    });

    const nextConfig = onConfigChange.mock.calls.at(-1)?.[0] as WolfConfig;
    const nextRunner = nextConfig.profiles[0].apps[0].runner;
    expect(nextRunner.type).toBe("docker");
    if (nextRunner.type === "docker") {
      expect(nextRunner.env).toContain("NVIDIA_VISIBLE_DEVICES=GPU-123");
      expect(nextRunner.base_create_json).toContain("\"DeviceIDs\": [\n          \"GPU-123\"\n        ]");
    }
  });
});
