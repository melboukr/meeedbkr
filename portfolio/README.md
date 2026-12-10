# Portfolio

This is a static portfolio for GitHub Pages. It uses Vite, TypeScript, and Three.js. The landing page, project case studies, and landmark links are HTML. The 3D scene loads as a separate module and has a static fallback.

Use Node.js 24. From this directory:

```sh
npm ci
npm run dev
npm run build
npm run preview
```

The production path is `/meeedbkr/`. The build includes a redirect for the earlier `/meeedbkr/portfolio/` URL. In the repository’s Pages settings, select **GitHub Actions** as the source. The Portfolio Pages workflow builds on pull requests and deploys from `main`.

The six landmark anchors in `index.html` point to the case studies on the page. The scene maps those same IDs to objects and camera targets. Keep project descriptions suitable for a public audience and check out-of-repository links while signed out.
