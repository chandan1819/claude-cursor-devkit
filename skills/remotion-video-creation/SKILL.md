---
name: remotion-video-creation
description: Programmatic video with Remotion (React) - compositions, timing with frames, sequences, audio sync, captions, assets, rendering 9:16 Shorts/Reels and 16:9 videos from the CLI or Node. Use when building or debugging a Remotion project. For HTML-based videos prefer the hyperframes skill if installed.
---
# Remotion Video Creation

## Mental model
Everything is a function of `frame`. `useCurrentFrame()` + `useVideoConfig()` → compute
styles with `interpolate`/`spring`. No timers, no CSS animations, no `Date.now()`:
rendering is deterministic and parallel.

## Setup
```bash
npx create-video@latest my-video     # choose a template
npx remotion studio                  # live preview
```

## Composition (vertical Short)
```tsx
import { Composition } from "remotion";
export const RemotionRoot = () => (
  <Composition id="Short" component={Short} width={1080} height={1920} fps={30}
    durationInFrames={30 * 60} defaultProps={{ title: "एक घमंडी बाघ" }} />
);
```

## Timing and sequences
```tsx
const frame = useCurrentFrame();
const { fps } = useVideoConfig();
const opacity = interpolate(frame, [0, 15], [0, 1], { extrapolateRight: "clamp" });
const scale = spring({ frame, fps, config: { damping: 200 } });

<Sequence from={0} durationInFrames={90}><Title /></Sequence>
<Sequence from={90}><Scene src={staticFile("scenes/01.png")} /></Sequence>
```
Convert seconds with `Math.round(seconds * fps)`; drive scene lengths from the narration
timings (e.g. a JSON of `{start, end, text}` per line) so cuts land on words.

## Audio, captions, assets
- `<Audio src={staticFile("voice.mp3")} />`; get duration with `getAudioDurationInSeconds`
  in `calculateMetadata` to set `durationInFrames` dynamically.
- Captions: render the active caption from the timings array for the current frame; load
  Devanagari fonts with `@remotion/google-fonts/NotoSansDevanagari` and wait for them
  (`delayRender`/`continueRender`) before rendering.
- Put assets in `public/` and reference with `staticFile()`; preload large images.

## Render
```bash
npx remotion render Short out/short.mp4 --codec=h264 --crf=20 --props=props.json
npx remotion still Short out/thumb.png --frame=45
```
Use `--concurrency` to trade speed for memory; render in the background with a log for
long videos. Programmatic: `@remotion/renderer` (`bundle` → `selectComposition` → `renderMedia`).

## Pitfalls
Non-deterministic code (random without a seed, `Date`), un-awaited fonts/images (blank
frames), huge PNG sequences in memory, audio/video fps mismatch, forgetting `-pix_fmt yuv420p`
compatibility (Remotion's h264 default is fine for YouTube/Instagram).
