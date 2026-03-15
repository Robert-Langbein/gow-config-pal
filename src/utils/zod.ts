import { z } from "zod";

export const controllerTypeSchema = z.enum(["AUTO", "XBOX", "PS", "NINTENDO"]);

export const clientSettingsSchema = z
  .object({
    run_uid: z.number().int().nonnegative().optional(),
    run_gid: z.number().int().nonnegative().optional(),
    controllers_override: z.array(controllerTypeSchema).optional(),
    mouse_acceleration: z.number().nonnegative().optional(),
    v_scroll_acceleration: z.number().nonnegative().optional(),
    h_scroll_acceleration: z.number().nonnegative().optional()
  })
  .catchall(z.unknown());

export const pairedClientSchema = z
  .object({
    client_cert: z.string(),
    app_state_folder: z.string(),
    settings: clientSettingsSchema.optional()
  })
  .catchall(z.unknown());

export const encoderDefaultSchema = z
  .object({
    video_params: z.string().optional(),
    video_params_zero_copy: z.string().optional()
  })
  .catchall(z.unknown());

export const encoderSchema = z
  .object({
    plugin_name: z.string(),
    check_elements: z.array(z.string()),
    encoder_pipeline: z.string(),
    video_params: z.string().optional(),
    video_params_zero_copy: z.string().optional()
  })
  .catchall(z.unknown());

export const audioOverrideSchema = z
  .object({
    source: z.string().optional(),
    audio_params: z.string().optional(),
    opus_encoder: z.string().optional(),
    sink: z.string().optional()
  })
  .catchall(z.unknown());

export const videoOverrideSchema = z
  .object({
    source: z.string().optional(),
    sink: z.string().optional(),
    producer_buffer_caps: z.string().optional(),
    video_params: z.string().optional(),
    video_params_zero_copy: z.string().optional(),
    h264_encoder: z.string().optional(),
    hevc_encoder: z.string().optional(),
    av1_encoder: z.string().optional()
  })
  .catchall(z.unknown());

export const processRunnerSchema = z
  .object({
    type: z.literal("process"),
    run_cmd: z.string()
  })
  .catchall(z.unknown());

export const dockerRunnerSchema = z
  .object({
    type: z.literal("docker"),
    name: z.string(),
    image: z.string(),
    mounts: z.array(z.string()),
    env: z.array(z.string()),
    devices: z.array(z.string()),
    ports: z.array(z.string()),
    base_create_json: z.string().optional()
  })
  .catchall(z.unknown());

export const baseAppSchema = z
  .object({
    title: z.string(),
    icon_png_path: z.string().optional(),
    render_node: z.string().optional(),
    start_virtual_compositor: z.boolean().optional(),
    start_audio_server: z.boolean().optional(),
    video: videoOverrideSchema.optional(),
    audio: audioOverrideSchema.optional(),
    runner: z.union([processRunnerSchema, dockerRunnerSchema])
  })
  .catchall(z.unknown());

export const profileSchema = z
  .object({
    id: z.string(),
    name: z.string().optional(),
    icon_png_path: z.string().optional(),
    pin: z.array(z.number().int()).optional(),
    apps: z.array(baseAppSchema)
  })
  .catchall(z.unknown());

export const gstreamerSchema = z
  .object({
    video: z
      .object({
        default_source: z.string(),
        default_sink: z.string(),
        defaults: z.record(z.string(), encoderDefaultSchema).optional(),
        av1_encoders: z.array(encoderSchema).optional(),
        hevc_encoders: z.array(encoderSchema).optional(),
        h264_encoders: z.array(encoderSchema).optional()
      })
      .catchall(z.unknown()),
    audio: z
      .object({
        default_source: z.string(),
        default_audio_params: z.string(),
        default_opus_encoder: z.string(),
        default_sink: z.string()
      })
      .catchall(z.unknown())
  })
  .catchall(z.unknown());

export const wolfConfigSchema = z
  .object({
    hostname: z.string().min(1),
    uuid: z.string().min(1),
    config_version: z.number().int().nonnegative(),
    paired_clients: z.array(pairedClientSchema),
    profiles: z.array(profileSchema),
    gstreamer: gstreamerSchema
  })
  .catchall(z.unknown());
