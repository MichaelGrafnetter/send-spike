// Lint rules for the TypeScript sources. npm run lint checks them, and so does npm run build.
import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import jsdoc from "eslint-plugin-jsdoc";
import tsdoc from "eslint-plugin-tsdoc";
import tseslint from "typescript-eslint";

export default defineConfig({
  files: ["src/**/*.ts"],
  extends: [js.configs.recommended, tseslint.configs.recommendedTypeChecked, tseslint.configs.stylisticTypeChecked],
  plugins: { jsdoc, tsdoc },
  languageOptions: {
    // Read types through tsconfig.json so that rules can tell, for example, when a promise is left unhandled.
    parserOptions: { projectService: true },
  },
  rules: {
    // Named functions and methods state what they return. Inline callbacks may leave it to inference.
    "@typescript-eslint/explicit-function-return-type": ["error", { allowExpressions: true }],
    // Object shapes are written as type aliases throughout, not as interfaces.
    "@typescript-eslint/consistent-type-definitions": ["error", "type"],
    // Doc comments follow TSDoc: its tags only, a hyphen after the name of a parameter, and no types in braces.
    "tsdoc/syntax": "error",
    // Every declaration has a doc comment: functions wherever they stand, the methods of the objects that
    // the make… functions return, types, enums, and the constants and variables at the top of a module.
    "jsdoc/require-jsdoc": ["error", {
      require: { FunctionDeclaration: true },
      contexts: [
        "TSTypeAliasDeclaration", "TSEnumDeclaration", "TSDeclareFunction", "Property[method=true]", "Property[kind='get']",
        "Program > VariableDeclaration", "ExportNamedDeclaration[declaration.type='VariableDeclaration']",
      ],
    }],
    // A doc comment that names parameters names all of them, in their order.
    // The parts of a destructured parameter are documented on its type, since TSDoc has no names with dots.
    "jsdoc/check-param-names": ["error", { checkDestructured: false }],
  },
});
