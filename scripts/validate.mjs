import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const ASSETS_DIR = path.join(ROOT_DIR, "assets");

const XML_ENTITY_OR_BARE_AMP = /&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[\da-fA-F]+);)/g;

/**
 * Validate a single SVG string for basic XML well-formedness and accessibility metadata.
 * @param {string} filename
 * @param {string} content
 * @returns {string[]} List of validation errors (empty when valid).
 */
export function validateSvgContent(filename, content) {
  const errors = [];
  const trimmed = content.trim();

  if (!trimmed.startsWith("<svg") || !trimmed.endsWith("</svg>")) {
    errors.push(`${filename}: must start with <svg and end with </svg>`);
  }

  const openTagMatch = trimmed.match(/^<svg\b[^>]*>/);
  const openTag = openTagMatch ? openTagMatch[0] : "";

  for (const attr of ["width", "height", "viewBox"]) {
    if (!new RegExp(`\\b${attr}=["'][^"']+["']`).test(openTag)) {
      errors.push(`${filename}: missing ${attr} attribute on root <svg>`);
    }
  }

  const hasAriaLabel = /\baria-label(?:ledby)?=["'][^"']+["']/.test(openTag);
  const hasTitle = /<title\b[^>]*>[^<]+<\/title>/.test(trimmed);
  if (!hasAriaLabel && !hasTitle) {
    errors.push(`${filename}: missing accessibility label (aria-label, aria-labelledby, or <title>)`);
  }

  const withoutComments = trimmed.replace(/<!--[\s\S]*?-->/g, "");
  if (XML_ENTITY_OR_BARE_AMP.test(withoutComments)) {
    errors.push(`${filename}: contains unescaped '&' outside XML comments`);
  }
  XML_ENTITY_OR_BARE_AMP.lastIndex = 0;

  return errors;
}

async function main() {
  const entries = (await readdir(ASSETS_DIR)).filter((name) => name.endsWith(".svg")).sort();

  if (entries.length === 0) {
    console.error("No .svg files found in assets/");
    process.exitCode = 1;
    return;
  }

  const allErrors = [];

  for (const file of entries) {
    const raw = await readFile(path.join(ASSETS_DIR, file), "utf8");
    const fileErrors = validateSvgContent(file, raw);
    if (fileErrors.length > 0) {
      allErrors.push(...fileErrors);
    } else {
      console.log(`PASS  assets/${file}`);
    }
  }

  if (allErrors.length > 0) {
    for (const err of allErrors) {
      console.error(`FAIL  ${err}`);
    }
    process.exitCode = 1;
    return;
  }

  console.log(`\nValidated ${entries.length} SVG assets successfully.`);
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  main();
}
