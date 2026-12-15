import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

function* flattenEntries(obj, prefix) {
  for (const key of Object.keys(obj)) {
    const value = obj[key];
    const column = prefix ? prefix + "." + key : key;
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      yield* flattenEntries(value, column);
    } else {
      yield [column, value];
    }
  }
}

function cellToText(value) {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return JSON.stringify(value);
  if (typeof value === "string") return value;
  return String(value);
}

function quoteField(field) {
  if (/[",\n\r]/.test(field)) {
    return '"' + field.replace(/"/g, '""') + '"';
  }
  return field;
}

function toCsv(text) {
  const inputRows = JSON.parse(text);
  const table = [];
  const columnSet = new Set();
  for (const record of inputRows) {
    const cells = new Map(flattenEntries(record, ""));
    for (const column of cells.keys()) columnSet.add(column);
    table.push(cells);
  }
  const columns = [...columnSet].sort();
  const lines = [columns.map(quoteField).join(",")];
  for (const cells of table) {
    lines.push(columns.map((c) => quoteField(cellToText(cells.get(c)))).join(","));
  }
  return lines.join("\n") + "\n";
}

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outputDir, { recursive: true });
for (const name of readdirSync(inputDir).sort()) {
  if (!name.endsWith(".in")) continue;
  const csv = toCsv(readFileSync(join(inputDir, name), "utf8"));
  writeFileSync(join(outputDir, name.slice(0, -3) + ".out"), csv);
}
