import js from "@eslint/js";
import globals from "globals";
import { defineConfig } from "eslint/config";

export default defineConfig([
  {
    files: ["**/*.{js,mjs,cjs}"],
    plugins: { js },
    extends: ["js/recommended"],
    rules: {
      "no-unused-vars": ["warn", { "argsIgnorePattern": "^_", "varsIgnorePattern": "^_" }]
    },
    languageOptions: {
      globals: {
        ...globals.browser, // keep browser globals (like window, document)
        $: "readonly",       // add jQuery globals
        jQuery: "readonly"
      }
    }
  },
  {
    files: ["**/*.js"],
    languageOptions: { sourceType: "script" }
  }
]);