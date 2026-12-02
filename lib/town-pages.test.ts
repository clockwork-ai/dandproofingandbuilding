import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { business } from "./business.ts";
import { formatWhich, which } from "./which.ts";

const root = path.resolve(import.meta.dirname, "..");

const AREAS = [
  {
    slug: "hale",
    h1: { roofers: "Roofers in Hale", builders: "Builders in Hale" },
    postcodes: ["WA14", "WA15"],
    nearby: ["altrincham", "sale", "trafford", "cheshire"],
    also: ["Bowdon"],
  },
  {
    slug: "heaton-and-lostock",
    h1: { roofers: "Roofers in Heaton and Lostock", builders: "Builders in Heaton and Lostock" },
    postcodes: ["BL1", "BL6"],
    nearby: ["bolton"],
    also: ["in Bolton", "Lostock"],
  },
  {
    slug: "wilmslow",
    h1: { roofers: "Roofers in Wilmslow", builders: "Builders in Wilmslow" },
    postcodes: ["SK9"],
    nearby: ["bramhall", "cheshire"],
    also: [] as string[],
  },
  {
    slug: "worsley",
    h1: { roofers: "Roofers in Worsley", builders: "Builders in Worsley" },
    postcodes: ["M28"],
    nearby: ["walkden", "boothstown"],
    also: [] as string[],
  },
] as const;

const KINDS = ["roofers", "builders"] as const;

