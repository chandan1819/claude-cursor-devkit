---
name: automation-pipelines
description: Patterns for scheduled automation and media pipelines on macOS - launchd jobs, lock files, idempotent resumable steps, ffmpeg rendering, API uploads with quotas and retries, run logs and failure alerts. Use when building or debugging daily jobs, render pipelines or uploaders.
---
# Automation Pipelines

## Shape of a robust pipeline
```
run_id = YYYY-MM-DD_HHMM (IST)
work/<run_id>/  01_script.json → 02_audio/ → 03_frames/ → 04_render.mp4 → 05_upload.json
```
Each step: **skip if its output exists and validates**, otherwise run and write output
atomically. A rerun after a crash resumes at the first missing artifact. Uploads record the
remote id in `05_upload.json` *before* doing anything else so they are never duplicated.

## launchd job (macOS)
`~/Library/LaunchAgents/com.<you>.<job>.plist` with `ProgramArguments` = absolute path to a
wrapper script, `StartCalendarInterval` (local time = IST on this machine),
`StandardOutPath`/`StandardErrorPath` to a log file, and `EnvironmentVariables` for `PATH`.
```bash
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.me.job.plist
launchctl kickstart -k gui/$(id -u)/com.me.job     # run now
launchctl print gui/$(id -u)/com.me.job | head -40  # status / last exit code
```

## Wrapper script
```bash
#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
LOCK="/tmp/$(basename "$PWD").lock"
mkdir "$LOCK" 2>/dev/null || { echo "already running"; exit 0; }   # macOS has no flock
trap 'rmdir "$LOCK"' EXIT
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"
mkdir -p logs
source .venv/bin/activate
python -m pipeline "$@" >>"logs/$(date +%F).log" 2>&1
```

## ffmpeg rules
- `-nostdin -y -hide_banner -loglevel error`; check the return code; verify output with
  `ffprobe -v error -show_entries format=duration -of csv=p=0 out.mp4`.
- Vertical 9:16 Shorts/Reels: `1080x1920`, `-r 30`, `-c:v libx264 -pix_fmt yuv420p -preset medium -crf 20`, `-c:a aac -b:a 192k`, `-movflags +faststart`.
- Concatenate same-codec clips with the concat demuxer and `-c copy` to avoid re-encoding.
- Burned-in Devanagari captions need a font that has the glyphs (e.g. Noto Sans Devanagari).

## Uploads and quotas
Backoff on 429/5xx only, respect `Retry-After`, track daily quota usage in the state file,
and support `--dry-run` that does everything except publish.

## Run summary
At the end print and log: steps run / skipped / failed, artifacts and remote ids, duration.
Exit non-zero if anything failed so the scheduler and alerts notice.
