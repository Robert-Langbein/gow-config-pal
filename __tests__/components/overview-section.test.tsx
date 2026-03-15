import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { OverviewSection } from "@/components/editor/overview-section";
import type { WolfConfig } from "@/types/wolf";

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

describe("OverviewSection", () => {
  it("emits config updates when hostname changes", () => {
    const onConfigChange = vi.fn();
    render(<OverviewSection config={baseConfig} catalog={[]} onConfigChange={onConfigChange} />);

    fireEvent.change(screen.getByDisplayValue("Wolf"), {
      target: { value: "Updated Wolf" }
    });

    expect(onConfigChange).toHaveBeenCalledWith({
      ...baseConfig,
      hostname: "Updated Wolf"
    });
  });
});
