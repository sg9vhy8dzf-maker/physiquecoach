import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const TYPECHECK_TIMEOUT_MS = 120_000;

const projectRoot = process.cwd();
const tsconfigPath = path.join(projectRoot, "tsconfig.json");
const tscBinPath = path.join(projectRoot, "node_modules", "typescript", "bin", "tsc");
const baseConfig = JSON.parse(readFileSync(tsconfigPath, "utf8"));

const toProjectPath = (...segments) => path.join(projectRoot, ...segments);

function collectFiles(directoryPath, filter) {
  const matches = [];
  const entries = readdirSync(directoryPath, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(directoryPath, entry.name);

    if (entry.isDirectory()) {
      matches.push(...collectFiles(fullPath, filter));
      continue;
    }

    if (filter(fullPath, entry.name)) {
      matches.push(fullPath);
    }
  }

  return matches;
}

function createTempConfig(files) {
  const tempDirPath = mkdtempSync(path.join(os.tmpdir(), "ai-cut-coach-typecheck-"));
  const tempConfigPath = path.join(tempDirPath, "tsconfig.typecheck.json");

  const tempConfig = {
    compilerOptions: {
      ...baseConfig.compilerOptions,
      baseUrl: projectRoot,
      incremental: false,
      plugins: [],
      typeRoots: [toProjectPath("node_modules", "@types")],
      paths: {
        ...(baseConfig.compilerOptions.paths ?? {}),
        "next": ["./src/types/typecheck-shims/next"],
        "next/cache": ["./src/types/typecheck-shims/next-cache"],
        "next/headers": ["./src/types/typecheck-shims/next-headers"],
        "next/image": ["./src/types/typecheck-shims/next-image"],
        "next/link": ["./src/types/typecheck-shims/next-link"],
        "next/navigation": ["./src/types/typecheck-shims/next-navigation"],
        "next/og": ["./src/types/typecheck-shims/next-og"],
        "next/server": ["./src/types/typecheck-shims/next-server"],
        "recharts": ["./src/types/typecheck-shims/recharts"],
        "@supabase/ssr": ["./src/types/typecheck-shims/supabase-ssr"]
      }
    },
    files
  };

  writeFileSync(tempConfigPath, JSON.stringify(tempConfig, null, 2));
  return { tempDirPath, tempConfigPath };
}

function cleanupTempDir(tempDirPath) {
  if (existsSync(tempDirPath)) {
    rmSync(tempDirPath, { recursive: true, force: true });
  }
}

function runTsc(args, options = {}) {
  return spawnSync(process.execPath, [tscBinPath, ...args], {
    cwd: projectRoot,
    stdio: "pipe",
    encoding: "utf8",
    timeout: TYPECHECK_TIMEOUT_MS,
    env: {
      ...process.env,
      CI: "1"
    },
    ...options
  });
}

function getTscVersion() {
  const result = spawnSync(process.execPath, [tscBinPath, "--version"], {
    cwd: projectRoot,
    encoding: "utf8"
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout || "Could not determine TypeScript version.");
  }

  return result.stdout.trim();
}

function runPhase(name, files) {
  const uniqueFiles = Array.from(new Set(files)).sort();
  console.log(`[typecheck] ${name}: ${uniqueFiles.length} root files`);

  const { tempDirPath, tempConfigPath } = createTempConfig(uniqueFiles);

  try {
    const result = runTsc(["--noEmit", "--pretty", "false", "-p", tempConfigPath]);

    if (result.error?.code === "ETIMEDOUT") {
      if (result.stdout) {
        process.stdout.write(result.stdout);
      }
      if (result.stderr) {
        process.stderr.write(result.stderr);
      }
      console.error(`[typecheck] ${name}: timed out after ${TYPECHECK_TIMEOUT_MS}ms`);
      process.exit(1);
    }

    if (result.error) {
      if (result.stdout) {
        process.stdout.write(result.stdout);
      }
      if (result.stderr) {
        process.stderr.write(result.stderr);
      }
      console.error(`[typecheck] ${name}: ${result.error.message}`);
      process.exit(1);
    }

    if (result.status !== 0) {
      if (result.stdout) {
        process.stdout.write(result.stdout);
      }
      if (result.stderr) {
        process.stderr.write(result.stderr);
      }
      console.error(`[typecheck] ${name}: failed with exit code ${result.status}`);
      process.exit(result.status ?? 1);
    }

    console.log(`[typecheck] ${name}: ok`);
  } finally {
    cleanupTempDir(tempDirPath);
  }
}

const sharedRoots = [toProjectPath("src/types/globals.d.ts")];
const appShellRoots = [
  ...sharedRoots,
  toProjectPath("src/app/layout.tsx"),
  toProjectPath("src/app/icon.tsx"),
  toProjectPath("src/app/manifest.ts")
];

const libFiles = collectFiles(toProjectPath("src/lib"), (fullPath) => /\.(ts|tsx)$/.test(fullPath));
const componentFiles = collectFiles(toProjectPath("src/components"), (fullPath) => /\.(ts|tsx)$/.test(fullPath));
const actionFiles = collectFiles(toProjectPath("src/app"), (_fullPath, fileName) => fileName === "actions.ts");
const featureDirectories = readdirSync(toProjectPath("src/features"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

console.log(`[typecheck] project root: ${projectRoot}`);
console.log(`[typecheck] using ${getTscVersion()}`);
console.log(`[typecheck] timeout per phase: ${TYPECHECK_TIMEOUT_MS}ms`);

runPhase("app-shell", appShellRoots);
runPhase("lib", [...sharedRoots, ...libFiles]);
runPhase("components", [...sharedRoots, ...componentFiles]);

for (const directoryName of featureDirectories) {
  const featureFiles = collectFiles(
    toProjectPath("src/features", directoryName),
    (fullPath) => /\.(ts|tsx)$/.test(fullPath)
  );

  if (!featureFiles.length) {
    continue;
  }

  runPhase(`feature:${directoryName}`, [...sharedRoots, ...featureFiles]);
}

runPhase("app-actions", [...sharedRoots, ...actionFiles]);

console.log("[typecheck] complete");