/** The only edits on these files. Reversing them must restore the previous bytes. */
const EDITS: { file: string; from: string; to: string }[] = [
  {
    file: "roofers-altrincham/index.html",
    from: '<li><a href="../roofers-salford/">Salford</a></li><li><a href="../locations/">All areas</a></li>',
    to: '<li><a href="../roofers-salford/">Salford</a></li><li><a href="../roofers-hale/">Hale</a></li><li><a href="../locations/">All areas</a></li>',
  },
  {
    file: "roofers-cheshire/index.html",
    from: '<li><a href="../roofers-irlam/">Irlam</a></li><li><a href="../locations/">All areas</a></li>',
    to: '<li><a href="../roofers-irlam/">Irlam</a></li><li><a href="../roofers-hale/">Hale</a></li><li><a href="../roofers-wilmslow/">Wilmslow</a></li><li><a href="../locations/">All areas</a></li>',
  },
  {
    file: "roofers-bolton/index.html",
    from: '<li><a href="../roofers-walkden/">Walkden</a></li><li><a href="../locations/">All areas</a></li>',
    to: '<li><a href="../roofers-walkden/">Walkden</a></li><li><a href="../roofers-heaton-and-lostock/">Heaton and Lostock</a></li><li><a href="../locations/">All areas</a></li>',
  },
  {
    file: "roofers-bramhall/index.html",
    from: '<li><a href="../roofers-eccles/">Eccles</a></li><li><a href="../locations/">All areas</a></li>',
    to: '<li><a href="../roofers-eccles/">Eccles</a></li><li><a href="../roofers-wilmslow/">Wilmslow</a></li><li><a href="../locations/">All areas</a></li>',
  },
  {
    file: "roofers-walkden/index.html",
    from: '<li><a href="../roofers-farnworth/">Farnworth</a></li><li><a href="../locations/">All areas</a></li>',
    to: '<li><a href="../roofers-farnworth/">Farnworth</a></li><li><a href="../roofers-worsley/">Worsley</a></li><li><a href="../locations/">All areas</a></li>',
  },
  {
    file: "roofers-boothstown/index.html",
    from: '<li><a href="../roofers-kearsley/">Kearsley</a></li><li><a href="../locations/">All areas</a></li>',
    to: '<li><a href="../roofers-kearsley/">Kearsley</a></li><li><a href="../roofers-worsley/">Worsley</a></li><li><a href="../locations/">All areas</a></li>',
  },
  {
    file: "builders-altrincham/index.html",
    from: '<li><a href="../builders-salford/">Salford</a></li><li><a href="../locations/">All areas</a></li>',
    to: '<li><a href="../builders-salford/">Salford</a></li><li><a href="../builders-hale/">Hale</a></li><li><a href="../locations/">All areas</a></li>',
  },
  {
    file: "builders-cheshire/index.html",
    from: '<li><a href="../builders-irlam/">Irlam</a></li><li><a href="../locations/">All areas</a></li>',
    to: '<li><a href="../builders-irlam/">Irlam</a></li><li><a href="../builders-hale/">Hale</a></li><li><a href="../builders-wilmslow/">Wilmslow</a></li><li><a href="../locations/">All areas</a></li>',
  },
  {
    file: "builders-bolton/index.html",
    from: '<li><a href="../builders-walkden/">Walkden</a></li><li><a href="../locations/">All areas</a></li>',
    to: '<li><a href="../builders-walkden/">Walkden</a></li><li><a href="../builders-heaton-and-lostock/">Heaton and Lostock</a></li><li><a href="../locations/">All areas</a></li>',
  },
  {
    file: "builders-bramhall/index.html",
    from: '<li><a href="../builders-eccles/">Eccles</a></li><li><a href="../locations/">All areas</a></li>',
    to: '<li><a href="../builders-eccles/">Eccles</a></li><li><a href="../builders-wilmslow/">Wilmslow</a></li><li><a href="../locations/">All areas</a></li>',
  },
  {
    file: "builders-walkden/index.html",
    from: '<li><a href="../builders-farnworth/">Farnworth</a></li><li><a href="../locations/">All areas</a></li>',
    to: '<li><a href="../builders-farnworth/">Farnworth</a></li><li><a href="../builders-worsley/">Worsley</a></li><li><a href="../locations/">All areas</a></li>',
  },
  {
    file: "builders-boothstown/index.html",
    from: '<li><a href="../builders-kearsley/">Kearsley</a></li><li><a href="../locations/">All areas</a></li>',
    to: '<li><a href="../builders-kearsley/">Kearsley</a></li><li><a href="../builders-worsley/">Worsley</a></li><li><a href="../locations/">All areas</a></li>',
  },
  {
    file: "locations/index.html",
    from: '<div><b>Farnworth</b><a href="../roofers-farnworth/">Roofing</a><a href="../builders-farnworth/">Building</a></div><div><b>Hindley</b>',
    to: '<div><b>Farnworth</b><a href="../roofers-farnworth/">Roofing</a><a href="../builders-farnworth/">Building</a></div><div><b>Hale and Bowdon</b><a href="../roofers-hale/">Roofing</a><a href="../builders-hale/">Building</a></div><div><b>Heaton and Lostock</b><a href="../roofers-heaton-and-lostock/">Roofing</a><a href="../builders-heaton-and-lostock/">Building</a></div><div><b>Hindley</b>',
  },
  {
    file: "locations/index.html",
    from: '<div><b>Walkden</b><a href="../roofers-walkden/">Roofing</a><a href="../builders-walkden/">Building</a></div><div><b>Salford</b>',
    to: '<div><b>Walkden</b><a href="../roofers-walkden/">Roofing</a><a href="../builders-walkden/">Building</a></div><div><b>Wilmslow</b><a href="../roofers-wilmslow/">Roofing</a><a href="../builders-wilmslow/">Building</a></div><div><b>Worsley</b><a href="../roofers-worsley/">Roofing</a><a href="../builders-worsley/">Building</a></div><div><b>Salford</b>',
  },
  {
    file: "locations/index.html",
    from: '  "Farnworth",\n  "Hindley",',
    to: '  "Farnworth",\n  "Hale and Bowdon",\n  "Heaton and Lostock",\n  "Hindley",',
  },
  {
    file: "locations/index.html",
    from: '  "Walkden",\n  "Salford"',
    to: '  "Walkden",\n  "Wilmslow",\n  "Worsley",\n  "Salford"',
  },
  {
    file: "sitemap.xml",
    from: "  <url><loc>https://dandproofingandbuilding.co.uk/builders-hindley/</loc><lastmod>2026-11-13</lastmod></url>",
    to: "  <url><loc>https://dandproofingandbuilding.co.uk/builders-hale/</loc><lastmod>2026-11-13</lastmod></url>\n  <url><loc>https://dandproofingandbuilding.co.uk/builders-heaton-and-lostock/</loc><lastmod>2026-11-13</lastmod></url>\n  <url><loc>https://dandproofingandbuilding.co.uk/builders-hindley/</loc><lastmod>2026-11-13</lastmod></url>",
  },
  {
    file: "sitemap.xml",
    from: "  <url><loc>https://dandproofingandbuilding.co.uk/builders-walkden/</loc><lastmod>2026-11-13</lastmod></url>\n  <url><loc>https://dandproofingandbuilding.co.uk/contact-us/</loc><lastmod>2026-11-13</lastmod></url>",
    to: "  <url><loc>https://dandproofingandbuilding.co.uk/builders-walkden/</loc><lastmod>2026-11-13</lastmod></url>\n  <url><loc>https://dandproofingandbuilding.co.uk/builders-wilmslow/</loc><lastmod>2026-11-13</lastmod></url>\n  <url><loc>https://dandproofingandbuilding.co.uk/builders-worsley/</loc><lastmod>2026-11-13</lastmod></url>\n  <url><loc>https://dandproofingandbuilding.co.uk/contact-us/</loc><lastmod>2026-11-13</lastmod></url>",
  },
  {
    file: "sitemap.xml",
    from: "  <url><loc>https://dandproofingandbuilding.co.uk/roofers-hindley/</loc><lastmod>2026-11-13</lastmod></url>",
    to: "  <url><loc>https://dandproofingandbuilding.co.uk/roofers-hale/</loc><lastmod>2026-11-13</lastmod></url>\n  <url><loc>https://dandproofingandbuilding.co.uk/roofers-heaton-and-lostock/</loc><lastmod>2026-11-13</lastmod></url>\n  <url><loc>https://dandproofingandbuilding.co.uk/roofers-hindley/</loc><lastmod>2026-11-13</lastmod></url>",
  },
  {
    file: "sitemap.xml",
    from: "  <url><loc>https://dandproofingandbuilding.co.uk/roofers-walkden/</loc><lastmod>2026-11-13</lastmod></url>\n</urlset>",
    to: "  <url><loc>https://dandproofingandbuilding.co.uk/roofers-walkden/</loc><lastmod>2026-11-13</lastmod></url>\n  <url><loc>https://dandproofingandbuilding.co.uk/roofers-wilmslow/</loc><lastmod>2026-11-13</lastmod></url>\n  <url><loc>https://dandproofingandbuilding.co.uk/roofers-worsley/</loc><lastmod>2026-11-13</lastmod></url>\n</urlset>",
  },
];

