# Marathon Plan Viewer

A local-first, static web application to visualize marathon training plans.

## Getting Started

1.  **Install Dependencies:**
    ```bash
    npm install
    ```

2.  **Run Locally:**
    ```bash
    npm run dev
    ```

3.  **Build for Production:**
    ```bash
    npm run build
    ```

## Adding Plans

1.  Add your YAML plan file to `public/plans/`, with catalog metadata (`shortName`, `startingMi`, `peakMi`) in its header.
2.  Run `node scripts/generate-manifest.js` to regenerate the catalog (`public/plans/manifest.json` + bundled fallback `src/data/plans.json`). There is no hand-edited registry.

## Deployment

This app is designed for GitHub Pages.
The build output in `dist/` can be deployed directly.
