#!/usr/bin/env node
// Copy the compiled stylesheet next to the docs pages.
// GitHub Pages serves this repo from /docs, so `../dist/…` is outside the site.
// Shipping a copy inside docs/ lets the pages use one plain relative <link>
// that works from disk, from Pages and without JavaScript. Run by `npm run build`.
const fs = require("fs");
const path = require("path");

const src = path.resolve(__dirname, "..", "dist", "shopkit.min.css");
const dest = path.resolve(__dirname, "..", "docs", "shopkit.min.css");

if (!fs.existsSync(src)) {
  console.error("sync-docs: dist/shopkit.min.css is missing — run the sass build first.");
  process.exit(1);
}
fs.copyFileSync(src, dest);
console.log("sync-docs: docs/shopkit.min.css updated");