const PRIOR_SHA: Record<string, string> = {
  "roofers-altrincham/index.html": "8775220baf8214bb720e6d5901476bb612f809e07ec40263f221b3b4e1820d17",
  "roofers-cheshire/index.html": "f2afdc4cb1ca31e57829d0ddea7e709aac8d523cf0c9bf535064e432b1e6942c",
  "roofers-bolton/index.html": "1fbe9e39c800f19333f69900b645e9ce2a66d423c36f97909b274835fe23f0d3",
  "roofers-bramhall/index.html": "da452116bb36a87881975980c061931442bf84b12bb571d6dffd8555d771b7ee",
  "roofers-walkden/index.html": "2c92f30da58c2107e87bea038ef4d3e5f144ed2ae5b378da39bb86ff998a5a11",
  "roofers-boothstown/index.html": "c6d06ff60489225d1f869471f86f2b14ab22286e88a9f629870f4f99e6d98785",
  "builders-altrincham/index.html": "390b29848d0d220fb0bb2ecaa5198204e46b8ef287cff845859753c2b3bddf4e",
  "builders-cheshire/index.html": "11e410d5436cd2b20b60a3f84fea05b64c424c1632499bcfb8270ef91163115c",
  "builders-bolton/index.html": "4c6c1640d39b7d41127914e99447e7142e58d19e86f4a0247220ab47af46cc1c",
  "builders-bramhall/index.html": "98e286c43f89218eb7069216bbab6f6c5cb6337b37aa31a7d763020528dc26c3",
  "builders-walkden/index.html": "070b2820c555264a4683e893e8d699bd218d580f3fa07a12094c69ca9541048b",
  "builders-boothstown/index.html": "a5b535be40f7d92eea03ce5174a1b104adedea7847893ed05a081b0c0c16867f",
  "locations/index.html": "7c2af7d6ebd1fd4f9fe84b83289af4552d6591bbc6869adfb440bb5569fc80dd",
  "sitemap.xml": "5e87b8fdeaa695c8122fe0fc8c1b9faaa6fc0027d322acb8575eca768319f6a7",
};

function read(rel: string): string {
  return readFileSync(path.join(root, rel), "utf8");
}

