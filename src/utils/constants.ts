import type {
  AppEnvFieldDefinition,
  FieldCatalogEntry,
  RuntimeEnvFieldDefinition,
  WolfRuntimeEnvKey
} from "@/types/wolf";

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

export const WOLF_RUNTIME_ENV_FIELDS: RuntimeEnvFieldDefinition[] = [
  {
    key: "WOLF_CFG_FILE",
    label: "Wolf Config File",
    description: "Absolute path inside the Wolf container to the active config.toml.",
    input: "text"
  },
  {
    key: "WOLF_PRIVATE_KEY_FILE",
    label: "Private Key File",
    description: "TLS private key used by Wolf for pairing and encrypted Moonlight traffic.",
    input: "text"
  },
  {
    key: "WOLF_PRIVATE_CERT_FILE",
    label: "Private Certificate File",
    description: "TLS certificate presented by Wolf to Moonlight clients during pairing and sessions.",
    input: "text"
  },
  {
    key: "XDG_RUNTIME_DIR",
    label: "XDG Runtime Directory",
    description: "Runtime directory for sockets and session state such as Wayland, PulseAudio, or PipeWire endpoints.",
    input: "text"
  },
  {
    key: "WOLF_PULSE_IMAGE",
    label: "Pulse Image",
    description: "Optional container image Wolf uses when it launches its managed audio server stack.",
    input: "text"
  },
  {
    key: "WOLF_STOP_CONTAINER_ON_EXIT",
    label: "Stop Container On Exit",
    description: "When enabled, Wolf asks its supervisor to stop the container after the streaming session exits.",
    input: "text"
  },
  {
    key: "WOLF_DOCKER_SOCKET",
    label: "Docker Socket",
    description: "Path to the Docker socket Wolf uses for runtime orchestration and child container management.",
    input: "text"
  },
  {
    key: "NVIDIA_DRIVER_VOLUME_NAME",
    label: "NVIDIA Driver Volume",
    description: "Mounted Docker volume name that exposes NVIDIA driver files to the Wolf runtime.",
    input: "text"
  },
  {
    key: "HOST_APPS_STATE_FOLDER",
    label: "Apps State Folder",
    description: "Host directory where Wolf persists app state and related runtime artifacts.",
    input: "text"
  },
  {
    key: "WOLF_RENDER_NODE",
    label: "Runtime Render Node",
    description: "Default render node Wolf uses for application rendering.",
    input: "select"
  },
  {
    key: "WOLF_ENCODER_NODE",
    label: "Runtime Encoder Node",
    description: "Optional render node used for hardware video encoding. Falls back to the render node when unset.",
    input: "select"
  },
  {
    key: "WOLF_DOCKER_FAKE_UDEV_PATH",
    label: "Fake Udev Path",
    description: "Optional fake udev database path exposed to the Wolf container for device discovery compatibility.",
    input: "text"
  }
];

export const APP_ENV_FIELD_DEFINITIONS: AppEnvFieldDefinition[] = [
  {
    key: "PROTON_LOG",
    label: "Proton Logging",
    description: "Controls Proton log generation. Disable logs for normal play, enable only when troubleshooting launch issues.",
    input: "select",
    options: [
      { label: "Disabled", value: "0" },
      { label: "Enabled", value: "1" }
    ],
    defaultValue: "0",
    runnerTypes: ["docker"]
  },
  {
    key: "RUN_SWAY",
    label: "Run Sway",
    description: "Starts the Sway compositor inside the container. Required for most full desktop and Steam-style sessions.",
    input: "select",
    options: [
      { label: "Enabled", value: "true" },
      { label: "Disabled", value: "false" }
    ],
    defaultValue: "true",
    runnerTypes: ["docker"]
  },
  {
    key: "GOW_REQUIRED_DEVICES",
    label: "Required Devices",
    description: "Space-separated host device globs that must be available to the app container at startup.",
    input: "textarea",
    placeholder: "/dev/input/* /dev/dri/* /dev/nvidia*",
    defaultValue: "/dev/input/* /dev/dri/* /dev/nvidia*",
    runnerTypes: ["docker"]
  },
  {
    key: "NVIDIA_VISIBLE_DEVICES",
    label: "NVIDIA Visible Devices",
    description: "Pinned NVIDIA GPU UUID exposed to the container runtime. This key is managed through the Graphic Device selector.",
    input: "text",
    managedBy: "graphic-device",
    runnerTypes: ["docker"]
  },
  {
    key: "NVIDIA_DRIVER_CAPABILITIES",
    label: "NVIDIA Driver Capabilities",
    description: "Requested NVIDIA driver feature set inside the container. `all` mirrors the current Wolf app presets.",
    input: "text",
    defaultValue: "all",
    runnerTypes: ["docker"]
  },
  {
    key: "STEAM_ARGS",
    label: "Steam Arguments",
    description: "Extra launch arguments passed to the Steam or desktop wrapper inside the Games on Whales image.",
    input: "text",
    placeholder: "-no-bigpicture -noreactlogin",
    defaultValue: "-no-bigpicture -noreactlogin",
    runnerTypes: ["docker"]
  },
  {
    key: "STEAM_STARTUP_FLAGS",
    label: "Steam Startup Flags",
    description: "Additional Steam startup flags used by the Steam image before the client UI appears.",
    input: "text",
    placeholder: "-nogamepadui",
    defaultValue: "-nogamepadui",
    runnerTypes: ["docker"],
    imagePatterns: ["ghcr.io/games-on-whales/steam"]
  }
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
