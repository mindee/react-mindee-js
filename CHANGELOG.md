# CHANGELOG

## v2.0.0

See the [migration guide](https://react-mindee-js.netlify.app/docs/migration) for upgrade steps.

### Breaking changes

- the package is ESM only and ships `dist/index.js` (was `dist/index.mjs`)
- `konva` is a peer dependency, `^10.7.0` (was a bundled Konva 8 dependency): install it alongside the SDK
- the `Stage` from `getStage` and the nodes passed to the `options` callbacks are typed Konva 10 objects instead of `any`
- `AnnotationShape<T = any>` became `AnnotationShape<T extends object = object>`
- `options.zoom.max` is relative to the image fitted in the container instead of the absolute canvas scale
- `loadPdfDocument` is no longer exported, use `openPDF`
- `pdfjs-dist`, `heic2any` and `utif` are bundled as lazy chunks and no longer installed as dependencies

### Changes

- add `openPDF` to open a PDF once and render its pages on demand, with a priority queue, caching and abort support
- add the `usePDFDocument` hook to load PDF pages lazily, with prefetching and batches
- add `getZoomScale` to read the zoom relative to the fitted image
- add `getShapeFromNode` to read the `AnnotationShape` of a polygon (`attrs.shape` is still set)
- the PDF helpers accept a `File`, `Blob`, `ArrayBuffer` or `Uint8Array` as well as a URL
- deprecate `getImagesFromPDF` in favour of `openPDF` / `usePDFDocument`
- bundle the pdf.js worker (no more request to cdnjs) and upgrade pdfjs-dist to v6
- detect every HEIF MIME type and preprocess TIFF/HEIC images in the lens as well as in the viewer
- the lens falls back to the plain URL when it cannot fetch an image, and the viewer and lens share one fetch and one HEIC decode

### Fixes

- destroy the stage on unmount
- call the latest `onShapeClick`, `onShapeMultiSelect` and `getPointerPosition` callbacks instead of stale ones
- Ctrl/Alt multi-selection now disables dragging, and dragging follows the zoom when the key is released or the window loses focus
- redraw when `options` change, including values JSON cannot serialise, and reset removed selection rectangle settings
- keep shapes off the previous image while the next one loads, and log image load errors
- stop reapplying `customZoomLevel` on window resize
- keep full precision for the zoom scale, and let the wheel scroll the page when zoom is disabled
- replace the shared pdf.js worker after it errors

## v1.7.0

### Changes

- expose `getPDFPageCount` to return the number of pages in a PDF without rendering

## v1.6.9 (26/01/2026)

### Fixes

- fix pnpm version in package.json

## v1.6.8 (26/01/2026)

### Changes

- bump the supported React to v19

## v1.6.7 (25/06/2025)

### Changes

- bump the supported React to v18

## v1.6.6 (31/03/2025)

### Changes

- :children_crossing: updated to support dragging on shapes in annotation viewer

## v1.6.5 (16/10/2023)

### Changes

- :arrow_down: downgrade pdfjs-dist to support older browser versions

## v1.6.4 (15/10/2023)

### Changes

- remove beta tag

## v1.6.3 (15/10/2023)

### Changes

- use legacy build of pdfjs-dist

## v1.6.2 (10/10/2023)

### Changes

- :arrow_up: update pdfjs-dist to v4.10.38

## v1.6.1 (10/10/2023)

### Changes

- 🔇 remove console.log

## v1.6.0 (05/10/2023)

### Changes

- 🔨 disable cache when fetching annotation image

## v1.5.1 (05/09/2023)

### New

- ✨ Add support to HEIC and TIFF formats

## v1.4.0 (31/07/2023)

### New

- :construction_worker: add lint & publish workflow with GA

### Changes

- :wrench: move to vite
- :white_check_mark: improve test coverage
- :arrow_up: update typescript, react and cypress
- :wrench: migrate from yarn to pnpm
- :white_check_mark: rework tests
- :label: remove unnecessary any types
- :wrench: update eslint and prettier configs

## v1.3.9 (19/08/2022)

### Fixes

- 🐛 handle getImagesFromPDF exceptions

## v1.3.8 (20/07/2022)

### Fixes

- 🐛 :bug: fix multi-selection behavior

## v1.3.7 (12/05/2022)

### Fixes

- 🐛 rework getImagesFromPDF function to filter rejected pages

## v1.3.4 (22/04/2022)

### New

- :page_facing_up: change license to MIT

## v1.3.3 (04/04/2022)

### New

- ✨ add dynamic zoom

### Fixes

- 🐛 add image cross origin header

## v1.3.2 (06/01/2022)

### New

- ✨ add toBase64 utility function

### Changes

chg: 🚸 AnnotationViewer - add OS X support to multi selection event key

## v1.3.0 (07/09/2021)

### Changes

- 💥 replace web-components by pure React components
- 💥 Change AnnotationViewer & AnnotationLens props
- ♻️ refactor utility functions code
- ⚡️ improve canvas rendering performance
- 📝 replace docs library - use docusaurus

### New

- ✅ add visual testing using cypress
- 👷 add github test workflow

## v1.2.1 (31/08/2021)

### Changes

- :memo: change the website docs url in README

## v1.2.0 (20/08/2021)

### New

- 🎉 1.2.0 official release

## v1.2.0-rc3 (16/02/2021)

### Changes

- 🔧 update configuration files
- 📦 update packages
- 📝 change docs

## v1.2.0-rc2 (16/12/2020)

### New

- ✨ add AnnotationForm
- 🙈 add .gitignore and .eslintignore
- 🚸 add typescript support

### Change

- 💥 re-create base components using mindee-js
- 💥 change components API
- 📝 update documentation
- 🔥 delete legacy files

## v1.1.4 (14/10/2020)

### Change

- :children_crossing: update generateImagesFromShapes resolution

## v1.1.2 (05/08/2020)

### Fix

- 🐛 Rework promises in getImagesFromPDF function

## v1.1.1 (28/07/2020)

### Change

- 🚸 AnnotationSidebar - prevent event propagation on item click

## v1.1.0 (24/07/2020)

### New

- 🚸 Add more options for user
- 🚸 Add "active" className to annotationExplorer items

### Fix

- 🐛 AnnotationViewer should resize correctly

### Changes

- ⚡️ Fire resize event on canvas on fullscreen change
- ⚡️ Allow drag with zomm outside canvas

## v1.0.0 (20/07/2020)

- 🎉 First release
