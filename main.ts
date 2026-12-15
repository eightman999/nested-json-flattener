// Algorithm: parse the JSON array, recursively flatten nested plain objects
// into dot-joined keys while keeping arrays as compact JSON strings, collect
// every column name, sort them lexicographically, then write the header plus
// one CSV row per input object using RFC 4180 quoting.
// Empty nested objects contribute no column; null or missing fields print as empty strings.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

// Flatten nested plain objects into dotted keys; arrays stay compact JSON.
function flattenInto(obj, prefix, row) {
  for (const key of Object.keys(obj)) {
    const val = obj[key];
    const col = prefix === "" ? key : prefix + "." + key;
    if (val !== null && typeof val === "object" && !Array.isArray(val)) {
      flattenInto(val, col, row);
    } else {
      row.set(col, val);
    }
  }
}

function cellText(val) {
  if (val === null || val === undefined) return "";
  if (Array.isArray(val)) return JSON.stringify(val);
  if (typeof val === "string") return val;
  return String(val);
}

function csvField(s) {
  if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function solveText(text) {
  const rowsIn = JSON.parse(text);
  const rows = [];
  const colSet = new Set();
  for (const obj of rowsIn) {
    const row = new Map();
    flattenInto(obj, "", row);
    for (const c of row.keys()) colSet.add(c);
    rows.push(row);
  }
  const cols = [...colSet].sort();
  const lines = [cols.map(csvField).join(",")];
  for (const row of rows) {
    lines.push(cols.map((c) => csvField(cellText(row.get(c)))).join(","));
  }
  return lines.join("\n") + "\n";
}

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
for (const name of readdirSync(inDir).sort()) {
  if (!name.endsWith(".in")) continue;
  const text = readFileSync(join(inDir, name), "utf8");
  writeFileSync(join(outDir, name.slice(0, -3) + ".out"), solveText(text));
}
