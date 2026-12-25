/// <reference types="vitest/config" />
// Builds the site into dist/. The front page is plain HTML: its squares are
// written in here, at build time, so it needs no script.
import { defineConfig } from "vite";
import { finished } from "./home/catalogue";
import { tiles } from "./home/tiles";

export default defineConfig({
  plugins: [
    {
      name: "front-page-tiles",
      transformIndexHtml: {
        // Before Vite looks for pictures to bundle.
        order: "pre",
        handler: (html) => html.replace("<!-- tiles -->", () => tiles(finished(import.meta.dirname))),
      },
    },
  ],
  test: { include: ["home/**/*.test.ts"] },
});
