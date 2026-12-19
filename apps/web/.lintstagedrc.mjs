import path from "node:path";

const webDir = import.meta.dirname;

// lint-staged runs this from the repository root, but ESLint and its config
// live in apps/web, so point pnpm there. Warnings fail the commit because
// lint-staged hides the output of commands that succeed.
const buildEslintCommand = (filenames) =>
  `pnpm --dir "${webDir}" exec eslint --fix --max-warnings=0 --no-warn-ignored ${filenames
    .map((file) => `"${path.relative(webDir, file)}"`)
    .join(" ")}`;

const lintStagedConfig = {
  "*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}": [buildEslintCommand],
};

export default lintStagedConfig;
