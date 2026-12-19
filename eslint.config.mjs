import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["node_modules/", "muestras/", ".venv/", "tools/voces/", "www/", "android/"] },
  js.configs.recommended,
  {
    files: ["js/**/*.js"],
    languageOptions: { ecmaVersion: 2024, sourceType: "module", globals: { ...globals.browser } },
  },
  {
    files: ["sw.js"],
    languageOptions: { ecmaVersion: 2024, sourceType: "script", globals: { ...globals.serviceworker } },
  },
  {
    files: ["**/*.mjs"],
    languageOptions: { sourceType: "module", globals: { ...globals.node } },
  },
  {
    // la prueba de humo manda funciones a correr dentro de la página
    files: ["tests/humo.test.mjs"],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
];
