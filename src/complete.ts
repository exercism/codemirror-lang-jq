import {
  Completion,
  CompletionContext,
  CompletionResult,
  snippetCompletion as snip,
} from "@codemirror/autocomplete";
import { syntaxTree } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { SyntaxNode } from "@lezer/common";
import { builtinSignatures, builtinVariables, formats } from "./builtins";

// A call with arguments inserts a snippet with a field for each argument, so
// `range(from; upto)` inserts `range(|; )` with the cursor in the first one.
function functionCompletion(name: string, params: readonly string[], detail?: string): Completion {
  if (params.length == 0) return { label: name, type: "function", detail };
  const fields = params.map((param) => "${" + param + "}").join("; ");
  return snip(`${name}(${fields})`, {
    label: name,
    detail: `(${params.join("; ")})${detail ? " " + detail : ""}`,
    type: "function",
  });
}

/// The built-in functions, one option for each arity.
export const builtins: readonly Completion[] = builtinSignatures.map((signature) => {
  const [, name, params] = /^(\w+)(?:\((.*)\))?$/.exec(signature)!;
  return functionCompletion(name, params ? params.split(/;\s*/) : []);
});

const formatOptions: readonly Completion[] = formats.map((label) => ({ label, type: "constant" }));

const builtinVariableOptions: readonly Completion[] = builtinVariables.map((label) => ({
  label,
  type: "variable",
  detail: "built-in",
}));

const keywords: readonly Completion[] = [
  "def", "if", "then", "elif", "else", "end", "as", "reduce", "foreach", "try",
  "catch", "label", "break", "import", "include", "module", "and", "or",
  "true", "false", "null",
].map((label) => ({ label, type: "keyword" }));

/// Snippets for the constructs people write most often in jq.
export const snippets: readonly Completion[] = [
  snip("def ${name}: ${};", { label: "def", detail: "function", type: "keyword" }),
  snip("def ${name}(${f}): ${};", { label: "def", detail: "function with parameters", type: "keyword" }),
  snip("if ${condition} then ${} else ${} end", { label: "if", detail: "then else end", type: "keyword" }),
  snip("if ${condition} then ${} elif ${condition} then ${} else ${} end", {
    label: "if",
    detail: "then elif else end",
    type: "keyword",
  }),
  snip("reduce ${.[]} as $${x} (${init}; ${update})", { label: "reduce", detail: "as (init; update)", type: "keyword" }),
  snip("foreach ${.[]} as $${x} (${init}; ${update}; ${extract})", {
    label: "foreach",
    detail: "as (init; update; extract)",
    type: "keyword",
  }),
  snip("try ${} catch ${}", { label: "try", detail: "catch", type: "keyword" }),
  snip("as $${x} | ${}", { label: "as", detail: "$x |", type: "keyword" }),
  snip("label $${out} | ${}", { label: "label", detail: "$out |", type: "keyword" }),
  snip('import "${path}" as ${name};', { label: "import", detail: "as", type: "keyword" }),
  snip('include "${path}";', { label: "include", type: "keyword" }),
];

// Completion would get in the way while someone writes a comment, a string or
// a field name, or names a new function, parameter or variable.
const noCompletion = new Set([
  "Comment", "Field", "FunctionName", "ParameterName", "VariableDefinition", "PropertyName",
]);

function completionAllowed(node: SyntaxNode) {
  for (let cur: SyntaxNode | null = node; cur; cur = cur.parent) {
    if (cur.name == "Interpolation" && cur.firstChild && node.from >= cur.firstChild.to) return true;
    if (cur.name == "String" || noCompletion.has(cur.name)) return false;
  }
  return true;
}

interface Scope {
  functions: Map<string, Completion>;
  variables: Map<string, Completion>;
}

function text(state: EditorState, node: SyntaxNode) {
  return state.sliceDoc(node.from, node.to);
}

function childBefore(node: SyntaxNode, name: string, pos: number) {
  for (let child = node.firstChild; child; child = child.nextSibling)
    if (child.name == name && child.to <= pos) return child;
  return null;
}

