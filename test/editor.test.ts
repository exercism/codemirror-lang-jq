// The grammar tests check the tree. These check what the tree is for: that the
// highlighter tags the right nodes, that new lines are indented, and that
// blocks fold.

import { expect, test } from "bun:test";
import { highlightTree, tagHighlighter, tags as t } from "@lezer/highlight";
import { EditorState } from "@codemirror/state";
import { ensureSyntaxTree, foldable, getIndentation } from "@codemirror/language";
import { jq, jqLanguage } from "../dist/index.js";

const probe = tagHighlighter([
  { tag: t.definitionKeyword, class: "definitionKeyword" },
  { tag: t.controlKeyword, class: "control" },
  { tag: t.moduleKeyword, class: "module" },
  { tag: t.logicOperator, class: "logic" },
  { tag: t.bool, class: "bool" },
  { tag: t.null, class: "null" },
  { tag: t.number, class: "number" },
  { tag: t.string, class: "string" },
  { tag: t.escape, class: "escape" },
  { tag: t.special(t.string), class: "format" },
  { tag: t.lineComment, class: "comment" },
  { tag: t.definition(t.function(t.variableName)), class: "defFunction" },
  { tag: t.definition(t.variableName), class: "defVariable" },
  { tag: t.function(t.variableName), class: "call" },
  { tag: t.variableName, class: "variable" },
  { tag: t.propertyName, class: "property" },
  { tag: t.self, class: "self" },
  { tag: t.arithmeticOperator, class: "arithmetic" },
  { tag: t.compareOperator, class: "compare" },
  { tag: t.updateOperator, class: "update" },
  { tag: t.operator, class: "operator" },
]);

function classes(code: string) {
  const tree = jqLanguage.parser.parse(code);
  const found: { [text: string]: string } = {};
  highlightTree(tree, probe, (from, to, cls) => {
    found[code.slice(from, to)] = cls;
  });
  return found;
}

test("the highlighter tags each kind of token", () => {
  const code = [
    'import "lib" as lib;',
    "# note",
    "def pad($n; f): . as $x | if 3 > 1 and true then null else f end;",
    'reduce .[] as $i (0; . + $i * 2) | .count |= . // 1 | {key: @base64 "a\\n"}',
  ].join("\n");
  const found = classes(code);
  expect(found["import"]).toBe("module");
  expect(found["# note"]).toBe("comment");
  expect(found["def"]).toBe("definitionKeyword");
  expect(found["pad"]).toBe("defFunction");
  expect(found["$n"]).toBe("defVariable");
  expect(found["$x"]).toBe("defVariable");
  expect(found["f"]).toBe("call");
  expect(found["."]).toBe("self");
  expect(found["if"]).toBe("control");
  expect(found["reduce"]).toBe("control");
  expect(found["as"]).toBe("control");
  expect(found[">"]).toBe("compare");
  expect(found["and"]).toBe("logic");
  expect(found["true"]).toBe("bool");
  expect(found["null"]).toBe("null");
  expect(found["$i"]).toBe("variable");
  expect(found["*"]).toBe("arithmetic");
  expect(found["2"]).toBe("number");
  expect(found[".count"]).toBe("property");
  expect(found["|="]).toBe("update");
  expect(found["//"]).toBe("operator");
  expect(found["key"]).toBe("property");
  expect(found["@base64"]).toBe("format");
  expect(found["\\n"]).toBe("escape");
  expect(classes("{end: 1}")["end"]).toBe("property");
});

function indentAt(code: string) {
  const pos = code.indexOf("‸");
  const doc = code.slice(0, pos) + code.slice(pos + 1);
  const state = EditorState.create({ doc, extensions: [jq()] });
  ensureSyntaxTree(state, doc.length, 5000);
  return getIndentation(state.update({}).state, pos);
}

test("the lines of a block are indented and its closing line is not", () => {
  expect(indentAt("def f:\n‸.a;")).toBe(2);
  expect(indentAt("def f:\n  .a\n‸;")).toBe(0);
  expect(indentAt("if . then\n‸1\nelse 2 end")).toBe(2);
  expect(indentAt("if . then\n  1\n‸else 2 end")).toBe(0);
  expect(indentAt("if . then 1\n‸end")).toBe(0);
  expect(indentAt("[\n‸1\n]")).toBe(2);
  expect(indentAt("{\n‸a: 1\n}")).toBe(2);
  expect(indentAt("{\n  a: 1\n‸}")).toBe(0);
  expect(indentAt("reduce .[] as $x (\n‸0;\n. + $x\n)")).toBe(2);
  expect(indentAt("def outer:\n  def inner:\n‸1;\n  inner;")).toBe(4);
});

test("functions, conditionals and brackets fold", () => {
  const code = "def f:\n  if . then\n    1\n  else\n    2\n  end;\n[\n  1\n]\n";
  const state = EditorState.create({ doc: code, extensions: [jq()] });
  ensureSyntaxTree(state, code.length, 5000);
  const s = state.update({}).state;
  for (const line of [1, 2, 7]) expect(foldable(s, s.doc.line(line).from, s.doc.line(line).to)).not.toBeNull();
});
