export type Primitive = string | number | boolean | null;

export type TomlValue = Primitive | TomlValue[] | { [key: string]: TomlValue };

export type ControllerType = "AUTO" | "XBOX" | "PS" | "NINTENDO";

export interface ClientSettings {
  run_uid?: number;
  run_gid?: number;
  controllers_override?: ControllerType[];
  mouse_acceleration?: number;
  v_scroll_acceleration?: number;
  h_scroll_acceleration?: number;
}

export interface PairedClient {
  client_cert: string;
  app_state_folder: string;
  settings?: ClientSettings;
}

export interface GstreamerEncoderDefault {
  video_params?: string;
  video_params_zero_copy?: string;
}

export interface GstreamerEncoder {
  plugin_name: string;
  check_elements: string[];
  encoder_pipeline: string;
  video_params?: string;
  video_params_zero_copy?: string;
}

export interface GstreamerVideoSettings {
  default_source: string;
  default_sink: string;
  defaults?: Record<string, GstreamerEncoderDefault>;
  av1_encoders?: GstreamerEncoder[];
  hevc_encoders?: GstreamerEncoder[];
  h264_encoders?: GstreamerEncoder[];
}

export interface GstreamerAudioSettings {
  default_source: string;
  default_audio_params: string;
  default_opus_encoder: string;
  default_sink: string;
}

export interface GstreamerSettings {
  video: GstreamerVideoSettings;
  audio: GstreamerAudioSettings;
}

export interface ProcessRunner {
  type: "process";
  run_cmd: string;
}

export interface DockerRunner {
  type: "docker";
  name: string;
  image: string;
  mounts: string[];
  env: string[];
  devices: string[];
  ports: string[];
  base_create_json?: string;
}

export type RunnerConfig = ProcessRunner | DockerRunner;

export interface BaseAppVideoOverride {
  source?: string;
  sink?: string;
  producer_buffer_caps?: string;
  video_params?: string;
  video_params_zero_copy?: string;
  h264_encoder?: string;
  hevc_encoder?: string;
  av1_encoder?: string;
}

export interface BaseAppAudioOverride {
  source?: string;
  audio_params?: string;
  opus_encoder?: string;
  sink?: string;
}

export interface BaseApp {
  title: string;
  icon_png_path?: string;
  render_node?: string;
  start_virtual_compositor?: boolean;
  start_audio_server?: boolean;
  video?: BaseAppVideoOverride;
  audio?: BaseAppAudioOverride;
  runner: RunnerConfig;
}

export interface Profile {
  id: string;
  name?: string;
  icon_png_path?: string;
  pin?: number[];
  apps: BaseApp[];
}

export interface WolfConfig {
  hostname: string;
  uuid: string;
  config_version: number;
  paired_clients: PairedClient[];
  profiles: Profile[];
  gstreamer: GstreamerSettings;
}

export interface FieldOption {
  label: string;
  value: string;
  description?: string;
}

export interface FieldCatalogEntry {
  path: string;
  label: string;
  description: string;
  input: "text" | "textarea" | "number" | "boolean" | "select" | "code" | "readonly";
  options?: FieldOption[];
  section: "overview" | "profiles" | "paired-clients" | "runtime" | "advanced";
  expertOnly?: boolean;
  readOnly?: boolean;
}

export interface RenderNodeInfo {
  id: string;
  path: string;
  name: string;
  label: string;
  vendorName: string;
  vendorId?: string;
  driverName?: string;
  devicePath?: string;
  pciBusId?: string;
  graphicDeviceId?: string;
  graphicDeviceLabel?: string;
  selected?: boolean;
}

export interface GraphicDeviceInfo {
  id: string;
  name: string;
  label: string;
  vendorName: string;
  vendorId?: string;
  driverName?: string;
  devicePath?: string;
  pciBusId?: string;
  nvidiaName?: string;
  nvidiaUuid?: string;
  manageable: boolean;
  renderNodes: RenderNodeInfo[];
  selected?: boolean;
}

