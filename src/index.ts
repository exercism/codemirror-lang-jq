import { parser } from "./syntax.grammar";
import {
  LRLanguage,
  LanguageSupport,
  TreeIndentContext,
  delimitedIndent,
  foldInside,
  foldNodeProp,
  indentNodeProp,
} from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { SyntaxNode } from "@lezer/common";
import { styleTags, tags as t } from "@lezer/highlight";
import { builtins, jqCompletionSource, snippets } from "./complete";

// Folding keeps the first line and the closing `end`, `;` or `)` in view.
function foldBody(node: SyntaxNode, state: EditorState) {
  const line = state.doc.lineAt(node.from);
  const last = node.lastChild;
  const to = last && /^(end|;|\))$/.test(last.name) ? last.from : node.to;
  return to > line.to ? { from: line.to, to } : null;
}

// The lines of a block are indented one unit, and the line that closes it
// lines up with the line that opened it.
function blockIndent(closing: RegExp) {
  return (context: TreeIndentContext) =>
    closing.test(context.textAfter) ? context.baseIndent : context.baseIndent + context.unit;
}

export const jqLanguage = LRLanguage.define({
  name: "jq",
  parser: parser.configure({
    props: [
      indentNodeProp.add({
        ParenthesizedExpression: delimitedIndent({ closing: ")" }),
        "ArgList ParamList": delimitedIndent({ closing: ")" }),
        "ArrayExpression ArrayPattern": delimitedIndent({ closing: "]" }),
        "ObjectExpression ObjectPattern": delimitedIndent({ closing: "}" }),
        IfExpression: blockIndent(/^\s*(then|elif|else|end)\b/),
        "ReduceExpression ForeachExpression": blockIndent(/^\s*\)/),
        FunctionDefinition: blockIndent(/^\s*;/),
        String: () => null,
      }),
      foldNodeProp.add({
        "ParenthesizedExpression ArrayExpression ObjectExpression ArgList": foldInside,
        "FunctionDefinition IfExpression ReduceExpression ForeachExpression": foldBody,
      }),
      styleTags({
        def: t.definitionKeyword,
        "if then elif else end reduce foreach try catch label break as": t.controlKeyword,
        "import include module": t.moduleKeyword,
        "and or": t.logicOperator,
        // A `!` stops the tokens inside a node from overriding its tag, as the
        // `end` in `{end: 1}` would.
        "BooleanLiteral!": t.bool,
        "Null!": t.null,
        Number: t.number,
        String: t.string,
        Escape: t.escape,
        FormatName: t.special(t.string),
        Comment: t.lineComment,
        "FunctionDefinition/FunctionName": t.definition(t.function(t.variableName)),
        "ParameterName VariableDefinition": t.definition(t.variableName),
        "Call/Identifier": t.function(t.variableName),
        VariableName: t.variableName,
        Field: t.propertyName,
        "PropertyName!": t.propertyName,
        "Identity!": t.self,
        RecursiveDescent: t.self,
        ModuleName: t.namespace,
        "ArithOp!": t.arithmeticOperator,
        CompareOp: t.compareOperator,
        UpdateOp: t.updateOperator,
        "AlternativeOp |": t.operator,
        "Optional!": t.operator,
        InterpolationStart: t.special(t.brace),
        "InterpolationEnd!": t.special(t.brace),
        "( )": t.paren,
        "[ ]": t.squareBracket,
        "{ }": t.brace,
        ", ;": t.separator,
        ":": t.punctuation,
      }),
    ],
  }),
  languageData: {
    commentTokens: { line: "#" },
    closeBrackets: { brackets: ["(", "[", "{", '"'] },
    indentOnInput: /^\s*(then|elif|else|end|;|[\]})])$/,
  },
});

/// jq language support, with completion for keywords, snippets, built-in
/// functions and formats, and the functions and variables defined in the file.
export function jq() {
  return new LanguageSupport(jqLanguage, jqLanguage.data.of({ autocomplete: jqCompletionSource }));
}

export { parser, builtins, snippets, jqCompletionSource };
