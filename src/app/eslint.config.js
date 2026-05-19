/**
 * PostFlow ESLint Configuration (flat config)
 *
 * Key rule: @typescript-eslint/no-explicit-any is set to "error"
 * to prevent regressions after the systematic as-any elimination pass.
 *
 * The ~10 intentional Radix upstream casts in components/ui/select.tsx
 * are excluded via a file-level override.
 */
import tseslint from "typescript-eslint";

export default tseslint.config(
  // ── Global ignores ──────────────────────────────────────────────────
  {
    ignores: [
      "dotnet-backend/**",
      "backend/**",
      "node_modules/**",
      "dist/**",
      "docs/**",
    ],
  },

  // ── Base TypeScript rules for all .ts/.tsx files ────────────────────
  {
    files: ["**/*.ts", "**/*.tsx"],
    plugins: {
      "@typescript-eslint": tseslint.plugin,
    },
    languageOptions: {
      parser: tseslint.parser,
    },
    rules: {
      // Core guard — no new `as any` or `: any` annotations allowed
      "@typescript-eslint/no-explicit-any": "error",
    },
  },

  // ── Exemption: Radix UI select.tsx upstream internals ───────────────
  // These ~10 casts are intentional workarounds for Radix's internal
  // prop-spreading patterns and should not be changed.
  {
    files: ["components/ui/select.tsx"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
    },
  }
);
