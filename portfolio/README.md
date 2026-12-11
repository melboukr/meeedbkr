# Portfolio

This GitHub Pages portfolio uses Vite, TypeScript, and Three.js. A full-screen 3D world follows native scrolling through an introduction, six project stops, and a departure with public profile links. The chapters, case studies, and direct links live in HTML. This edition uses native scrolling throughout the journey.

Use Node.js 24 from this directory.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

The production path is `/meeedbkr/`. Open that path when previewing the build. The build redirects the earlier `/meeedbkr/portfolio/` URL. The Portfolio Pages workflow builds on pull requests and deploys from `main` through GitHub Actions.

Keep chapter IDs stable for shared links. The order of chapters in `index.html` matches the order of camera stops in the Three.js scene. Check the journey at 360 px and 390 px, including touch scrolling, keyboard navigation, both themes, reduced motion, and a browser with WebGL disabled. Keep project descriptions suitable for a public audience.

Space Grotesk and Instrument Serif are served locally from `public/fonts/`. Each font’s Open Font License is included alongside it.

The `experience/` directory holds the Oracle career overview and the three role pages. Each route is listed as an HTML input in `vite.config.ts` so it works as a direct link on GitHub Pages.

## Robot-guided edition

Relay is a procedural 3D robot that accompanies the visitor and comments on each project as it comes into view. Native scrolling holds the camera at an installation for its story, then moves it into the next space. All project details stay in the document and work on direct links.

The 3D world and Relay share one canvas. The journey opens in dark mode and honors the theme saved from the Experience pages. With WebGL disabled, the full story uses a static background and guide icon. Reduced-motion mode cuts between stops and holds the companion still.
