---
name: video-editing
description: Deterministic video editing with ffmpeg and scripts - trimming, concatenation, reframing 16:9 to 9:16, scene detection, silence cutting, loudness normalization, captions/subtitles, thumbnails and export presets for YouTube, Shorts and Instagram Reels. Use when cutting, assembling or exporting video/audio from code.
---
# Video Editing (ffmpeg-first)

## Pipeline
1. **Organize** — raw clips, voice, music, images in a per-project folder; a JSON edit list
   (`[{src, in, out, layer}]`) is the source of truth, not manual timelines.
2. **Deterministic cuts** — ffmpeg from the edit list (below).
3. **Composition** — titles, captions and motion with Remotion or HTML-to-video tooling.
4. **Polish** — loudness, color, export presets.
Every step is a script, so a changed edit list re-renders reproducibly (combine with the
`content-hash-cache-pattern` skill).

## Recipes
```bash
# Trim without re-encoding (cuts on keyframes) / accurate trim (re-encode)
ffmpeg -nostdin -y -ss 00:01:05 -to 00:01:35 -i in.mp4 -c copy cut.mp4
ffmpeg -nostdin -y -ss 65 -i in.mp4 -t 30 -c:v libx264 -crf 18 -c:a aac cut.mp4

# Concatenate same-codec clips
printf "file '%s'\n" clip1.mp4 clip2.mp4 > list.txt
ffmpeg -nostdin -y -f concat -safe 0 -i list.txt -c copy joined.mp4

# 16:9 → 9:16 with blurred background fill
ffmpeg -nostdin -y -i in.mp4 -filter_complex \
 "[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=20[bg];\
  [0:v]scale=1080:-2[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2" -c:a copy vertical.mp4

# Still image + narration → video
ffmpeg -nostdin -y -loop 1 -i scene.png -i voice.mp3 -c:v libx264 -tune stillimage \
 -pix_fmt yuv420p -c:a aac -shortest -r 30 scene.mp4

# Scene changes (timestamps)
ffmpeg -i in.mp4 -filter:v "select='gt(scene,0.4)',showinfo" -f null - 2>&1 | grep pts_time

# Find silences to cut
ffmpeg -i voice.wav -af silencedetect=noise=-35dB:d=0.4 -f null - 2>&1 | grep silence_

# Loudness normalize to -14 LUFS (YouTube/IG)
ffmpeg -nostdin -y -i in.mp4 -af loudnorm=I=-14:TP=-1.5:LRA=11 -c:v copy out.mp4

# Mix narration over music with ducking
ffmpeg -nostdin -y -i voice.mp3 -i music.mp3 -filter_complex \
 "[1:a]volume=0.25[m];[m][0:a]sidechaincompress=threshold=0.05:ratio=8[d];[d][0:a]amix=inputs=2:duration=first" mix.m4a

# Burn subtitles (needs a font with Devanagari glyphs for Hindi)
ffmpeg -nostdin -y -i in.mp4 -vf "subtitles=caps.srt:force_style='FontName=Noto Sans Devanagari,FontSize=14'" -c:a copy subbed.mp4

# Thumbnail candidate frames
ffmpeg -i in.mp4 -vf "thumbnail=300,scale=1280:-2" -frames:v 3 -vsync vfr thumb_%02d.jpg
```

## Export presets
| Target | Settings |
|---|---|
| YouTube 16:9 | 1920×1080, 30/60 fps, `-c:v libx264 -crf 18 -preset slow -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart` |
| Shorts / Reels 9:16 | 1080×1920, 30 fps, same codec flags, ≤ 3 min (Shorts) / ≤ 90 s for Reels reach |
| Preview/draft | `-preset veryfast -crf 28` and half resolution |

## Verify every output
`ffprobe -v error -show_entries format=duration:stream=width,height,codec_name -of json out.mp4`
— check duration, resolution, that an audio stream exists, and file size > 0 before uploading.
