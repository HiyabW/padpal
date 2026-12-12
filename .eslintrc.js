/**
 * @fileoverview ESLint config: Create React App rules for all code plus the
 * padpal-lint TSDoc rules, enforced as errors on every path in DOCUMENTED.
 */

const DOCUMENTED = [
  "src/*.{ts,tsx}",
  "src/analytics/**",
  "src/api/**",
  "src/context/**",
  "src/layouts/**",
  "src/location/**",
  "src/testUtils/**",
  "src/native/**",
  "src/theme/**",
  "src/types/**",
  "src/utils/**",
  "src/components/**",
  "src/pages/onboarding/**",
  "src/pages/viewProfile/**",
  "src/pages/feed/**",
  "src/pages/rooms/**",
  "src/pages/chat/**",
  "src/pages/signIn/**",
  "e2e/**",
  "playwright.config.ts",
];

const strictTsdocRules = {
  "jsdoc/require-file-overview": "error",
  "jsdoc/require-jsdoc": [
    "error",
    {
      require: {
        FunctionDeclaration: true,
        MethodDefinition: true,
        ClassDeclaration: true,
        ArrowFunctionExpression: false,
        FunctionExpression: false,
      },
      contexts: [
        "VariableDeclarator > ArrowFunctionExpression",
        "VariableDeclarator > FunctionExpression",
      ],
    },
  ],
  "jsdoc/require-description": "error",
  "jsdoc/require-param": ["error", { checkDestructured: false }],
  "jsdoc/require-param-description": "error",
  "jsdoc/require-returns": "error",
  "jsdoc/require-returns-description": "error",
  "jsdoc/no-types": "error",
};

module.exports = {
  extends: ["react-app", "react-app/jest"],
  plugins: ["jsdoc"],
  settings: {
    jsdoc: { tagNamePreference: { file: "fileoverview" } },
  },
  overrides: [
    {
      files: ["*.ts", "*.tsx"],
      extends: ["plugin:jsdoc/recommended-typescript"],
      rules: {
        "jsdoc/require-jsdoc": "off",
        "jsdoc/tag-lines": "off",
        "jsdoc/check-param-names": ["warn", { checkDestructured: false }],
        "jsdoc/require-param": ["warn", { checkDestructured: false }],
      },
    },
    ...(DOCUMENTED.length ? [{ files: DOCUMENTED, rules: strictTsdocRules }] : []),
  ],
};