function sha(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

function page(kind: string, slug: string): string {
  return read(`${kind}-${slug}/index.html`);
}

function tag(html: string, name: "title"): string {
  const match = html.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`));
  assert.ok(match, `missing ${name}`);
  return match[1];
}

function meta(html: string, name: string): string {
  const match = html.match(new RegExp(`<meta name="${name}" content="([^"]*)"`));
  assert.ok(match, `missing meta ${name}`);
  return match[1];
}

function prop(html: string, name: string): string {
  const match = html.match(new RegExp(`<meta property="${name}" content="([^"]*)"`));
  assert.ok(match, `missing ${name}`);
  return match[1];
}

function filled(text: string): string {
  return text
    .replaceAll("{{WHICH_RATING}}", which.rating)
    .replaceAll("{{WHICH_COUNT}}", String(which.count))
    .replaceAll("&amp;", "&");
}

function h1s(html: string): string[] {
  return [...html.matchAll(/<h1>([\s\S]*?)<\/h1>/g)].map((match) => match[1]);
}

function areaHrefs(html: string): string[] {
  const ul = html.match(/<ul class="area">([\s\S]*?)<\/ul>/);
  assert.ok(ul, "missing nearby list");
  return [...ul[1].matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
}

function reviews(html: string): string {
  const start = html.indexOf('<div class="revs">');
  const end = html.indexOf("</div></div></section>", start);
  assert.ok(start !== -1 && end > start, "missing reviews");
  return html.slice(start, end);
}

function analytics(html: string): string {
  const start = html.indexOf("<!-- Privacy-friendly analytics by Plausible -->");
  const init = html.indexOf("plausible.init()");
  const end = html.indexOf("</script>", init);
  assert.ok(start !== -1 && init > start && end > init, "missing Plausible");
  return html.slice(start, end + "</script>".length);
}

function allHtml(): string[] {
  const out: string[] = [];
  const walk = (dir: string, rel: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === "node_modules" || entry.name === "public" || entry.name.startsWith(".")) continue;
      const childRel = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(path.join(dir, entry.name), childRel);
      else if (entry.name.endsWith(".html")) out.push(childRel);
    }
  };
  walk(root, "");
  return out;
}

function owners(files: string[], value: (html: string, file: string) => string[]): Map<string, string[]> {
  const found = new Map<string, string[]>();
  for (const file of files) {
    const html = read(file);
    for (const item of value(html, file)) {
      const list = found.get(item) ?? [];
      list.push(file);
      found.set(item, list);
    }
  }
  return found;
}

test("the eight new area pages exist, with unique titles, metas and H1s", () => {
  const files = allHtml();
  const titles = owners(files, (html) => (html.includes("<title>") ? [tag(html, "title")] : []));
  const metas = owners(files, (html) => (html.includes('name="description"') ? [meta(html, "description")] : []));
  const headings = owners(files, (html) => h1s(html));

  const seenIntro = new Set<string>();
  for (const area of AREAS) {
    for (const kind of KINDS) {
      const rel = `${kind}-${area.slug}/index.html`;
      const html = page(kind, area.slug);
      const title = tag(html, "title");
      const description = meta(html, "description");
      const heading = h1s(html);
      assert.deepEqual(heading, [area.h1[kind]], rel);
      assert.deepEqual(titles.get(title), [rel], `title collision for ${rel}`);
      assert.deepEqual(metas.get(description), [rel], `meta collision for ${rel}`);
      assert.deepEqual(headings.get(area.h1[kind]), [rel], `H1 collision for ${rel}`);
      const shownTitle = filled(title);
      const shownMeta = filled(description);
      assert.ok(shownTitle.length >= 30 && shownTitle.length <= 60, `${rel} title length ${shownTitle.length}`);
      assert.ok(shownMeta.length >= 70 && shownMeta.length <= 160, `${rel} meta length ${shownMeta.length}`);
      const intro = html.match(/<\/h1>\s*<p>([\s\S]*?)<\/p>/);
      assert.ok(intro, `${rel} intro`);
      assert.equal(seenIntro.has(intro[1]), false, `${rel} intro is copied`);
      seenIntro.add(intro[1]);
    }
  }
});

