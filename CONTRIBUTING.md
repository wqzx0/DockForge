# Contributing to DockForge

Use Node.js 22.12+ and npm. Fork the repository, create a branch, run `npm ci` and start the editor with `npm run dev`.

Keep the editor and exported docks consistent. The standalone runtime in `src/animations/runtime.js` and its CSS run in both environments. Keep those files free of application-specific dependencies. Update the schema in `src/types/config.ts` when adding properties and retain compatibility with saved projects.

- Keep images and project data local. Validate imported URLs and sanitize uploaded SVGs.
- Include tests for changes to configuration, interactions or generated files.
- Run `npm test`, `npm run build` and `npm run test:browser` before submitting a pull request.
- Describe the change and include screenshots for visible changes. Keep build files, local data and dependencies out of the repository.

Contributions are covered by the [MIT license](LICENSE).
