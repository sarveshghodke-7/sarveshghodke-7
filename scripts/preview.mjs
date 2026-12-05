import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const README_PATH = path.join(ROOT_DIR, "README.md");
const OUTPUT_PATH = path.join(ROOT_DIR, "preview.html");

/**
 * Convert README markdown headings and horizontal rules while preserving embedded HTML blocks.
 * @param {string} markdown
 * @returns {string}
 */
export function renderReadmeBody(markdown) {
  return markdown
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (/^---+$/.test(trimmed)) {
        return "<hr />";
      }
      const heading = trimmed.match(/^(#{1,6})\s+(.+)$/);
      if (heading) {
        const level = heading[1].length;
        return `<h${level}>${heading[2]}</h${level}>`;
      }
      return line;
    })
    .join("\n");
}

/**
 * Build a standalone GitHub-dark HTML document for offline previewing.
 * @param {string} bodyHtml
 * @returns {string}
 */
export function buildPreviewHtml(bodyHtml) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>GitHub Profile Preview</title>
  <style>
    :root { color-scheme: dark; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 32px 16px;
      background: #010409;
      color: #e6edf3;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif;
      line-height: 1.5;
    }
    .readme-shell {
      max-width: 896px;
      margin: 0 auto;
      padding: 32px;
      background: #0d1117;
      border: 1px solid #30363d;
      border-radius: 6px;
    }
    h1, h2, h3, h4 {
      margin: 24px 0 16px;
      font-weight: 600;
      line-height: 1.25;
      color: #e6edf3;
    }
    h3 { font-size: 1.25em; }
    hr {
      height: 0.25em;
      padding: 0;
      margin: 24px 0;
      background-color: #30363d;
      border: 0;
    }
    img { max-width: 100%; height: auto; }
    a { color: #58a6ff; text-decoration: none; }
    table { border-collapse: collapse; margin: 16px auto; }
    td, th { padding: 6px 13px; border: 1px solid #30363d; }
  </style>
</head>
<body>
  <main class="readme-shell">
${bodyHtml}
  </main>
</body>
</html>
`;
}

async function main() {
  const readme = await readFile(README_PATH, "utf8");
  const html = buildPreviewHtml(renderReadmeBody(readme));
  await writeFile(OUTPUT_PATH, html, "utf8");
  console.log(`Generated offline preview at ${OUTPUT_PATH}`);
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  main();
}
