// Minifies the script and stylesheet from src into public/assets and writes their source maps,
// and compresses the fonts from src/fonts into public/assets/fonts as WOFF2.
// Pass --watch to rebuild the script and stylesheet whenever a source file changes.
// Pass --serve to serve the public folder over HTTP instead, without building anything.
import { copyFile, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { basename, extname, join } from "node:path";
import { build, context } from "esbuild";
import ts from "typescript";
import wawoff2 from "wawoff2";

// Take the JavaScript language level from tsconfig.json so the editor, tsc, and esbuild agree.
const { config, error } = ts.readConfigFile("tsconfig.json", ts.sys.readFile);
if (error) throw new Error(ts.flattenDiagnosticMessageText(error.messageText, "\n"));
const target = config.compilerOptions.target.toLowerCase();

/** @type {import("esbuild").BuildOptions} */
const options = {
  // Each key is the output path under outdir, without its extension.
  entryPoints: {
    "scripts/send-spike": "src/send-spike.ts",
    "styles/send-spike": "src/send-spike.css",
  },
  outdir: "public/assets",
  // Combine send-spike.ts, the modules it imports, and PixiJS and PixiJS 3D from node_modules into a single script.
  bundle: true,
  // Keep URLs relative to the generated stylesheet for fonts and the dinosaur mask.
  external: ["../fonts/*", "../images/buttons/dinosaur.svg"],
  // The script is an ES module, which the page loads with type="module".
  format: "esm",
  target,
  // The stylesheet nests its rules. Write them out flat, so browsers without CSS nesting read them too.
  supported: { nesting: false },
  minify: true,
  sourcemap: true,
  logLevel: "info",
};

/**
 * Compresses each TrueType or OpenType font in src/fonts into a WOFF2 file in public/assets/fonts,
 * which is all the page loads.
 * WOFF2 only packs a font more tightly: the browser unpacks the same font, with every glyph and its name.
 * The license of each font goes with it, as the SIL Open Font License asks for every copy.
 * The GUST Font License of TeX Gyre Heros asks the same.
 */
async function compressFonts() {
  const from = "src/fonts", to = "public/assets/fonts";
  // TrueType fonts, and OpenType fonts with PostScript outlines. WOFF2 holds either.
  const fontTypes = [".ttf", ".otf"];
  await mkdir(to, { recursive: true });
  for (const file of (await readdir(from)).sort()) {
    if (extname(file) === ".txt") {
      await copyFile(join(from, file), join(to, file));
    } else if (fontTypes.includes(extname(file))) {
      const font = await readFile(join(from, file));
      const compressed = await wawoff2.compress(font);
      const target = join(to, `${basename(file, extname(file))}.woff2`);
      await writeFile(target, compressed);
      const kilobytes = bytes => `${(bytes / 1024).toFixed(1)}kb`;
      console.log(`  ${target}  ${kilobytes(compressed.length)}, from ${kilobytes(font.length)}`);
    }
  }
}

if (process.argv.includes("--serve")) {
  // A context without entry points is a plain static file server for the web root.
  // The debug configurations in .vscode/launch.json open this address.
  const server = await context({ logLevel: "info" });
  await server.serve({ servedir: "public", host: "127.0.0.1", port: 8000 });
} else if (process.argv.includes("--watch")) {
  // The fonts are compressed once, when watching starts. They change far too rarely to watch them.
  await compressFonts();
  const watcher = await context(options);
  await watcher.watch();
} else {
  await compressFonts();
  await build(options);
}