test("new pages name their postcodes, skip the mile clause, and link only to real neighbours", () => {
  for (const area of AREAS) {
    for (const kind of KINDS) {
      const rel = `${kind}-${area.slug}/index.html`;
      const html = page(kind, area.slug);
      assert.equal(/\bmiles?\b/i.test(html), false, rel);
      assert.equal(html.includes("\u2014") || html.includes("\u2013"), false, rel);
      assert.equal(/noindex/i.test(html), false, rel);
      for (const code of area.postcodes) assert.ok(html.includes(code), `${rel} ${code}`);
      for (const extra of area.also) assert.ok(html.includes(extra), `${rel} ${extra}`);
      assert.ok(html.includes("Recent D & P jobs across Greater Manchester."), rel);
      assert.equal(h1s(html).length, 1, rel);

      const canonical = html.match(/<link rel="canonical" href="([^"]+)">/g) ?? [];
      assert.equal(canonical.length, 1, rel);
      const url = `https://dandproofingandbuilding.co.uk/${kind}-${area.slug}/`;
      assert.ok(html.includes(`href="${url}"`), rel);
      assert.equal(prop(html, "og:url"), url, rel);
      assert.equal(prop(html, "og:title"), tag(html, "title"), rel);
      assert.equal(prop(html, "og:description"), meta(html, "description"), rel);
      assert.ok(prop(html, "og:image").startsWith("https://"), rel);
      assert.ok(html.includes('name="twitter:card"'), rel);

      const hrefs = areaHrefs(html);
      const slugs = hrefs
        .filter((href) => href !== "../locations/")
        .map((href) => {
          const match = href.match(new RegExp(`^\\.\\./${kind}-([^/]+)/$`));
          assert.ok(match, `${rel} unexpected nearby ${href}`);
          return match[1];
        });
      assert.deepEqual(slugs, [...area.nearby], rel);
      for (const href of hrefs) {
        const folder = href === "../locations/" ? "locations" : href.replace(/^\.\.\//, "").replace(/\/$/, "");
        assert.ok(existsSync(path.join(root, folder, "index.html")), `${rel} -> ${href}`);
      }
      assertBrokenLinks(html, `${kind}-${area.slug}`, rel);
    }
  }
});

test("new pages keep Walkden phones, Which? quotes, and Plausible before track.js", () => {
  const roofersWalkden = read("roofers-walkden/index.html");
  const buildersWalkden = read("builders-walkden/index.html");
  const phones = (html: string) => ({
    tel: [...html.matchAll(/tel:\+\d+/g)].map((match) => match[0]).sort(),
    wa: [...html.matchAll(/https:\/\/wa\.me\/\d+/g)].map((match) => match[0]).sort(),
    shown: [...html.matchAll(/\b0\d{4} \d{6}\b/g)].map((match) => match[0]).sort(),
  });
  const roofPhones = phones(roofersWalkden);
  const buildPhones = phones(buildersWalkden);
  for (const area of AREAS) {
    for (const kind of KINDS) {
      const html = page(kind, area.slug);
      const template = kind === "roofers" ? roofersWalkden : buildersWalkden;
      assert.deepEqual(phones(html), kind === "roofers" ? roofPhones : buildPhones, kind + area.slug);
      assert.equal(reviews(html), reviews(template), `${kind}-${area.slug} reviews`);
      assert.equal(analytics(html), analytics(template), `${kind}-${area.slug} Plausible`);
      assert.equal(html.includes('src="/track.js"'), false);
      const withTrack = html.replace(/<body(\s[^>]*)?>/i, (match) => `${match}\n<script src="/track.js"></script>`);
      assert.ok(withTrack.indexOf("plausible.init()") < withTrack.indexOf('src="/track.js"'));
      assert.ok(html.includes("01942 802880") && html.includes("07587 415299"));
    }
  }
});

test("existing nearby lists gained the new link and nothing else was rewritten", () => {
  const byFile = new Map<string, { from: string; to: string }[]>();
  for (const edit of EDITS) {
    const list = byFile.get(edit.file) ?? [];
    list.push(edit);
    byFile.set(edit.file, list);
  }
  for (const [file, edits] of byFile) {
    let text = read(file);
    for (const edit of edits) {
      assert.equal(text.split(edit.to).length - 1, 1, `${file} missing the new link`);
      text = text.replace(edit.to, edit.from);
    }
    assert.equal(sha(text), PRIOR_SHA[file], file);
  }
});

