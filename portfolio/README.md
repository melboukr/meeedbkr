# Portfolio

This portfolio uses Vite, TypeScript, and Three.js. The camera and Relay follow native scrolling. Project descriptions, case studies, experience pages, and links are generated as HTML so they work without WebGL or JavaScript.

## Run locally

Use Node.js 24 and run these commands from the `portfolio/` directory.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

Open the `/meeedbkr/` path on the URL printed by Vite. The legacy `/meeedbkr/portfolio/` path redirects to the journey. GitHub Actions checks pull requests and deploys the production build from `main`.

## Edit content

Edit [content.json](content.json) to update the homepage, case studies, Relay messages, public links, and career timeline. Save while the development server is running to reload the browser. Run `npm run build` to validate the content and generate the production pages in `dist/`.

Add or reorder entries in `projects` to change the journey. Set `scene` to one of the existing scene names in the file to choose a modeled installation, or omit it for a generic installation. Keep project IDs stable so existing links keep working, and use those IDs in a role’s `relatedProjects` list. Add roles under `experience.roles`. Set the employer on each role and use its ID in `profile.currentRole` to change the role displayed on the homepage. A role’s ID becomes its path under `/meeedbkr/experience/`. After editing a role, open its direct URL and check its case-study links.

For example, duplicate a personal project, give it the ID `field-notes`, replace the story and `guidance`, and remove `scene` and `exhibit` to use the default installation. Its direct link is `/meeedbkr/#field-notes`. To add an experience page, copy a role, give it a unique ID such as `research-engineer`, and set `"relatedProjects": ["field-notes"]`. The role appears on the timeline and at `/meeedbkr/experience/research-engineer/`.

Use public-safe descriptions and absolute HTTPS or HTTP links. To add a category, add its display label to `labels.categories` and use the same key in a project’s `category`. Preview at 360 px and 390 px with keyboard navigation, both themes, reduced motion, and WebGL disabled. Space Grotesk and Instrument Serif are served locally from `public/fonts/`, with their licenses.
