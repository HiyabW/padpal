/**
 * @fileoverview ESLint config: Create React App rules for all code plus the
 * padpal-lint TSDoc rules, enforced as errors on every path in DOCUMENTED.
 */

const DOCUMENTED = [];

const strictTsdocRules = {
  "jsdoc/require-file-overview": "error",
  "jsdoc/require-jsdoc": [
    "error",
    {
      require: {
        FunctionDeclaration: true,
        MethodDefinition: true,
        ClassDeclaration: true,
        ArrowFunctionExpression: true,
        FunctionExpression: true,
      },
    },
  ],
  "jsdoc/require-description": "error",
  "jsdoc/require-param": "error",
  "jsdoc/require-param-description": "error",
  "jsdoc/require-returns": "error",
  "jsdoc/require-returns-description": "error",
  "jsdoc/no-types": "error",
};

module.exports = {
  extends: ["react-app", "react-app/jest"],
  plugins: ["jsdoc"],
  overrides: [
    {
      files: ["*.ts", "*.tsx"],
      extends: ["plugin:jsdoc/recommended-typescript"],
      rules: {
        "jsdoc/require-jsdoc": "off",
        "jsdoc/tag-lines": "off",
      },
    },
    ...(DOCUMENTED.length ? [{ files: DOCUMENTED, rules: strictTsdocRules }] : []),
  ],
};
