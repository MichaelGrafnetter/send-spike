// Draws the images that the build adds to the web root, in a headless browser. npm run build ends with it.
// The first is the GIF of frames that the animation shows as the trace spike where PixiJS 3D cannot run,
// so the GIF always matches the spike's model and its motion. The second is the picture that link previews show,
// drawn from the snapshot in the README. The last are the icons of the site, made from the spiked ball
// on the icon cube. Like the minified script, none of them is committed.
// It drives the Chrome or Edge that is installed on this computer. To use another Chromium-based browser,
// pass its path: npm run build -- /usr/bin/chromium
import { readFile, writeFile } from "node:fs/promises";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const framePaths = {
  spike: "public/assets/images/icons/spike-frames.gif",
  globe: "public/assets/images/desktop/globe-frames.gif",
};
// The snapshot of the animation that the README shows, and the link preview that is drawn from it.
const snapshotPath = ".github/images/trace-london.svg";
const previewPath = "public/assets/images/social-preview.png";
// Link previews are 1200 by 630 pixels. public/index.html states this size next to the picture's address.
const previewSize = { width: 1200, height: 630 };
// The face of the icon cube that the site's icons show, and the SVG favicon that is made from it.
const ballPath = "public/assets/images/cube/spiked-ball.svg";
const faviconPath = "public/favicon.svg";
// The background of the face fills its square. The favicon gets the same color with rounded corners instead.
const faceBackground = '<path fill="#959bf1" d="M0 0h64v64H0z"/>';
const faviconBackground = '<rect width="64" height="64" rx="12" fill="#959bf1"/>';
// The PNG icons that public/index.html names next to the SVG favicon. Each is a square of `size` pixels.
const icons = [
  // Browsers without SVG favicon support show this one. Like the SVG favicon, it is transparent around its rounded corners.
  { sourcePath: faviconPath, iconPath: "public/favicon.png", size: 48 },
  // iOS rounds the corners of a home screen icon itself, so this one is the whole square face of the cube.
  { sourcePath: ballPath, iconPath: "public/apple-touch-icon.png", size: 180 },
];

/**
 * Draws the spike and globe from their 3D meshes into the two fallback GIFs.
 * @param {import("playwright-core").Browser} browser The browser to draw with. It needs WebGL 2.
 */
async function renderFallbackFrames(browser) {
  // Bundle the page script from src with PixiJS, PixiJS 3D, and the GIF encoder from node_modules,
  // and keep the result in memory.
  const { outputFiles: [script] } = await build({
    entryPoints: ["src/fallbackframes.ts"], bundle: true, format: "esm", write: false, logLevel: "warning",
  });
  const page = await browser.newPage();
  // The page has a made-up address, and every request it makes is answered here: an empty page,
  // the bundled script, and the files of the web root, from which the script loads the spike's model.
  await page.route("**/*", route => {
    const { pathname } = new URL(route.request().url());
    if (pathname === "/") return route.fulfill({ contentType: "text/html", body: "" });
    if (pathname === "/fallbackframes.js") return route.fulfill({ contentType: "text/javascript", body: script.text });
    return route.fulfill({ path: `public${pathname}` });
  });
  await page.goto("http://localhost/");
  for (const [object, path] of Object.entries(framePaths)) {
    const gif = await page.evaluate(async object => (await import("/fallbackframes.js")).renderFrames(object), object);
    await writeFile(path, Buffer.from(gif, "base64"));
    console.log(`Wrote ${path}`);
  }
  await page.close();
}

/**
 * Draws the README's snapshot at the size of a link preview and writes it into the web root as a PNG.
 * @param {import("playwright-core").Browser} browser The browser to draw with.
 */
async function renderSocialPreview(browser) {
  const page = await browser.newPage({ viewport: previewSize, deviceScaleFactor: 1 });
  // The snapshot is 4:3 and a link preview is wider. So the snapshot takes the full height and stands in the middle,
  // and the page's own background color fills the bars to its left and right.
  const body = `<body style="margin: 0; background: #020407">
    <img src="/snapshot.svg" style="display: block; margin: 0 auto; height: 100vh" alt=""></body>`;
  // As above, the page has a made-up address, and its two requests are answered here.
  await page.route("**/*", route => {
    const { pathname } = new URL(route.request().url());
    if (pathname === "/") return route.fulfill({ contentType: "text/html", body });
    return route.fulfill({ path: snapshotPath });
  });
  // The page has finished loading only once the snapshot is drawn.
  await page.goto("http://localhost/");
  await page.screenshot({ path: previewPath });
  console.log(`Wrote ${previewPath}`);
}

/** Writes the SVG favicon into the web root: the face with the spiked ball, with the corners of its background rounded. */
async function writeFavicon() {
  const face = await readFile(ballPath, "utf8");
  // Without this check, a face with a reworded background would quietly become a favicon with square corners.
  if (!face.includes(faceBackground)) throw new Error(`Found no ${faceBackground} in ${ballPath} to round the corners of.`);
  await writeFile(faviconPath, face.replace(faceBackground, faviconBackground));
  console.log(`Wrote ${faviconPath}`);
}

/**
 * Draws each of the site's PNG icons from its SVG and writes it into the web root.
 * @param {import("playwright-core").Browser} browser The browser to draw with.
 */
async function renderIcons(browser) {
  // The SVG fills the page, and the page is as large as the icon.
  const body = `<body style="margin: 0"><img src="/icon.svg" style="display: block; width: 100vw; height: 100vh" alt=""></body>`;
  for (const { sourcePath, iconPath, size } of icons) {
    const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    // As above, the page has a made-up address, and its two requests are answered here.
    await page.route("**/*", route => {
      const { pathname } = new URL(route.request().url());
      if (pathname === "/") return route.fulfill({ contentType: "text/html", body });
      return route.fulfill({ path: sourcePath });
    });
    await page.goto("http://localhost/");
    // Without the page's white background, the PNG stays transparent wherever the SVG is.
    await page.screenshot({ path: iconPath, omitBackground: true });
    await page.close();
    console.log(`Wrote ${iconPath}`);
  }
}

const [executablePath] = process.argv.slice(2);
// The flag lets Chrome draw WebGL in software on a computer without a graphics chip, such as a build server.
const args = ["--enable-unsafe-swiftshader"];
const browser = executablePath
  ? await chromium.launch({ executablePath, args })
  : await chromium.launch({ channel: "chrome", args }).catch(() => chromium.launch({ channel: "msedge", args })).catch(() => {
    throw new Error("Found neither Chrome nor Edge. Pass the path of a Chromium-based browser: npm run build -- /usr/bin/chromium");
  });
try {
  await renderFallbackFrames(browser);
  await renderSocialPreview(browser);
  // The SVG favicon comes first, because one of the PNG icons is drawn from it.
  await writeFavicon();
  await renderIcons(browser);
} finally {
  await browser.close();
}
