// Take a map's two square pictures for the front page.
//
//   npm run pictures -- <name> ["link settings"]
//
// for instance: npm run pictures -- straits "c=ITA&v=20,30,2"
// It needs Playwright with Chromium, which is not one of the site's own packages.

import { createRequire } from "node:module";
import { join } from "node:path";
import { createServer } from "vite";

const [name, settings = ""] = process.argv.slice(2);
if (name === undefined) throw new Error("Which map? npm run pictures -- <name>");
const { chromium } = createRequire(import.meta.url)("playwright");

const server = await createServer({ configFile: "website/vite.config.ts", logLevel: "error" });
await server.listen();
const address = new URL(`/${name}/?picture&${settings}`, server.resolvedUrls.local[0]).href;
/** Better no picture than an empty one. */
function fail(reason) {
  console.error(`No pictures taken: ${reason}`);
  process.exit(1);
}

const browser = await chromium.launch();
for (const [theme, file] of [["light", "preview.jpg"], ["dark", "preview-dark.jpg"]]) {
  const page = await browser.newPage({ viewport: { width: 720, height: 720 }, colorScheme: theme });
  page.on("pageerror", (error) => fail(error.message));
  await page.goto(address, { waitUntil: "networkidle" });
  if ((await page.locator(".app[data-picture] canvas").count()) === 0) fail("the map did not start");
  if ((await page.locator(".loading").count()) > 0) fail("the map could not load its data");
  await page.waitForTimeout(1500); // colours fade in
  await page.screenshot({ path: join(name, file), type: "jpeg", quality: 84 });
}
await browser.close();
await server.close();
