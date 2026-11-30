---
sidebar_position: 5
---

# Migration

## From v1.x to v2.0

### Requirements

- `Node.js >= 22.13` to build. The published package targets modern browsers and is compatible with React 18 and 19.
- The package is ESM only. pdf.js and the HEIC decoder are loaded lazily as separate chunks, so your bundler must support dynamic `import()` (every mainstream bundler does).

### `zoom.max` is now relative to the fitted image

Previously `options.zoom.max` was compared against the absolute canvas scale, so the reachable magnification depended on the pixel size of the image. It is now a factor relative to the image **fitted in the container** (`1` = fits). If you relied on the old behaviour, lower large values (a `max` of `10` now means "ten times the fitted size").

### Konva 10

The library now uses Konva 10 (v1 used Konva 8). The `Stage` handed out by `getStage` and the Konva nodes passed to the `options` callbacks are Konva 10 objects. If you call Konva APIs on them directly, check the breaking changes of Konva 9 and 10 in the [Konva changelog](https://github.com/konvajs/konva/blob/master/CHANGELOG.md).

These objects are also typed as Konva types now, where v1 exposed them as `any`. Code that relied on `any` may stop compiling: for example `stage.findOne(...)` returns `Node | undefined`, and `polygon.getAttr('stroke')` is `string | CanvasGradient | undefined`. Narrow these values before using them.

`konva` is now a peer dependency instead of being bundled: install it yourself (`npm install konva@^10`), so that your app and the SDK share a single copy.

### Stricter `AnnotationShape` typing

`AnnotationShape<T = any>` became `AnnotationShape<T extends object = object>`. A bare `AnnotationShape` no longer lets you read your own fields; declare them instead:

```ts
// v1
const label = (shape: AnnotationShape) => shape.featureName

// v2
type FieldShape = AnnotationShape<{ featureName: string }>
const label = (shape: FieldShape) => shape.featureName
```

A `FieldShape[]` can be passed as `data.shapes` as is. The callbacks (`onShapeClick`, `onShapeMultiSelect`…) and `getShapeFromNode` still give a bare `AnnotationShape`, so cast it there:

```tsx
<AnnotationViewer
  data={{ image, shapes }}
  onShapeClick={(shape) => select((shape as FieldShape).featureName)}
/>
```

### PDF helpers

| v1                                           | v2                                                                                                                         |
|:---------------------------------------------|:---------------------------------------------------------------------------------------------------------------------------|
| `getImagesFromPDF(url)` renders every page   | **Deprecated.** Use [usePDFDocument](/docs/Utils/use-pdf-document) or [openPDF](/docs/Utils/open-pdf) to render on demand  |
| `getImagesFromPDF(url, maxPages, onSuccess)` | Still supported, now also accepts a `File`/`Blob`/`ArrayBuffer` and a trailing `resolution`                                |
| `getPDFPageCount(url)`                       | Unchanged, also accepts a `File`/`Blob`/`ArrayBuffer`                                                                      |
| URL string required                          | Any `PDFSource`; `URL.createObjectURL()` is no longer needed for a `File`                                                  |
| Pages returned as base64 data URLs           | New APIs return `blob:` object URLs by default (lighter, revoked on `destroy()`); pass `{ output: 'data-url' }` for base64 |

### Image formats

- HEIC/HEIF files are now detected by every HEIF MIME type (`image/heic`, `image/heif` and their `-sequence` variants); previously only `image/heic` was converted.
- The HEIC decoder (`heic2any`) is loaded lazily, only when such a file is displayed.

### Reading the shape from a polygon

The `options.onClick`, `onMouseEnter` and `onMouseLeave` callbacks still receive the Konva `Line`, and `polygon.attrs.shape` / `polygon.getAttr('shape')` still return its `AnnotationShape`. Prefer the new [getShapeFromNode](/docs/Utils/get-shape-from-node) export, which is typed, or the `onShapeClick`, `onShapeMouseEnter` and `onShapeMouseLeave` props, which receive the shape directly.

### Removed

- `loadPdfDocument` (internal pdf.js loader) is no longer exported. Use `openPDF`.

## From v1.2 to v1.3

> Version 1.3 API becomes simpler. Here is the changes :

| Version 1.2                         |                 Version 1.3                 | description                                                                                                                                                                                                   |
| :---------------------------------- | :-----------------------------------------: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `image`, `orientation` and `shapes` | `data` : {`image`, `orientation`, `shapes`} | The 3 main props has been placed inside **data** props to keep the canvas state consistent between outer state changes. This update was necessary to avoid some performance issues noticed on some use cases. |
| `styles`                            |                   `style`                   |                                                                                                                                                                                                               |
