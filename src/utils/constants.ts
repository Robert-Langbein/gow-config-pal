import type { FieldCatalogEntry, WolfRuntimeEnvKey } from "@/types/wolf";

export const DEFAULT_CONFIG_VERSION = 6;

export const WOLF_RUNTIME_ENV_KEYS: WolfRuntimeEnvKey[] = [
  "WOLF_CFG_FILE",
  "WOLF_PRIVATE_KEY_FILE",
  "WOLF_PRIVATE_CERT_FILE",
  "XDG_RUNTIME_DIR",
  "WOLF_PULSE_IMAGE",
  "WOLF_STOP_CONTAINER_ON_EXIT",
  "WOLF_DOCKER_SOCKET",
  "NVIDIA_DRIVER_VOLUME_NAME",
  "HOST_APPS_STATE_FOLDER",
  "WOLF_RENDER_NODE",
  "WOLF_ENCODER_NODE",
  "WOLF_DOCKER_FAKE_UDEV_PATH"
];

export const FIELD_CATALOG: FieldCatalogEntry[] = [
  {
    path: "hostname",
    label: "Hostname",
    description: "The Moonlight-visible name of this Wolf host.",
    input: "text",
    section: "overview"
  },
  {
    path: "uuid",
    label: "UUID",
    description: "Stable host identifier used by Moonlight pairing. Change only if you intentionally reset host identity.",
    input: "readonly",
    section: "overview",
    readOnly: true
  },
  {
    path: "config_version",
    label: "Config Version",
    description: "Current Wolf configuration schema version. Kept read-only to avoid invalid migrations.",
    input: "readonly",
    section: "overview",
    readOnly: true
  },
  {
    path: "profiles[].id",
    label: "Profile ID",
    description: "Unique internal profile identifier.",
    input: "text",
    section: "profiles"
  },
  {
    path: "profiles[].name",
    label: "Profile Name",
    description: "Human-readable profile label shown in Wolf UI.",
    input: "text",
    section: "profiles"
  },
  {
    path: "profiles[].icon_png_path",
    label: "Profile Icon",
    description: "PNG URL or local PNG path for the profile icon.",
    input: "text",
    section: "profiles"
  },
  {
    path: "profiles[].pin",
    label: "Profile PIN",
    description: "Optional PIN digits required before the profile is shown in Wolf UI.",
    input: "text",
    section: "profiles"
  },
  {
    path: "profiles[].apps[].title",
    label: "App Title",
    description: "Title shown in Moonlight or Wolf UI.",
    input: "text",
    section: "profiles"
  },
  {
    path: "profiles[].apps[].icon_png_path",
    label: "App Icon",
    description: "PNG URL or local PNG path for the app icon.",
    input: "text",
    section: "profiles"
  },
  {
    path: "profiles[].apps[].render_node",
    label: "Render Node",
    description: "Optional render node override for this app. Keep app render and encoder render on the same GPU when possible.",
    input: "select",
    section: "profiles"
  },
  {
    path: "profiles[].apps[].start_virtual_compositor",
    label: "Start Virtual Compositor",
    description: "Enable when the app needs Wolf's virtual desktop compositor.",
    input: "boolean",
    section: "profiles"
  },
  {
    path: "profiles[].apps[].start_audio_server",
    label: "Start Audio Server",
    description: "Enable when the app needs the managed audio server.",
    input: "boolean",
    section: "profiles"
  },
  {
    path: "profiles[].apps[].runner.type",
    label: "Runner Type",
    description: "Choose whether Wolf launches a process directly or starts a Docker container.",
    input: "select",
    section: "profiles",
    options: [
      { label: "Docker", value: "docker" },
      { label: "Process", value: "process" }
    ]
  },
  {
    path: "paired_clients[].settings.controllers_override[]",
    label: "Controller Override",
    description: "Override controller type mapping per controller slot for this paired client.",
    input: "select",
    section: "paired-clients",
    options: [
      { label: "Auto", value: "AUTO" },
      { label: "Xbox", value: "XBOX" },
      { label: "PlayStation", value: "PS" },
      { label: "Nintendo", value: "NINTENDO" }
    ]
  },
  {
    path: "paired_clients[].settings.mouse_acceleration",
    label: "Mouse Acceleration",
    description: "Values above 1.0 speed up the mouse. Values between 0.0 and 1.0 slow it down.",
    input: "number",
    section: "paired-clients"
  },
  {
    path: "gstreamer.video.h264_encoders[]",
    label: "H.264 Encoders",
    description: "Wolf tries these encoders in order and picks the first working one.",
    input: "code",
    section: "advanced",
    expertOnly: true
  },
  {
    path: "gstreamer.video.hevc_encoders[]",
    label: "HEVC Encoders",
    description: "HEVC encoder priority list. Runtime support is derived from actual working encoders.",
    input: "code",
    section: "advanced",
    expertOnly: true
  },
  {
    path: "gstreamer.video.av1_encoders[]",
    label: "AV1 Encoders",
    description: "AV1 encoder priority list. Runtime support is derived from actual working encoders.",
    input: "code",
    section: "advanced",
    expertOnly: true
  },
  {
    path: "gstreamer.audio.default_source",
    label: "Default Audio Source",
    description: "Base GStreamer source pipeline for audio.",
    input: "textarea",
    section: "advanced",
    expertOnly: true
  },
  {
    path: "gstreamer.video.default_source",
    label: "Default Video Source",
    description: "Base GStreamer source pipeline for video.",
    input: "textarea",
    section: "advanced",
    expertOnly: true
  },
  {
    path: "runtime.WOLF_RENDER_NODE",
    label: "Runtime Render Node",
    description: "Default render node used by Wolf for app rendering.",
    input: "select",
    section: "runtime"
  },
  {
    path: "runtime.WOLF_ENCODER_NODE",
    label: "Runtime Encoder Node",
    description: "Optional render node used for encoder selection. Defaults to the render node if omitted.",
    input: "select",
    section: "runtime"
  }
];
