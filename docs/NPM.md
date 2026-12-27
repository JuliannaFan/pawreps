# npm dependencies and bundle estimates

Regenerate after installing the locked dependencies with `npm ci` in `web/`. Run `node scripts/credits.mjs` before rebuilding the static site. It uses the installed packages and a production Vite build in memory. The [full notices](../web/public/licenses.txt) ship at `./licenses.txt`.

## Runtime packages

These are unmodified npm releases. Each JavaScript chunk is compressed by Node.js at gzip level 9 and apportioned by the length of tree-shaken modules before minification. Shared compression makes package values approximate. Transitive code has its own rows. The radix-ui entry can be zero because its exports resolve to individual @radix-ui packages.

Emitted fonts, WASM and module loaders are measured separately and attributed to their source packages. All font subsets are counted, although a browser may load fewer. MediaPipe includes its SIMD loader and WASM (2971657 bytes). A device without SIMD loads the alternate pair (2967318 bytes) instead. The pose weights, CareNeed models and site assets have separate notices.

The compiled application across all routes contains 314016 gzip bytes of JavaScript and 11968 gzip bytes of CSS. This includes first-party code. Shared CSS is excluded from per-package estimates. Lazy routes defer substantial transfers. The sum of rows is unsuitable as a homepage transfer estimate.

