import { RuleTester } from "eslint";
import tseslint from "typescript-eslint";
import { describe } from "vitest";
import rule from "./ascii-text.js";

const ruleTester = new RuleTester({
  languageOptions: {
    parser: tseslint.parser,
    sourceType: "module",
    ecmaVersion: "latest",
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

const errors = [{ messageId: "nonAscii" }];

describe("ascii-text", () => {
  ruleTester.run("ascii-text", rule, {
    valid: [
      `const x = <p>Loading... {name}</p>;`,
      `const range = \`\${from}-\${to}\`;`,
      `// a comment may say anything — like this…\nconst x = 1;`,
      `const re = /[^a-z]/;`,
    ],
    invalid: [
      { code: `const x = <p>Loading…</p>;`, errors },
      { code: `const x = <p>Loading&hellip;</p>;`, errors },
      { code: `const x = <a aria-label="Chat — drag to move" />;`, errors },
      { code: `const x = "couldn’t";`, errors },
      { code: `const x = "\\u2026";`, errors },
      { code: `const range = \`\${from}–\${to}\`;`, errors },
    ],
  });
});
