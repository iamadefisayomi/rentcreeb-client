import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import { dirname } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const eslintConfig = [...nextCoreWebVitals, ...nextTypescript, {
  rules: {
    "@typescript-eslint/no-explicit-any": "off",
    // React Compiler advice, not defects: existing components set state from effects and read late-declared helpers
    // inside effects. Reported as warnings so new code is nudged; tracked in docs/engineering/AUDIT-2026-12.md.
    "react-hooks/set-state-in-effect": "warn",
    "react-hooks/immutability": "warn",
    "@typescript-eslint/no-unused-vars": [
      "warn", // Change to "off" to disable entirely
      { "argsIgnorePattern": "^_", "varsIgnorePattern": "^_" }
    ],
  },
}, {
  ignores: ["node_modules/**", ".next/**", "out/**", "build/**", "next-env.d.ts"]
}];

export default eslintConfig;
