# Time Capsule

Scroll through a Three.js archive of Mohammed El-Boukri’s career and projects. Scroll toward a closed chamber to release its mechanism, then pass through to the artifact and its inscription. Scrolling back retraces the same opening. The final chamber contains the experience and profile links. Touch, a mouse wheel, or the usual keyboard scrolling commands move the camera in either direction. Tab focuses the in-world links. Reduced motion moves directly between chambers.

## Run locally

Use Node.js 24 from `portfolio/`.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

Open the printed local URL at `/`. The build produces a static site in `dist/`. The readable HTML archive also works with JavaScript or WebGL disabled.

## Edit the archive

Update [content.json](content.json) and save to refresh the development preview. The opening and closing inscriptions are under `journey.start` and `journey.end`. Each project’s `caption` introduces its chamber. Edit its `steps` array of `{ "title", "caption" }` objects to change the inscriptions that appear as the machine runs. The MCP lights and ranking columns take their numbers from the project’s `exhibit` data. Projects without custom steps show their contribution, decision, and verified result.

Keep `experience.roles` newest first. The journey visits the roles from oldest to newest, then visits the `projects` in their array order. A new project automatically gets an artifact. The project’s `category` determines its entrance. Work chambers use a split vault door, and personal projects use a folding iris. Specify an existing `scene` to use a particular artifact. Keep IDs stable for links such as `/#mcp` and `/experience/ic2/`. Role contributions appear inside the chamber as you scroll. Set `relatedProjects` to link directly to other chambers, and `profile.links` to edit the external links at the exit. Existing `/experience/` URLs open their matching chamber. Append `?view=archive` to a legacy experience URL to use its readable HTML edition.

Publish updates from `main` in [melboukr/melboukr.github.io](https://github.com/melboukr/melboukr.github.io). GitHub Actions builds the portfolio at [melboukr.github.io](https://melboukr.github.io/). The workflow in `melboukr/meeedbkr` publishes redirects for the old project URLs.
