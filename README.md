<h1 align="center">DockForge</h1>
<p align="center">Build an animated navigation dock in your browser and export the source for your website.</p>
<p align="center">By <a href="https://github.com/wqzx0">WQZX</a> · MIT License</p>

![DockForge editor showing the Aurora dock, item list and properties](docs/preview.png)

## Run locally

Install Node.js 22.12 or newer and npm, then run

```sh
npm ci
npm run dev
```

Open the URL Vite prints. The editor uses React, TypeScript, Tailwind CSS, Motion, Zustand, dnd-kit and CodeMirror. Projects, images, presets and preferences stay in your browser. The app needs no account, API key or backend.

## Design a dock

- Start with one of 16 presets, generate a random design or save a custom preset.
- Add links, buttons, separators, images or a theme toggle. Search the icon library or upload a PNG, WebP, JPEG or SVG. SVGs are sanitized and rasterized locally.
- Drag items by their handles. For keyboard reordering, focus a handle, press Space, move with the arrow keys and press Space again.
- Customize colors, glass, layered shadows, icon overrides, animation physics, tooltips and active indicators. Test the result in desktop, laptop, tablet, phone or custom viewports.
- Use **Settings** to switch projects, import or export JSON, or clear local storage. Projects autosave in IndexedDB. Export JSON to move a project between browsers.

The preview handles navigation locally so you can test active states without leaving the editor. The generated component follows the configured links. The theme toggle switches a `dark` class on the page root. Define your own dark theme styles in the host application.

## Export

Choose **Export Code** to download a ZIP for plain HTML/CSS/JavaScript, React JS, React TS, React with Tailwind, Next.js App Router or Vue 3. Choose JSON for an editable configuration. Expand **Source code** to inspect individual files and copy their contents.

Each component package includes a shared browser runtime, styles, embedded icons and setup instructions. Serve the HTML package over HTTP. For a framework project, copy the extracted files together and import the component. A React example follows.

```tsx
import Dock from './Dock'

export default function App() {
  return (
    <main>
      <section id="home">Home</section>
      <Dock />
    </main>
  )
}
```

The dock emits a bubbling `dock:select` event when a user activates an item. Use its `detail.id`, `detail.name` and `detail.kind` to connect action buttons to your own application. Give absolute docks a positioned parent. Inline docks follow normal document flow.

## Shortcuts

| Action | Windows / Linux | macOS |
| --- | --- | --- |
| Undo / redo | Ctrl+Z / Ctrl+Y | Cmd+Z / Cmd+Shift+Z |
| Import | Ctrl+O | Cmd+O |
| Export | Ctrl+E | Cmd+E |
| Preview | Ctrl+P | Cmd+P |
| Close dialog or drawer | Esc | Esc |

The dock supports arrow-key navigation, focus tooltips and reduced motion. Touch users can activate items directly.

## Build and test

```sh
npm test
npm run build
npm run preview
```

For browser tests, stop the preview server first. Playwright starts its own server and tests the production build, including standalone exports.

```sh
npx playwright install chromium
npm run test:browser
```

To use an installed Chromium-compatible browser, set `DOCKFORGE_BROWSER` to its executable path. The framework tests compile and mount exported components in isolated pages. The Next.js test exercises the client component with React.

For static hosting, publish the contents of `dist/`. For GitHub Pages, place those files on a separate `gh-pages` branch and select its root in **Settings → Pages**. Vite uses relative asset URLs.

## License

[MIT](LICENSE) · [Contributing](CONTRIBUTING.md)

Lucide icons use ISC and MIT licensing. Simple Icons uses CC0. Brand marks belong to their respective owners. Keep the included icon license with exported components and follow each brand's usage rules.