| Package | Version | Declared license | Estimated gzip bytes |
|---|---|---|---:|
| [@fontsource-variable/bricolage-grotesque](https://www.npmjs.com/package/@fontsource-variable/bricolage-grotesque/v/6.0.1) | 6.0.1 | OFL-1.1 | 78423 |
| [@fontsource-variable/dm-sans](https://www.npmjs.com/package/@fontsource-variable/dm-sans/v/6.0.0) | 6.0.0 | OFL-1.1 | 61384 |
| [@mediapipe/tasks-vision](https://www.npmjs.com/package/@mediapipe/tasks-vision/v/0.10.22-rc.20250304) | 0.10.22-rc.20250304 | Apache-2.0 | 3012211 |
| [canvas-confetti](https://www.npmjs.com/package/canvas-confetti/v/1.9.4) | 1.9.4 | ISC | 4278 |
| [i18next](https://www.npmjs.com/package/i18next/v/25.10.10) | 25.10.10 | MIT | 13327 |
| [lucide-react](https://www.npmjs.com/package/lucide-react/v/0.544.0) | 0.544.0 | ISC | 5538 |
| [onnxruntime-web](https://www.npmjs.com/package/onnxruntime-web/v/1.22.0) | 1.22.0 | MIT | 2916227 |
| [papaparse](https://www.npmjs.com/package/papaparse/v/5.7.2) | 5.7.2 | MIT | 5224 |
| [qrcode.react](https://www.npmjs.com/package/qrcode.react/v/4.2.0) | 4.2.0 | ISC | 7297 |
| [radix-ui](https://www.npmjs.com/package/radix-ui/v/1.10.1) | 1.10.1 | MIT | 0 |
| [react](https://www.npmjs.com/package/react/v/19.3.1) | 19.3.1 | MIT | 3423 |
| [react-dom](https://www.npmjs.com/package/react-dom/v/19.3.1) | 19.3.1 | MIT | 105690 |
| [sonner](https://www.npmjs.com/package/sonner/v/2.0.8) | 2.0.8 | MIT | 11017 |
| [zustand](https://www.npmjs.com/package/zustand/v/5.1.1) | 5.1.1 | MIT | 255 |

## Production transitive dependencies

The lockfile marks 106 package entries as production, including some type-only peers. Entries with no rendered module contribute zero estimated bytes. Each upstream package keeps its original license.

| Package | Version | Declared license | Estimated gzip bytes |
|---|---|---|---:|
| [@babel/runtime](https://www.npmjs.com/package/@babel/runtime/v/7.29.20) | 7.29.20 | MIT | 0 |
| [@floating-ui/core](https://www.npmjs.com/package/@floating-ui/core/v/1.8.1) | 1.8.1 | MIT | 0 |
| [@floating-ui/dom](https://www.npmjs.com/package/@floating-ui/dom/v/1.8.1) | 1.8.1 | MIT | 0 |
| [@floating-ui/react-dom](https://www.npmjs.com/package/@floating-ui/react-dom/v/2.1.10) | 2.1.10 | MIT | 0 |
| [@floating-ui/utils](https://www.npmjs.com/package/@floating-ui/utils/v/0.2.13) | 0.2.13 | MIT | 0 |
| [@protobufjs/aspromise](https://www.npmjs.com/package/@protobufjs/aspromise/v/1.1.2) | 1.1.2 | BSD-3-Clause | 0 |
| [@protobufjs/base64](https://www.npmjs.com/package/@protobufjs/base64/v/1.1.2) | 1.1.2 | BSD-3-Clause | 0 |
| [@protobufjs/codegen](https://www.npmjs.com/package/@protobufjs/codegen/v/2.0.5) | 2.0.5 | BSD-3-Clause | 0 |
| [@protobufjs/eventemitter](https://www.npmjs.com/package/@protobufjs/eventemitter/v/1.1.1) | 1.1.1 | BSD-3-Clause | 0 |
| [@protobufjs/fetch](https://www.npmjs.com/package/@protobufjs/fetch/v/1.1.1) | 1.1.1 | BSD-3-Clause | 0 |
| [@protobufjs/float](https://www.npmjs.com/package/@protobufjs/float/v/1.0.2) | 1.0.2 | BSD-3-Clause | 0 |
| [@protobufjs/path](https://www.npmjs.com/package/@protobufjs/path/v/1.1.2) | 1.1.2 | BSD-3-Clause | 0 |
| [@protobufjs/pool](https://www.npmjs.com/package/@protobufjs/pool/v/1.1.0) | 1.1.0 | BSD-3-Clause | 0 |
| [@protobufjs/utf8](https://www.npmjs.com/package/@protobufjs/utf8/v/1.1.2) | 1.1.2 | BSD-3-Clause | 0 |
| [@radix-ui/react-accessible-icon](https://www.npmjs.com/package/@radix-ui/react-accessible-icon/v/1.2.7) | 1.2.7 | MIT | 0 |
| [@radix-ui/react-accordion](https://www.npmjs.com/package/@radix-ui/react-accordion/v/1.3.8) | 1.3.8 | MIT | 0 |
| [@radix-ui/react-alert-dialog](https://www.npmjs.com/package/@radix-ui/react-alert-dialog/v/1.2.8) | 1.2.8 | MIT | 0 |
| [@radix-ui/react-arrow](https://www.npmjs.com/package/@radix-ui/react-arrow/v/1.1.23) | 1.1.23 | MIT | 0 |
| [@radix-ui/react-aspect-ratio](https://www.npmjs.com/package/@radix-ui/react-aspect-ratio/v/1.2.6) | 1.2.6 | MIT | 0 |
| [@radix-ui/react-avatar](https://www.npmjs.com/package/@radix-ui/react-avatar/v/1.3.7) | 1.3.7 | MIT | 0 |
| [@radix-ui/react-checkbox](https://www.npmjs.com/package/@radix-ui/react-checkbox/v/1.4.8) | 1.4.8 | MIT | 0 |
| [@radix-ui/react-collapsible](https://www.npmjs.com/package/@radix-ui/react-collapsible/v/1.2.8) | 1.2.8 | MIT | 0 |
| [@radix-ui/react-collection](https://www.npmjs.com/package/@radix-ui/react-collection/v/1.2.6) | 1.2.6 | MIT | 0 |
| [@radix-ui/react-compose-refs](https://www.npmjs.com/package/@radix-ui/react-compose-refs/v/1.1.7) | 1.1.7 | MIT | 179 |
| [@radix-ui/react-context](https://www.npmjs.com/package/@radix-ui/react-context/v/1.3.2) | 1.3.2 | MIT | 682 |
| [@radix-ui/react-context-menu](https://www.npmjs.com/package/@radix-ui/react-context-menu/v/2.5.3) | 2.5.3 | MIT | 0 |
| [@radix-ui/react-dialog](https://www.npmjs.com/package/@radix-ui/react-dialog/v/1.3.8) | 1.3.8 | MIT | 3306 |
| [@radix-ui/react-direction](https://www.npmjs.com/package/@radix-ui/react-direction/v/1.2.2) | 1.2.2 | MIT | 0 |
| [@radix-ui/react-dismissable-layer](https://www.npmjs.com/package/@radix-ui/react-dismissable-layer/v/1.3.1) | 1.3.1 | MIT | 3660 |
| [@radix-ui/react-dropdown-menu](https://www.npmjs.com/package/@radix-ui/react-dropdown-menu/v/2.3.3) | 2.3.3 | MIT | 0 |
| [@radix-ui/react-focus-guards](https://www.npmjs.com/package/@radix-ui/react-focus-guards/v/1.2.4) | 1.2.4 | MIT | 267 |
| [@radix-ui/react-focus-scope](https://www.npmjs.com/package/@radix-ui/react-focus-scope/v/1.4.1) | 1.4.1 | MIT | 2538 |
| [@radix-ui/react-form](https://www.npmjs.com/package/@radix-ui/react-form/v/0.3.7) | 0.3.7 | MIT | 0 |
| [@radix-ui/react-hover-card](https://www.npmjs.com/package/@radix-ui/react-hover-card/v/1.3.3) | 1.3.3 | MIT | 0 |
| [@radix-ui/react-id](https://www.npmjs.com/package/@radix-ui/react-id/v/1.1.9) | 1.1.9 | MIT | 120 |
| [@radix-ui/react-label](https://www.npmjs.com/package/@radix-ui/react-label/v/2.1.23) | 2.1.23 | MIT | 0 |
| [@radix-ui/react-menu](https://www.npmjs.com/package/@radix-ui/react-menu/v/2.3.3) | 2.3.3 | MIT | 0 |
| [@radix-ui/react-menubar](https://www.npmjs.com/package/@radix-ui/react-menubar/v/1.3.3) | 1.3.3 | MIT | 0 |
| [@radix-ui/react-navigation-menu](https://www.npmjs.com/package/@radix-ui/react-navigation-menu/v/1.4.8) | 1.4.8 | MIT | 0 |
| [@radix-ui/react-one-time-password-field](https://www.npmjs.com/package/@radix-ui/react-one-time-password-field/v/0.3.1) | 0.3.1 | MIT | 0 |
| [@radix-ui/react-password-toggle-field](https://www.npmjs.com/package/@radix-ui/react-password-toggle-field/v/0.2.8) | 0.2.8 | MIT | 0 |
| [@radix-ui/react-popover](https://www.npmjs.com/package/@radix-ui/react-popover/v/1.5.1) | 1.5.1 | MIT | 0 |
| [@radix-ui/react-popper](https://www.npmjs.com/package/@radix-ui/react-popper/v/1.5.3) | 1.5.3 | MIT | 0 |
| [@radix-ui/react-portal](https://www.npmjs.com/package/@radix-ui/react-portal/v/1.3.3) | 1.3.3 | MIT | 590 |
| [@radix-ui/react-presence](https://www.npmjs.com/package/@radix-ui/react-presence/v/1.1.17) | 1.1.17 | MIT | 1296 |
| [@radix-ui/react-primitive](https://www.npmjs.com/package/@radix-ui/react-primitive/v/2.2.6) | 2.2.6 | MIT | 170 |
| [@radix-ui/react-progress](https://www.npmjs.com/package/@radix-ui/react-progress/v/1.2.7) | 1.2.7 | MIT | 0 |
| [@radix-ui/react-radio-group](https://www.npmjs.com/package/@radix-ui/react-radio-group/v/1.5.8) | 1.5.8 | MIT | 0 |
| [@radix-ui/react-roving-focus](https://www.npmjs.com/package/@radix-ui/react-roving-focus/v/1.3.1) | 1.3.1 | MIT | 0 |
| [@radix-ui/react-scroll-area](https://www.npmjs.com/package/@radix-ui/react-scroll-area/v/1.4.7) | 1.4.7 | MIT | 0 |
| [@radix-ui/react-select](https://www.npmjs.com/package/@radix-ui/react-select/v/2.5.3) | 2.5.3 | MIT | 0 |
| [@radix-ui/react-separator](https://www.npmjs.com/package/@radix-ui/react-separator/v/1.2.6) | 1.2.6 | MIT | 0 |
| [@radix-ui/react-slider](https://www.npmjs.com/package/@radix-ui/react-slider/v/1.7.3) | 1.7.3 | MIT | 0 |
| [@radix-ui/react-slot](https://www.npmjs.com/package/@radix-ui/react-slot/v/1.5.6) | 1.5.6 | MIT | 896 |
| [@radix-ui/react-switch](https://www.npmjs.com/package/@radix-ui/react-switch/v/1.4.8) | 1.4.8 | MIT | 0 |
| [@radix-ui/react-tabs](https://www.npmjs.com/package/@radix-ui/react-tabs/v/1.2.8) | 1.2.8 | MIT | 0 |
| [@radix-ui/react-toast](https://www.npmjs.com/package/@radix-ui/react-toast/v/1.3.8) | 1.3.8 | MIT | 0 |
| [@radix-ui/react-toggle](https://www.npmjs.com/package/@radix-ui/react-toggle/v/1.2.7) | 1.2.7 | MIT | 0 |
| [@radix-ui/react-toggle-group](https://www.npmjs.com/package/@radix-ui/react-toggle-group/v/1.2.8) | 1.2.8 | MIT | 0 |
| [@radix-ui/react-toolbar](https://www.npmjs.com/package/@radix-ui/react-toolbar/v/1.2.8) | 1.2.8 | MIT | 0 |
| [@radix-ui/react-tooltip](https://www.npmjs.com/package/@radix-ui/react-tooltip/v/1.5.3) | 1.5.3 | MIT | 0 |
| [@radix-ui/react-use-callback-ref](https://www.npmjs.com/package/@radix-ui/react-use-callback-ref/v/1.1.9) | 1.1.9 | MIT | 108 |
| [@radix-ui/react-use-controllable-state](https://www.npmjs.com/package/@radix-ui/react-use-controllable-state/v/1.3.6) | 1.3.6 | MIT | 567 |
| [@radix-ui/react-use-effect-event](https://www.npmjs.com/package/@radix-ui/react-use-effect-event/v/0.0.9) | 0.0.9 | MIT | 143 |
| [@radix-ui/react-use-escape-keydown](https://www.npmjs.com/package/@radix-ui/react-use-escape-keydown/v/1.1.10) | 1.1.10 | MIT | 0 |
| [@radix-ui/react-use-is-hydrated](https://www.npmjs.com/package/@radix-ui/react-use-is-hydrated/v/0.1.5) | 0.1.5 | MIT | 0 |
| [@radix-ui/react-use-layout-effect](https://www.npmjs.com/package/@radix-ui/react-use-layout-effect/v/1.1.8) | 1.1.8 | MIT | 17 |
| [@radix-ui/react-use-previous](https://www.npmjs.com/package/@radix-ui/react-use-previous/v/1.1.6) | 1.1.6 | MIT | 0 |
| [@radix-ui/react-use-size](https://www.npmjs.com/package/@radix-ui/react-use-size/v/1.1.10) | 1.1.10 | MIT | 0 |
| [@radix-ui/react-visually-hidden](https://www.npmjs.com/package/@radix-ui/react-visually-hidden/v/1.2.19) | 1.2.19 | MIT | 0 |
| [@radix-ui/utils](https://www.npmjs.com/package/@radix-ui/utils/v/0.0.8) | 0.0.8 | MIT | 5005 |
| [csstype](https://www.npmjs.com/package/csstype/v/3.2.4) | 3.2.4 | MIT | 0 |
| [detect-node-es](https://www.npmjs.com/package/detect-node-es/v/1.1.0) | 1.1.0 | MIT | 0 |
| [flatbuffers](https://www.npmjs.com/package/flatbuffers/v/25.9.23) | 25.9.23 | Apache-2.0 | 0 |
| [get-nonce](https://www.npmjs.com/package/get-nonce/v/1.0.1) | 1.0.1 | MIT | 23 |
| [guid-typescript](https://www.npmjs.com/package/guid-typescript/v/1.0.9) | 1.0.9 | ISC | 0 |
| [long](https://www.npmjs.com/package/long/v/5.3.2) | 5.3.2 | Apache-2.0 | 0 |
| [onnxruntime-common](https://www.npmjs.com/package/onnxruntime-common/v/1.22.0) | 1.22.0 | MIT | 0 |
| [platform](https://www.npmjs.com/package/platform/v/1.3.6) | 1.3.6 | MIT | 0 |
| [protobufjs](https://www.npmjs.com/package/protobufjs/v/7.6.6) | 7.6.6 | BSD-3-Clause | 0 |
| [react-remove-scroll](https://www.npmjs.com/package/react-remove-scroll/v/2.7.2) | 2.7.2 | MIT | 2443 |
| [react-remove-scroll-bar](https://www.npmjs.com/package/react-remove-scroll-bar/v/2.3.9) | 2.3.9 | MIT | 724 |
| [react-style-singleton](https://www.npmjs.com/package/react-style-singleton/v/2.2.3) | 2.2.3 | MIT | 377 |
| [scheduler](https://www.npmjs.com/package/scheduler/v/0.28.0) | 0.28.0 | MIT | 1846 |
| [tslib](https://www.npmjs.com/package/tslib/v/2.9.1) | 2.9.1 | 0BSD | 354 |
| [undici-types](https://www.npmjs.com/package/undici-types/v/7.24.6) | 7.24.6 | MIT | 0 |
| [use-callback-ref](https://www.npmjs.com/package/use-callback-ref/v/1.3.3) | 1.3.3 | MIT | 547 |
| [use-sidecar](https://www.npmjs.com/package/use-sidecar/v/1.1.3) | 1.1.3 | MIT | 469 |

## Direct development dependencies

These tools are used for checks, builds, type information and tests. They incur zero package runtime bytes. The emitted stylesheet and small Vite helpers are included in the application totals. The MPL-2.0 accessibility runner stays in the test environment.

| Package | Version | Declared license | Estimated gzip bytes |
|---|---|---|---:|
| [@axe-core/playwright](https://www.npmjs.com/package/@axe-core/playwright/v/4.14.1) | 4.14.1 | MPL-2.0 | 0 |
| [@playwright/test](https://www.npmjs.com/package/@playwright/test/v/1.66.1) | 1.66.1 | Apache-2.0 | 0 |
| [@tailwindcss/vite](https://www.npmjs.com/package/@tailwindcss/vite/v/4.3.5) | 4.3.5 | MIT | 0 |
| [@types/canvas-confetti](https://www.npmjs.com/package/@types/canvas-confetti/v/1.9.0) | 1.9.0 | MIT | 0 |
| [@types/node](https://www.npmjs.com/package/@types/node/v/24.19.5) | 24.19.5 | MIT | 0 |
| [@types/papaparse](https://www.npmjs.com/package/@types/papaparse/v/5.5.3) | 5.5.3 | MIT | 0 |
| [@types/react](https://www.npmjs.com/package/@types/react/v/19.3.4) | 19.3.4 | MIT | 0 |
| [@types/react-dom](https://www.npmjs.com/package/@types/react-dom/v/19.3.0) | 19.3.0 | MIT | 0 |
| [@vitejs/plugin-react](https://www.npmjs.com/package/@vitejs/plugin-react/v/5.2.0) | 5.2.0 | MIT | 0 |
| [lighthouse](https://www.npmjs.com/package/lighthouse/v/13.9.1) | 13.9.1 | Apache-2.0 | 0 |
| [prettier](https://www.npmjs.com/package/prettier/v/3.10.3) | 3.10.3 | MIT | 0 |
| [tailwindcss](https://www.npmjs.com/package/tailwindcss/v/4.3.5) | 4.3.5 | MIT | 0 |
| [typescript](https://www.npmjs.com/package/typescript/v/5.9.3) | 5.9.3 | Apache-2.0 | 0 |
| [vite](https://www.npmjs.com/package/vite/v/7.3.8) | 7.3.8 | MIT | 0 |
| [vitest](https://www.npmjs.com/package/vitest/v/4.1.12) | 4.1.12 | MIT | 0 |

## Supplementary credits

* Both fonts retain their SIL Open Font License notices. Lucide includes the Feather MIT notice and qrcode.react includes Project Nayuki’s MIT-licensed generator.
* The package metadata for [guid-typescript](https://github.com/NicolasDeveloper/guid-typescript) gives ISC and the author name nicolas. Version 1.0.9 ships no separate copyright text. The aggregate preserves the author field and the standard ISC license terms.
* The following upstream files supplement the package contents. Microsoft’s combined notices cover multiple build variants, including components outside the browser build.

- [ort-mit](https://raw.githubusercontent.com/microsoft/onnxruntime/v1.22.0/LICENSE)
- [ort-third](https://raw.githubusercontent.com/microsoft/onnxruntime/v1.22.0/ThirdPartyNotices.txt)
- [mediapipe-license](https://raw.githubusercontent.com/google-ai-edge/mediapipe/v0.10.22/LICENSE)
- [qr](https://raw.githubusercontent.com/zpao/qrcode.react/v4.2.0/src/third-party/qrcodegen/LICENSE)
