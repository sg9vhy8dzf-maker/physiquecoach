import { existsSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const projectRoot = process.cwd();
const tsconfigPath = path.join(projectRoot, "tsconfig.json");
const tempConfigPath = path.join(os.tmpdir(), "ai-cut-coach.typecheck.json");
const tscBinPath = path.join(projectRoot, "node_modules", "typescript", "bin", "tsc");

const baseConfig = JSON.parse(readFileSync(tsconfigPath, "utf8"));

const toProjectPath = (...segments) => path.join(projectRoot, ...segments);

const fileTargets = [
  toProjectPath("src/types/globals.d.ts"),
  toProjectPath("src/app/layout.tsx"),
  toProjectPath("src/app/icon.tsx"),
  toProjectPath("src/app/manifest.ts")
];

function walk(directoryPath, filter) {
  const entries = readdirSync(directoryPath, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(directoryPath, entry.name);

    if (entry.isDirectory()) {
      walk(fullPath, filter);
      continue;
    }

    if (filter(fullPath, entry.name)) {
      fileTargets.push(fullPath);
    }
  }
}

walk(toProjectPath("src/lib"), (fullPath) => /\.(ts|tsx)$/.test(fullPath));
walk(toProjectPath("src/components"), (fullPath) => /\.(ts|tsx)$/.test(fullPath));
walk(toProjectPath("src/features"), (fullPath) => /\.(ts|tsx)$/.test(fullPath));
walk(toProjectPath("src/app"), (_fullPath, fileName) => fileName === "actions.ts");

const uniqueFiles = Array.from(new Set(fileTargets)).sort();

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
  files: uniqueFiles
};

writeFileSync(tempConfigPath, JSON.stringify(tempConfig, null, 2));

const result = spawnSync(
  process.execPath,
  [tscBinPath, "--noEmit", "-p", tempConfigPath],
  {
    cwd: os.tmpdir(),
    stdio: "inherit"
  }
);

if (existsSync(tempConfigPath)) {
  unlinkSync(tempConfigPath);
}

if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}

process.exit(result.status ?? 1);
