# Time Capsule

Scroll through a Three.js archive of Mohammed El-Boukri’s career and projects. Each chamber holds an artifact and a physical inscription. The final chamber contains the experience and profile links. Touch, a mouse wheel, or the usual keyboard scrolling commands move the camera in either direction. Tab focuses the in-world links. Reduced motion moves directly between chambers.

## Run locally

Use Node.js 24 from `portfolio/`.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

Open the printed local URL under `/meeedbkr/`. The build produces a static site in `dist/`. The readable HTML archive also works with JavaScript or WebGL disabled.

## Edit the archive

Update [content.json](content.json) and save to refresh the development preview. The opening and closing inscriptions are under `journey.start` and `journey.end`. Each project’s `caption` appears on its 3D plaque. Its longer contribution, decision and verified outcome appear in the readable archive.

Keep `experience.roles` newest first. The journey visits the roles from oldest to newest, then visits the `projects` in their array order. A new project automatically gets an artifact. Specify an existing `scene` to use a particular model. Keep IDs stable for links such as `/meeedbkr/#mcp` and `/meeedbkr/experience/ic2/`. Set `profile.links` to edit the physical links at the exit.

The production workflow deploys pushes to `main`. The time capsule is developed separately on `portfolio-time-capsule`.
