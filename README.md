# Wolf Config Pal

Docker-first Next.js admin UI for `Games on Whales` / `Wolf` on Unraid. The app edits `config.toml` directly, validates and normalizes TOML before writing, can preview and select real host files and folders, and can patch Wolf-specific container/template environment values before recreating the Wolf container.

## Scope

- Structured editor for Wolf config v6 sections: host overview, profiles/apps, paired clients, runtime, advanced GStreamer/raw TOML.
- Tooltip-backed field catalog with prefilled select options.
- File and folder browser with preview for text and image files.
- Backup, validate, apply, rollback flow.
- Optional runtime patching for Wolf-specific env vars plus Unraid Docker template sync.
- GPU render-node detection from `/sys/class/drm`.

## Build

```bash
docker build -t gow-config-pal:local .
```

## Run

This container needs host access because it edits Wolf config files, reads Unraid template XML, and can recreate the Wolf container through `docker.sock`.

If you want the file picker to show real Unraid paths such as `/mnt/user/...`, mount those paths into the container with the same absolute path.

```bash
docker run --name gow-config-pal \
  -p 3000:3000 \
  -e WCP_CONFIG_FILE=/mnt/user/appdata/wolf/cfg/config.toml \
  -e WCP_WOLF_CONTAINER_NAME=wolf \
  -e WCP_MUTATION_TOKEN=change-me \
  -v /mnt:/mnt:rw \
  -v /boot/config:/boot/config:rw \
  -v /var/run/docker.sock:/var/run/docker.sock \
  -v /sys/class/drm:/sys/class/drm:ro \
  -v /dev/dri:/dev/dri \
  gow-config-pal:local
```

Open `http://<unraid-ip>:3000`.

## Environment

| Variable | Purpose | Default |
| --- | --- | --- |
| `PORT` | HTTP port for the Next.js server | `3000` |
| `WCP_CONFIG_FILE` | Absolute path to the Wolf `config.toml` to manage | `/config/config.toml` |
| `WCP_BACKUP_DIR` | Backup directory used before every apply | `/config/.wolf-config-pal-backups` |
| `WCP_DOCKER_TEMPLATE_DIRS` | Comma-separated template directories searched for the Wolf Unraid XML | `/boot/config/plugins/dockerMan/templates-user,/boot/config/plugins/dockerMan/templates` |
| `WCP_ALLOWED_ROOTS` | Extra absolute roots allowed in the file picker | empty |
| `WCP_WOLF_CONTAINER_NAME` | Exact Wolf container name. Recommended if automatic discovery is ambiguous. | auto-detect |
| `WCP_MUTATION_TOKEN` | Optional shared secret required for `validate`, `apply`, and `rollback` | unset |

## Required Mounts

- `WCP_CONFIG_FILE` and `WCP_BACKUP_DIR` must live on writable mounts.
- `/boot/config` should be writable if you want template XML updates.
- `/var/run/docker.sock` is required for restart/recreate support.
- `/sys/class/drm` is required for GPU/render-node detection.
- `/dev/dri` is optional but recommended when you want the UI to reflect the actual render-node environment.
- `/mnt` should be mounted with the same absolute path if you want a real Unraid-style explorer for shares and disks.

## Routes

- `/` dashboard / overview
- `/profiles`
- `/paired-clients`
- `/runtime`
- `/advanced`
- `/diff`

## Security Notes

- This app is intentionally administrative and should only be exposed on a trusted local network or behind an authenticated reverse proxy.
- If `WCP_MUTATION_TOKEN` is set, write endpoints require `x-wcp-token` or `Authorization: Bearer <token>`.
- Because the container can access `docker.sock` and writable host paths, do not expose it publicly.
