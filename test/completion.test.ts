// These tests put the cursor at the `‸` in each snippet of code and ask every
// completion source the language provides what it would offer there.

import { expect, test } from "bun:test";
import { EditorState } from "@codemirror/state";
import { ensureSyntaxTree } from "@codemirror/language";
import { CompletionContext } from "@codemirror/autocomplete";
import type { Completion, CompletionResult, CompletionSource } from "@codemirror/autocomplete";
import { jq } from "../dist/index.js";

async function optionsAt(code: string, explicit = false) {
  const pos = code.indexOf("‸");
  const doc = code.slice(0, pos) + code.slice(pos + 1);
  // A new state parses for a short time and then stops, which on a busy machine
  // leaves the tree unfinished. This finishes the parse, and the empty
  // transaction hands the finished tree to the state.
  const created = EditorState.create({ doc, extensions: [jq()] });
  ensureSyntaxTree(created, doc.length, 5000);
  const state = created.update({}).state;
  const context = new CompletionContext(state, pos, explicit);
  const sources = state.languageDataAt<CompletionSource>("autocomplete", pos);
  const options: Completion[] = [];
  for (const source of sources) {
    const result = (await source(context)) as CompletionResult | null;
    if (result) options.push(...result.options);
  }
  return options;
}

async function labelsAt(code: string, explicit = false) {
  return (await optionsAt(code, explicit)).map((option) => option.label);
}

async function offers(code: string, ...names: string[]) {
  const labels = await labelsAt(code);
  for (const name of names) expect(labels).toContain(name);
}

async function withholds(code: string, ...names: string[]) {
  const labels = await labelsAt(code);
  for (const name of names) expect(labels).not.toContain(name);
}

test("keywords, snippets and built-in functions are offered", async () => {
  await offers("ma‸", "map", "map_values", "max", "max_by");
  await offers(".[] | sel‸", "select");
  await offers("to_‸", "to_entries");
  await offers("re‸", "reduce", "reverse", "recurse");
  await offers("fo‸", "foreach");
  await offers("i‸", "if", "in", "index");
  await offers("d‸", "def", "del");
  await offers("tr‸", "try", "trim");
});

test("each arity of a built-in is its own option", async () => {
  const options = await optionsAt("ran‸");
  const details = options.filter((o) => o.label == "range").map((o) => o.detail);
  expect(details).toEqual(["(upto)", "(from; upto)", "(from; upto; by)"]);
  const zero = (await optionsAt("len‸")).find((o) => o.label == "length");
  expect(zero?.detail).toBeUndefined();
});

test("snippets cover def, if, reduce, foreach, try, as and label", async () => {
  const options = await optionsAt("‸", true);
  const snippets = options.filter((o) => o.type == "keyword" && o.detail).map((o) => `${o.label} ${o.detail}`);
  for (const expected of [
    "def function",
    "def function with parameters",
    "if then else end",
    "if then elif else end",
    "reduce as (init; update)",
    "foreach as (init; update; extract)",
    "try catch",
    "as $x |",
    "label $out |",
  ])
    expect(snippets).toContain(expected);
});

test("formats are offered after @", async () => {
  await offers("@b‸", "@base64", "@base64d", "@base32");
  await offers('@‸', "@csv", "@tsv", "@json", "@sh");
  await withholds("@b‸", "map");
});

test("built-in variables are offered after $", async () => {
  await offers("$‸", "$ENV", "$__loc__");
  await withholds("$‸", "map", "def");
});

test("functions defined in the file are offered with their arity", async () => {
  await offers("def double: . * 2;\ndou‸", "double");
  const options = await optionsAt("def pad($n; f): .;\npa‸");
  const pad = options.find((o) => o.label == "pad");
  expect(pad?.detail).toBe("($n; f) defined here");
  expect(pad?.type).toBe("function");
});

test("two arities of a local function are both offered", async () => {
  const options = await optionsAt("def f: 1;\ndef f(x): x;\nf‸");
  expect(options.filter((o) => o.label == "f").length).toBe(2);
});

test("a function can call itself and the functions defined before it", async () => {
  await offers("def fact: if . <= 1 then 1 else . * (. - 1 | fac‸) end;", "fact");
  await offers("def a: 1;\ndef b: a‸", "a", "b");
});

test("a nested function is in scope only inside its parent", async () => {
  await offers("def outer:\n  def helper: 1;\n  hel‸", "helper");
  await withholds("def outer:\n  def helper: 1;\n  helper;\nhel‸", "helper");
  await offers("def outer:\n  def helper: 1;\n  helper;\nout‸", "outer");
});

test("a function defined later in the file is not offered", async () => {
  await withholds("lat‸ | def later: 1; later", "later");
});

test("parameters are offered inside their function only", async () => {
  await offers("def f(g; $x): $‸", "$x");
  await offers("def f(g; $x): g‸", "g");
  await withholds("def f(g; $x): 1;\n$‸", "$x");
  await withholds("def f(g; $x): 1;\ng‸", "g");
});

test("variables bound by as are offered after the pipe", async () => {
  await offers(". as $total | $t‸", "$total");
  await offers(". as [$a, {b: $c}] | $‸", "$a", "$c");
  await offers(". as $x | .[] | . as $y | $‸", "$x", "$y");
  await withholds("(. as $x | 1) | $‸", "$x");
  await withholds("$‸ | . as $x | 1", "$x");
});

test("reduce and foreach variables are offered in the update and extract", async () => {
  await offers("reduce .[] as $item (0; . + $i‸)", "$item");
  await offers("foreach .[] as $item (0; . + 1; [$i‸])", "$item");
  await withholds("reduce .[] as $item ($i‸; .)", "$item");
  await withholds("reduce .[] as $item (0; .) | $‸", "$item");
});

test("a label is offered after break", async () => {
  await offers("label $out | .[] | break $o‸", "$out");
});

test("names are offered inside string interpolation", async () => {
  await offers('. as $name | "hello \\($n‸)"', "$name");
  await offers('"\\(len‸)"', "length");
});

test("nothing is offered in comments, strings or field names", async () => {
  expect(await labelsAt("# ma‸")).toEqual([]);
  expect(await labelsAt('"ma‸"')).toEqual([]);
  expect(await labelsAt(".ma‸")).toEqual([]);
  expect(await labelsAt(".a.ma‸")).toEqual([]);
});

test("nothing is offered while naming a new function or variable", async () => {
  expect(await labelsAt("def ma‸")).toEqual([]);
  expect(await labelsAt(". as $ma‸ | 1")).toEqual([]);
  expect(await labelsAt("{ma‸: 1}")).toEqual([]);
});

test("object values are completed", async () => {
  await offers("{a: ma‸}", "map");
  await offers(". as $v | {a: $‸}", "$v");
});
