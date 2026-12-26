# Binary asset recovery attempt and frontend asset inventory — 2026-12-21

Repository: `sahaysetu/sahaysetu-platform` (branch `main`)
Preview Worker: `sahaysetu-platform-preview`

## Target asset

- Original path: `/sahaysetu-logo.png`
- Live Preview response: HTTP 200
- Content-Type: `image/png`
- Dimensions reported by the browser image viewer: 1536 × 1024
- ETag: `"8ed847b68ed8215453636bddcac7a4d1"`
- Cache status: HIT

## Recovery result

**The original PNG bytes have not been recovered.** The available Cloudflare Browser Run content operation returns an HTML image-viewer document containing an `<img src="/sahaysetu-logo.png">` reference, not the PNG response body. The Worker Script Content and Content v2 API responses expose the Worker modules (`worker.js` and `clinic-availability.js`) but do not expose the static asset binary bundle or an asset download manifest. The available Cloudflare Workers API specification exposes asset upload-session and upload operations, but no read/download operation for individual deployed Worker assets.

No image was recreated, re-encoded, screenshotted, or substituted. No file named `sahaysetu-logo.png` has been added to the repository.

## Remaining asset inspection

Scanned local asset references in:
- `public/index.html`
- `public/admin.html`
- `public/prescription.html`
- `public/styles.css`
- `public/admin-centre.css`
- All 14 recovered JavaScript files

Findings:
- The logo path `/sahaysetu-logo.png` is the only explicit raster/vector image or font-file reference found in the inspected HTML, CSS URL declarations, and JavaScript string references.
- Both recovered CSS files contain no `url(...)` references and no `@font-face` declarations.
- No explicit `.png`, `.jpg`, `.jpeg`, `.webp`, `.svg`, `.gif`, `.woff`, `.woff2`, `.ttf`, or `.otf` references were found beyond the logo.
- This scan cannot rule out image URLs assembled dynamically, URLs returned by APIs, or assets referenced by un-recovered source/configuration.

## Exact blocker / next required input

To preserve the original filename and bytes, recovery needs a supported raw-response or asset-export path that can return the actual HTTP response body for the existing Preview URL, or an export of the Worker static asset bundle. The current browser-content operation is text/HTML-only for this image and the Worker script-content endpoints omit the asset bytes.

Do not upload a replacement or redeploy the Worker as part of this recovery attempt. No Worker version, asset binding, D1 data, or Production resource was changed.