function addFunction(scope: Scope, state: EditorState, def: SyntaxNode) {
  const name = def.getChild("FunctionName");
  if (!name) return;
  const params: string[] = [];
  const list = def.getChild("ParamList");
  if (list)
    for (let child = list.firstChild; child; child = child.nextSibling)
      if (child.name == "ParameterName" || child.name == "VariableDefinition") params.push(text(state, child));
  const label = text(state, name);
  // jq tells functions apart by name and arity, and an inner definition
  // hides an outer one with the same name and arity.
  const key = `${label}/${params.length}`;
  if (!scope.functions.has(key)) scope.functions.set(key, functionCompletion(label, params, "defined here"));
}

function addVariables(scope: Scope, state: EditorState, node: SyntaxNode, from: number, to: number, detail?: string) {
  const cursor = node.cursor();
  do {
    if (cursor.from >= to) break;
    if (cursor.name == "VariableDefinition" && cursor.from >= from) {
      const label = text(state, cursor.node);
      if (!scope.variables.has(label)) scope.variables.set(label, { label, type: "variable", detail });
    }
  } while (cursor.next());
}

// Walks out from the cursor and collects every name that is in scope there:
// definitions earlier in an enclosing query, the function around the cursor
// and its parameters, and the variables bound by `as`, `reduce`, `foreach`
// and `label`.
function scopeAt(state: EditorState, pos: number): Scope {
  const scope: Scope = { functions: new Map(), variables: new Map() };
  let child: SyntaxNode | null = null;
  for (let cur: SyntaxNode | null = syntaxTree(state).resolveInner(pos, -1); cur; child = cur, cur = cur.parent) {
    for (let sibling = cur.lastChild; sibling; sibling = sibling.prevSibling)
      if (sibling.name == "FunctionDefinition" && sibling.to <= pos && sibling != child) addFunction(scope, state, sibling);

    switch (cur.name) {
      case "FunctionDefinition": {
        const colon = childBefore(cur, ":", pos);
        if (!colon) break;
        addFunction(scope, state, cur);
        const list = cur.getChild("ParamList");
        if (list) {
          addVariables(scope, state, list, list.from, list.to, "parameter");
          for (let param = list.firstChild; param; param = param.nextSibling)
            if (param.name == "ParameterName") {
              const label = text(state, param);
              const key = `${label}/0`;
              if (!scope.functions.has(key)) scope.functions.set(key, { label, type: "function", detail: "parameter" });
            }
        }
        break;
      }
      case "BindingExpression":
      case "LabelExpression": {
        const pipe = childBefore(cur, "|", pos);
        if (pipe) addVariables(scope, state, cur, cur.from, pipe.from, cur.name == "LabelExpression" ? "label" : undefined);
        break;
      }
      case "ReduceExpression":
      case "ForeachExpression": {
        // The variable is bound in the update and extract parts, after the
        // first `;`.
        const as = cur.getChild("as");
        const open = cur.getChild("(");
        const semicolon = childBefore(cur, ";", pos);
        if (as && open && semicolon) addVariables(scope, state, cur, as.to, open.from);
        break;
      }
    }
  }
  return scope;
}

/// Completes keywords, snippets, built-in functions and formats, and the
/// functions and variables defined in the file that are in scope at the
/// cursor.
export function jqCompletionSource(context: CompletionContext): CompletionResult | null {
  const node = syntaxTree(context.state).resolveInner(context.pos, -1);
  if (!completionAllowed(node)) return null;
  const word = context.matchBefore(/[$@]?\w*/);
  if (!word || (word.from == word.to && !context.explicit)) return null;
  // A dot straight before the word makes it a field name, as in `.name`.
  if (context.state.sliceDoc(word.from - 1, word.from) == ".") return null;

  let options: readonly Completion[];
  if (word.text.startsWith("@")) {
    options = formatOptions;
  } else if (word.text.startsWith("$")) {
    options = [...scopeAt(context.state, context.pos).variables.values(), ...builtinVariableOptions];
  } else {
    options = [...scopeAt(context.state, context.pos).functions.values(), ...snippets, ...keywords, ...builtins];
  }
  return { from: word.from, options, validFor: /^[$@]?\w*$/ };
}