export interface DockerDeviceRequest {
  Driver?: string;
  DeviceIDs?: string[];
  Capabilities?: string[][];
  [key: string]: unknown;
}

export interface DockerBaseCreateConfig {
  HostConfig?: {
    DeviceRequests?: DockerDeviceRequest[];
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface DockerContainerSummary {
  id: string;
  name: string;
  image: string;
  status: string;
  running: boolean;
}

export interface RuntimeTemplateSummary {
  path: string;
  writable: boolean;
}

export type WolfRuntimeEnvKey =
  | "WOLF_CFG_FILE"
  | "WOLF_PRIVATE_KEY_FILE"
  | "WOLF_PRIVATE_CERT_FILE"
  | "XDG_RUNTIME_DIR"
  | "WOLF_PULSE_IMAGE"
  | "WOLF_STOP_CONTAINER_ON_EXIT"
  | "WOLF_DOCKER_SOCKET"
  | "NVIDIA_DRIVER_VOLUME_NAME"
  | "HOST_APPS_STATE_FOLDER"
  | "WOLF_RENDER_NODE"
  | "WOLF_ENCODER_NODE"
  | "WOLF_DOCKER_FAKE_UDEV_PATH";

export type RuntimeEnvPatch = Partial<Record<WolfRuntimeEnvKey, string>>;

export interface RuntimeEnvFieldDefinition {
  key: WolfRuntimeEnvKey;
  label: string;
  description: string;
  input: "text" | "select";
}

export interface AppEnvFieldDefinition {
  key: string;
  label: string;
  description: string;
  input: "text" | "textarea" | "select";
  options?: FieldOption[];
  placeholder?: string;
  defaultValue?: string;
  managedBy?: "graphic-device";
  runnerTypes?: RunnerConfig["type"][];
  imagePatterns?: string[];
}

export interface ParsedDockerEnvEntry {
  index: number;
  raw: string;
  key: string | null;
  value: string;
  malformed: boolean;
  duplicate: boolean;
  definition?: AppEnvFieldDefinition;
}

export interface DockerEnvIssue {
  type: "duplicate" | "malformed";
  index: number;
  raw: string;
  key?: string;
}

export interface RuntimeSnapshot {
  container?: DockerContainerSummary;
  template?: RuntimeTemplateSummary;
  env: Partial<Record<WolfRuntimeEnvKey, string>>;
  availableRenderNodes: RenderNodeInfo[];
  availableGraphicDevices: GraphicDeviceInfo[];
  warnings: string[];
  canManageRuntime: boolean;
}

export interface BackupRecord {
  id: string;
  createdAt: string;
  configBackupPath: string;
  templateBackupPath?: string;
  containerInspectPath?: string;
  notes: string[];
}

export interface BootstrapPayload {
  config: WolfConfig;
  rawToml: string;
  fieldCatalog: FieldCatalogEntry[];
  runtime: RuntimeSnapshot;
  backups: BackupRecord[];
  configPath: string;
  generatedAt: string;
  diagnostics: string[];
}

export interface PathNode {
  name: string;
  path: string;
  kind: "file" | "directory";
  size: number | null;
  modifiedAt: string | null;
  extension: string | null;
  previewKind: "image" | "text" | "none";
}

export interface ValidationMessage {
  path: string;
  level: "error" | "warning" | "info";
  message: string;
}

export interface ValidationResult {
  ok: boolean;
  draftConfig: WolfConfig;
  normalizedToml: string;
  messages: ValidationMessage[];
}

export interface ApplyRequest {
  mode: "structured" | "raw";
  draftConfig?: WolfConfig;
  rawToml?: string;
  runtimePatch?: RuntimeEnvPatch;
  restartWolf?: boolean;
}

export interface ApplyResult {
  ok: boolean;
  backupId?: string;
  configDiff: string;
  runtimeDiff: string;
  messages: ValidationMessage[];
  rolledBack: boolean;
}

export interface RollbackResult {
  ok: boolean;
  backupId?: string;
  messages: ValidationMessage[];
}
