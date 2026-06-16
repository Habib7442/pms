const fs = require("fs");
const path = require("path");

const inputPath = path.join(__dirname, "../lib/avro-latest.js");
const outputPath = path.join(__dirname, "../lib/avro.ts");

if (!fs.existsSync(inputPath)) {
  console.error("Input file not found:", inputPath);
  process.exit(1);
}

let code = fs.readFileSync(inputPath, "utf-8");

// We want to isolate OmicronLab.Avro.Phonetic.
// Let's find where the jQuery wrapper starts.
const jqueryIndex = code.indexOf("; (function($)");
if (jqueryIndex === -1) {
  const backupIndex = code.indexOf(";(function");
  if (backupIndex === -1) {
    console.error("Could not find jQuery wrapper start in file.");
    process.exit(1);
  }
  code = code.substring(0, backupIndex);
} else {
  code = code.substring(0, jqueryIndex);
}

// Convert "var OmicronLab" to "const OmicronLab"
code = code.replace("var OmicronLab", "const OmicronLab");

// Add TypeScript export and types
const tsContent = `// Clean offline Avro Phonetic parser module
// Ported from OmicronLab community sources

${code}

export function transliterate(input: string): string {
  if (!input) return "";
  return (OmicronLab as any).Avro.Phonetic.parse(input);
}
`;

fs.writeFileSync(outputPath, tsContent, "utf-8");
console.log("Successfully generated clean lib/avro.ts!");
