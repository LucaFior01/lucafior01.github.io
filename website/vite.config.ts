/// <reference types="vitest/config" />
// Builds the site into dist/. The front page is plain HTML: its squares are
// written in here, at build time, so it needs no script. Each map is the page
// <name>/index.html at the top of the repository, served at /<name>/. Popmap
// and tariffmap build themselves (scripts/build.sh adds them).
import { existsSync, readdirSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import { defineConfig, type Plugin } from "vite";
import { finished } from "./home/catalogue";
import { tiles } from "./home/tiles";

const root = join(import.meta.dirname, "..");
const maps = readdirSync(root, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && !["website", "dist", "dist-example", "node_modules"].includes(entry.name))
  .map(({ name }) => name)
  .filter((name) => existsSync(join(root, name, "index.html")));

const frontPage: Plugin = {
  name: "front-page",
  transformIndexHtml: {
    // Before Vite looks for pictures to bundle.
    order: "pre",
    handler: (html) => html.replace("<!-- tiles -->", () => tiles(finished(root))),
  },
  // website/index.html on disk is / on the web, on your computer too.
  configureServer(server) {
    server.middlewares.use((request, _response, next) => {
      if (request.url === "/") request.url = "/website/index.html";
      next();
    });
  },
  writeBundle({ dir }) {
    const built = join(dir ?? join(root, "dist"), "website");
    if (!existsSync(join(built, "index.html"))) return;
    renameSync(join(built, "index.html"), join(built, "..", "index.html"));
    if (readdirSync(built).length === 0) rmSync(built, { recursive: true });
  },
};

export default defineConfig(({ mode }) => ({
  root,
  plugins: [frontPage],
  build: {
    rolldownOptions: {
      input: [
        "website/index.html",
        ...maps.map((name) => `${name}/index.html`),
        // The example is for trying the shared code, and is never published.
        ...(mode === "example" ? ["website/example/index.html"] : []),
      ],
    },
  },
  test: { include: ["**/*.test.ts"], exclude: ["**/node_modules/**", "popmap/**", "tariffmap/**"] },
}));
