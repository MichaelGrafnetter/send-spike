# Contributing

Fixes and details that bring the animation closer to the film are welcome. Open an issue to discuss a change or send a pull request against `main`.

## Build and preview

Install a current [Node.js LTS](https://nodejs.org/) release with npm, plus Chrome or Edge. From the repository root, run:

```sh
npm ci
npm run build
npm run serve
```

Open [the local preview](http://127.0.0.1:8000/). Check both `?dinosaur` and `?no-webgl` when changing the orbit scene or the 2D fallback. The [README](./README.md#parameters) explains the preview options.

Run `npm run watch` in another terminal to rebuild the script and stylesheet as you edit. Use `npm run typecheck` or `npm run lint` to run either check on its own.

## Where to make changes

| To change | Start here |
| --- | --- |
| Scene timing, transitions, or playback | [send-spike.ts](../src/send-spike.ts) |
| The orbit tracker and lock screen | [orbit-screen.ts](../src/orbit-screen.ts) and [globe.ts](../src/globe.ts) |
| The trace monitor, prompt, or map | [trace-screen.ts](../src/trace-screen.ts), [trace-prompt.ts](../src/trace-prompt.ts), and [map.ts](../src/map.ts) |
| Page layout or playback controls | [index.html](../public/index.html) and [send-spike.css](../src/send-spike.css) |
| Screen artwork, button icons, and fonts | [Images](../public/assets/images) and [font sources and licenses](../src/fonts) |

Follow the surrounding TypeScript style. Give named functions explicit return types and use TSDoc for declarations that require documentation. The lint rules live in [eslint.config.mjs](../eslint.config.mjs).

## Regenerate artwork

The full build bundles the TypeScript and CSS, converts fonts to WOFF2, and runs [render.mjs](../render.mjs). Watch mode rebuilds the code and styles. Run `npm run render` when changes affect any of these generated assets:

| Generated asset | Source |
| --- | --- |
| 2D fallback for the animated spike | [spike.gltf](../public/assets/images/icons/spike.gltf) and [spike.ts](../src/spike.ts) |
| 2D fallback for the animated globe | [globe.gltf](../public/assets/images/desktop/globe.gltf) and [globe.ts](../src/globe.ts) |
| Social link preview | [trace-london.svg](./images/trace-london.svg) |
| Favicon and touch icon | [spiked-ball.svg](../public/assets/images/cube/spiked-ball.svg) |

If you use another Chromium browser, pass its executable path to the render command, for example `npm run render -- /usr/bin/chromium`.

The two [README screenshots](./images) are committed SVGs. Update them directly when the scenes they depict change.