test("chat knowledge names the four areas, with postcodes and no miles, and the copies match", () => {
  const blockStart = business.knowledge.indexOf("Town pages with no mile figure published.");
  const blockEnd = business.knowledge.indexOf("Westhoughton is the base", blockStart);
  assert.ok(blockStart !== -1 && blockEnd > blockStart);
  const block = business.knowledge.slice(blockStart, blockEnd);
  assert.equal(/\d+\s+miles?\b/i.test(block), false);
  assert.equal(/miles away|miles from/i.test(block), false);
  assert.equal(business.knowledge.includes("has no town page and no postcode of its own"), false);
  assert.ok(business.knowledge.includes("Worsley now has roofing and building pages and postcode M28"));
  assert.ok(business.knowledge.includes("Hale and Bowdon, WA14, WA15"));
  assert.ok(business.knowledge.includes("Heaton and Lostock in Bolton, BL1, BL6"));
  assert.ok(business.knowledge.includes("Wilmslow, SK9"));
  assert.ok(business.knowledge.includes("not on the home page mile list"));
  assert.equal(business.knowledge.includes("\u2014") || business.knowledge.includes("\u2013"), false);
  for (const slug of ["hale", "heaton-and-lostock", "wilmslow", "worsley"]) {
    assert.ok(business.pages.includes(`/roofers-${slug}`), slug);
    assert.ok(business.pages.includes(`/builders-${slug}`), slug);
  }
  for (const copy of ["api/chat.js", "api/quote.js", "api/cleanup-enquiries.js"]) {
    const js = read(copy);
    assert.ok(js.includes("Worsley now has roofing and building pages and postcode M28"), copy);
    assert.ok(js.includes("Hale and Bowdon, WA14, WA15"), copy);
    assert.ok(js.includes("Heaton and Lostock in Bolton, BL1, BL6"), copy);
    assert.ok(js.includes("Wilmslow, SK9"), copy);
    assert.ok(js.includes('"heaton-and-lostock"'), copy);
    assert.equal(js.includes("has no town page and no postcode of its own"), false, copy);
  }
});

test("which.json, the home mile list, robots and the verification file stay clear of the new areas", () => {
  const whichJson = read("lib/which.json");
  assert.equal(formatWhich(which), whichJson);
  for (const word of ["Hale", "Bowdon", "Wilmslow", "Worsley", "Heaton", "Lostock", "01942", "07587"]) {
    assert.equal(whichJson.includes(word), false, word);
  }
  const home = read("index.html");
  for (const slug of AREAS.map((area) => area.slug)) {
    assert.equal(home.includes(`roofers-${slug}`), false, slug);
    assert.equal(home.includes(`builders-${slug}`), false, slug);
  }
  assert.equal(home.includes("Hale"), false);
  assert.equal(home.includes("Wilmslow"), false);
  assert.ok(home.includes("Worsley"));
  const robots = read("robots.txt");
  assert.ok(robots.includes("Sitemap: https://dandproofingandbuilding.co.uk/sitemap.xml"));
  assert.equal(robots.split("\n").some((line) => line.trim() === "Disallow: /"), false);
  for (const area of AREAS) {
    for (const kind of KINDS) {
      assert.equal(robots.includes(`/${kind}-${area.slug}`), false);
    }
  }
  const sitemap = read("sitemap.xml");
  for (const area of AREAS) {
    for (const kind of KINDS) {
      const line = `  <url><loc>https://dandproofingandbuilding.co.uk/${kind}-${area.slug}/</loc><lastmod>2026-11-13</lastmod></url>`;
      assert.equal(sitemap.split(line).length - 1, 1, line);
    }
  }
  assert.ok(existsSync(path.join(root, "google8befe8a7d9c26cd2.html")));
});

function assertBrokenLinks(html: string, folder: string, label: string): void {
  const refs = [
    ...html.matchAll(/\b(?:href|src)="([^"]+)"/g),
  ].map((match) => match[1]);
  for (const ref of refs) {
    if (/^(https?:|tel:|mailto:|#)/.test(ref)) continue;
    const base = new URL(`https://dandproofingandbuilding.co.uk/${folder}/`);
    const url = new URL(ref, base);
    let pathname = decodeURIComponent(url.pathname);
    if (pathname.endsWith("/")) pathname += "index.html";
    const file = pathname.replace(/^\//, "");
    assert.ok(existsSync(path.join(root, file)), `${label} broken ${ref}`);
  }
}
