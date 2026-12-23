#!/usr/bin/env node
// Builds a review page from a Markdown document.
//
//   node tools/review-page/build.mjs <doc.md> [--title "Plan Review"] [--out path.html]
//
// Every list item and every paragraph under a heading becomes one requirement
// with a stable id: <section-slug>-<n> (e.g. "business-rules-3").
// The output is a single HTML file ready for the Artifact tool. See README.md.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, basename, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const src = args.find((a, i) => !a.startsWith("--") && !(args[i - 1] || "").startsWith("--"));
if (!src) {
  console.error('Usage: node build.mjs <doc.md> [--title "Name"] [--out file.html]');
  process.exit(1);
}
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

const md = readFileSync(src, "utf8");
const slug = (s) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "section";

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const inline = (s) =>
  esc(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>");
const plain = (s) => s.replace(/`([^`]+)`/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\*([^*]+)\*/g, "$1");

let docTitle = basename(src, ".md");
const sections = [];
let section = null;
let current = null; // the item being built
const used = new Set();

function ensureSection(name) {
  let s = slug(name);
  while (used.has(s)) s += "-x";
  used.add(s);
  section = { id: s, title: name, items: [] };
  sections.push(section);
}
function startItem(kind, text) {
  if (!section) ensureSection("Overview");
  current = { kind, raw: text };
  section.items.push(current);
}

for (const line of md.split(/\r?\n/)) {
  let m;
  if ((m = line.match(/^#\s+(.+)/))) { docTitle = m[1].trim(); current = null; continue; }
  if ((m = line.match(/^#{2,6}\s+(.+)/))) { ensureSection(m[1].trim()); current = null; continue; }
  if (!line.trim()) { current = null; continue; }
  if ((m = line.match(/^\s*(?:[-*+]|\d+[.)])\s+(.*)/))) { startItem("list", m[1].trim()); continue; }
  if (current) current.raw += " " + line.trim();
  else startItem("para", line.trim());
}

const requirements = [];
for (const s of sections) {
  s.items.forEach((it, i) => {
    const r = { id: `${s.id}-${i + 1}`, section: s.title, sectionId: s.id, kind: it.kind, html: inline(it.raw), text: plain(it.raw) };
    requirements.push(r);
  });
}

const data = {
  source: relative(process.cwd(), src),
  docTitle,
  builtAt: new Date().toISOString(),
  sections: sections.filter((s) => s.items.length).map((s) => ({ id: s.id, title: s.title })),
  requirements,
};

const title = opt("--title") || `${docTitle.split(/[—–:-]/)[0].trim()} Review`;
const json = JSON.stringify(data).replace(/</g, "\\u003c");
const template = readFileSync(join(here, "template.html"), "utf8");
const html = template.replace("__PAGE_TITLE__", esc(title)).replace("__REVIEW_DATA__", () => json);

const out = opt("--out") || join(here, "dist", `${basename(src, ".md")}.html`);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log(`Wrote ${out}: ${requirements.length} requirements in ${data.sections.length} sections`);
