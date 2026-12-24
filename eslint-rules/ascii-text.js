/**
 * design-system.md § Text: every word the platform itself shows is plain ASCII, so it reads the same
 * in both typefaces (the pixel face has few other glyphs), in a screen reader and in a terminal. What
 * players and developers write (names, chat, game documents) is theirs and is not touched.
 *
 * Checks string literals, templates and JSX text, entities such as `&hellip;` included. Comments are
 * free, and test files are left out where the rule is switched on.
 */

const NON_ASCII = /[^\n\r\t\x20-\x7e]/;

/** @type {import("eslint").Rule.RuleModule} */
export default {
  meta: {
    type: "problem",
    docs: { description: "Allow only ASCII characters in text that the application shows." },
    schema: [],
    messages: {
      nonAscii:
        "'{{char}}' is not ASCII. Write it in plain characters ('...', '-', a comma) or use an icon from ui/.",
    },
  },
  create(context) {
    const check = (node, text) => {
      const char = typeof text === "string" ? NON_ASCII.exec(text)?.[0] : undefined;
      if (char !== undefined) context.report({ node, messageId: "nonAscii", data: { char } });
    };
    return {
      Literal(node) {
        check(node, node.value);
      },
      TemplateElement(node) {
        check(node, node.value.cooked);
      },
      JSXText(node) {
        check(node, node.value);
      },
    };
  },
};
