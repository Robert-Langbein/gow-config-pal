import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AppEnvEditor } from "@/components/editor/app-env-editor";
import type { DockerRunner } from "@/types/wolf";

const baseRunner: DockerRunner = {
  type: "docker",
  name: "WolfSteam",
  image: "ghcr.io/games-on-whales/steam:edge",
  mounts: [],
  env: ["PROTON_LOG=0"],
  devices: [],
  ports: []
};

describe("AppEnvEditor", () => {
  it("adds a preset environment key with its default value", () => {
    const onRunnerChange = vi.fn();
    const view = render(<AppEnvEditor runner={baseRunner} onRunnerChange={onRunnerChange} />);

    fireEvent.change(view.getByDisplayValue("Run Sway"), {
      target: { value: "STEAM_STARTUP_FLAGS" }
    });
    fireEvent.click(view.getByRole("button", { name: /add preset key/i }));

    const dialog = screen.getByRole("dialog", { name: /add preset environment key/i });
    fireEvent.click(within(dialog).getByRole("button", { name: /add key/i }));

    expect(onRunnerChange).toHaveBeenCalledWith({
      ...baseRunner,
      env: ["PROTON_LOG=0", "STEAM_STARTUP_FLAGS=-nogamepadui"]
    });
  });

  it("adds a custom environment key without losing existing entries", () => {
    const onRunnerChange = vi.fn();
    const view = render(<AppEnvEditor runner={baseRunner} onRunnerChange={onRunnerChange} />);

    fireEvent.click(view.getAllByRole("button", { name: /add custom key/i }).at(-1)!);

    const dialog = screen.getByRole("dialog", { name: /add custom environment key/i });
    fireEvent.change(within(dialog).getByPlaceholderText("CUSTOM_ENV_KEY"), {
      target: { value: "CUSTOM_FLAG" }
    });
    fireEvent.change(within(dialog).getByPlaceholderText("Value"), {
      target: { value: "enabled" }
    });
    fireEvent.click(within(dialog).getByRole("button", { name: /add key/i }));

    expect(onRunnerChange).toHaveBeenCalledWith({
      ...baseRunner,
      env: ["PROTON_LOG=0", "CUSTOM_FLAG=enabled"]
    });
  });
});
