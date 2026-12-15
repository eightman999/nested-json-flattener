import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const FIELD_NEEDS_QUOTES = /[",\n\r]/;
const DOUBLE_QUOTE = /"/g;

function escapeCsvField(text) {
  if (FIELD_NEEDS_QUOTES.test(text)) {
    return '"' + text.replace(DOUBLE_QUOTE, '""') + '"';
  }
  return text;
}

function flattenInto(value, prefix, cells) {
  for (const key of Object.keys(value)) {
    const child = value[key];
    const column = prefix === "" ? key : prefix + "." + key;
    if (child !== null && typeof child === "object" && !Array.isArray(child)) {
      flattenInto(child, column, cells);
    } else {
      cells.set(column, child);
    }
  }
}

function valueToFieldText(value) {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return JSON.stringify(value);
  if (typeof value === "string") return value;
  return String(value);
}

function jsonToCsv(jsonText) {
  const records = JSON.parse(jsonText);

  const rows = new Array(records.length);
  const columnSet = new Set();
  for (let i = 0; i < records.length; i++) {
    const cells = new Map();
    flattenInto(records[i], "", cells);
    for (const column of cells.keys()) {
      columnSet.add(column);
    }
    rows[i] = cells;
  }

  const columns = [...columnSet].sort();
  const columnCount = columns.length;

  const lines = new Array(rows.length + 1);
  const headerFields = new Array(columnCount);
  for (let c = 0; c < columnCount; c++) {
    headerFields[c] = escapeCsvField(columns[c]);
  }
  lines[0] = headerFields.join(",");

  for (let r = 0; r < rows.length; r++) {
    const cells = rows[r];
    const fields = new Array(columnCount);
    for (let c = 0; c < columnCount; c++) {
      fields[c] = escapeCsvField(valueToFieldText(cells.get(columns[c])));
    }
    lines[r + 1] = fields.join(",");
  }

  return lines.join("\n") + "\n";
}

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

mkdirSync(outputDir, { recursive: true });

const entryNames = readdirSync(inputDir).sort();
for (const name of entryNames) {
  if (!name.endsWith(".in")) continue;
  const inputPath = join(inputDir, name);
  const outputPath = join(outputDir, name.slice(0, -3) + ".out");
  writeFileSync(outputPath, jsonToCsv(readFileSync(inputPath, "utf8")));
}
