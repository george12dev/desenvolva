// Lint do back-end e das regras compartilhadas (pnpm lint). Sem regras de tipo: roda em segundos.
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import globals from "globals";

export default tseslint.config(
  { ignores: ["**/node_modules/**", "**/dist/**", "**/.next/**", "**/out/**", "**/.wrangler/**", "apps/api/drizzle/**"] },
  {
    files: ["apps/api/**/*.ts", "packages/shared/**/*.ts", "scripts/**/*.ts"],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: { globals: { ...globals.node, ...globals.worker } },
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_", destructuredArrayIgnorePattern: "^_" }],
      // nos testes, respostas da API são lidas como any de propósito
      "@typescript-eslint/no-explicit-any": "off",
      "no-empty": ["error", { allowEmptyCatch: true }]
    }
  }
);
