import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";

const root = path.resolve(import.meta.dirname, "..");

const PAGES = [
  "quote/index.html",
  "quote-bay/index.html",
  "emergency/index.html",
  "photo-frame/index.html",
] as const;

const SCRIPT = "https://plausible.io/js/pa-PzZgYFdHT3isAywKPY7i-.js";
const TRACK = 'src="/track.js"';

function homeSnippet(): string {
  const home = readFileSync(path.join(root, "index.html"), "utf8");
  const start = home.indexOf("<!-- Privacy-friendly analytics by Plausible -->");
  const initAt = home.indexOf("plausible.init()");
  const end = home.indexOf("</script>", initAt);
  assert.ok(start !== -1 && initAt > start && end > initAt, "homepage Plausible snippet missing");
  const snippet = home.slice(start, end + "</script>".length);
  assert.ok(snippet.includes(SCRIPT), "homepage Plausible script missing");
  return snippet;
}

function assertPlausibleBeforeTrack(html: string, label: string, requireTrack: boolean): void {
  const snippetAt = html.indexOf(homeSnippet());
  const trackAt = html.indexOf(TRACK);
  assert.ok(snippetAt !== -1, `${label} lacks the Plausible script`);
  if (requireTrack) assert.ok(trackAt !== -1, `${label} lacks track.js`);
  if (trackAt !== -1) {
    assert.ok(snippetAt < trackAt, `${label} loads the Plausible script after track.js`);
  }
}

function builtPages(): string {
  const dir = mkdtempSync(path.join(tmpdir(), "dandp-plausible-"));
  for (const rel of ["package.json", "lib", "client", "server", "scripts", ...PAGES.map((page) => path.dirname(page))]) {
    cpSync(path.join(root, rel), path.join(dir, rel), { recursive: true });
  }
  symlinkSync(path.join(root, "node_modules"), path.join(dir, "node_modules"));
  execFileSync(process.execPath, ["--experimental-strip-types", "scripts/build.mjs"], {
    cwd: dir,
    stdio: "pipe",
  });
  return dir;
}

test("quote, quote bay, emergency and photo frame load Plausible before track.js", { timeout: 120_000 }, () => {
  for (const rel of PAGES) {
    assertPlausibleBeforeTrack(readFileSync(path.join(root, rel), "utf8"), rel, false);
  }

  const dir = builtPages();
  try {
    for (const rel of PAGES) {
      const built = readFileSync(path.join(dir, "public", rel), "utf8");
      assertPlausibleBeforeTrack(built, `public/${rel}`, true);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
