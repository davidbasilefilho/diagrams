import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { basename, join, resolve } from "node:path";

const MERMAID_DIR = resolve("./mermaid");
const OUT_DIR = resolve("./out");

const MMDC_PATH = resolve("node_modules/@mermaid-js/mermaid-cli/src/cli.js");
const CHROMIUM_PATHS = ["/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/google-chrome"];

export interface RenderOptions {
  outputDir?: string;
}

function runMmdc(args: string[]): void {
  const browserPath =
    process.env.PUPPETEER_EXECUTABLE_PATH ?? CHROMIUM_PATHS.find((path) => existsSync(path));
  const result = spawnSync(process.execPath, [MMDC_PATH, ...args], {
    encoding: "utf-8",
    env: browserPath ? { ...process.env, PUPPETEER_EXECUTABLE_PATH: browserPath } : process.env,
    stdio: ["ignore", "pipe", "pipe"],
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    throw new Error(`mmdc exited with code ${result.status}: ${result.stderr || result.stdout}`);
  }
}

export function renderFile(filePath: string, options: RenderOptions = {}): string {
  const outDir = options.outputDir ?? OUT_DIR;
  mkdirSync(outDir, { recursive: true });

  const outputPath = join(outDir, `${basename(filePath, ".mmd")}.svg`);

  runMmdc(["-i", filePath, "-o", outputPath]);

  return outputPath;
}

export function renderAll(options: RenderOptions = {}): string[] {
  const files = readdirSync(MERMAID_DIR).filter((f) => f.endsWith(".mmd"));
  const results: string[] = [];

  for (const f of files) {
    results.push(renderFile(join(MERMAID_DIR, f), options));
  }

  return results;
}

export function getDiagramFiles(): string[] {
  return readdirSync(MERMAID_DIR)
    .filter((f) => f.endsWith(".mmd"))
    .map((f) => join(MERMAID_DIR, f));
}
