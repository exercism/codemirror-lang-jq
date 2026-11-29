# jq language support for CodeMirror

![NPM Version](https://img.shields.io/npm/v/@exercism/codemirror-lang-jq)

This package gives the CodeMirror 6 editor a Lezer grammar for jq 1.8, with highlighting, indentation, folding and autocompletion.
Exercism uses it in the in-browser editor for the jq track.

⚠️ Keep the versions of these dependencies as they are, so that the package works on the Exercism website:

```json
"@codemirror/language": "^6.10.1",
"@lezer/highlight": "^1.2.0",
"@lezer/lr": "^1.4.0"
```

## Install

- NPM: `npm install @exercism/codemirror-lang-jq`
- Yarn: `yarn add @exercism/codemirror-lang-jq`
- Bun: `bun add @exercism/codemirror-lang-jq`

## Usage

```js
import { EditorView, basicSetup } from "codemirror";
import { jq } from "@exercism/codemirror-lang-jq";

new EditorView({
  extensions: [basicSetup, jq()],
  parent: document.body,
});
```

## What it does

- It highlights keywords, strings and their escapes, string formats such as `@base64`, numbers, comments, function definitions and calls, variables, field names and operators.
- It indents the body of a `def`, an `if`, a `reduce` or a `foreach`, and the contents of brackets. It folds the same blocks.
- Its autocompletion offers:
  - jq's keywords, and snippets for a function, `if` with and without `elif`, `reduce`, `foreach`, `try` and `catch`, an `as $x |` binding, a label, and an import.
  - jq 1.8's built-in functions. Each arity is a separate option, so `range` appears three times, as `range(upto)`, `range(from; upto)` and `range(from; upto; by)`.
  - the string formats after `@`, and `$ENV` and `$__loc__` after `$`.
  - the functions defined in the file that are in scope at the cursor, with their parameters, and the parameters of the function around the cursor.
  - the variables in scope at the cursor. These are the ones bound by `as`, `reduce`, `foreach` and `label`, and the function's `$` parameters.

The completion offers nothing inside comments, strings and field names, apart from inside a string's `\(...)`.

## How the grammar is built

The grammar in `src/syntax.grammar` follows the yacc grammar in jq's own [`src/parser.y`](https://github.com/jqlang/jq/blob/master/src/parser.y), so it reads code the way jq does.
For example, `,` binds more tightly than `|`, and a `def`, an `as` binding or a `label` reaches to the end of the query it starts.
The tree keeps definitions (`FunctionName`, `ParameterName`, `VariableDefinition`) separate from references (`Identifier`, `VariableName`), and the completion uses them to find the names in scope.

## Prerequisites

- [Bun](https://bun.sh/)

## Setup

Run `bun install` to install all dependencies.

## Developing

To help with development, run `bun run dev`.
This starts a [Vite](https://vite.dev/) dev server (usually at http://localhost:5173/) that renders `index.html` with some sample jq code.

The grammar is in `src/syntax.grammar`, and the completion is in `src/complete.ts` and `src/builtins.ts`.

## Testing

Run `bun run test`. It builds the package and then runs the tests in `test/`.

- `test/cases/*.txt` hold the grammar tests, in [Lezer's test format](https://lezer.codemirror.net/docs/guide/#running-the-grammar).
- `test/completion.test.ts` checks what the completion offers at a given position.
- `test/editor.test.ts` checks highlighting, indentation and folding.

## Resources

- [CodeMirror](https://codemirror.net/docs/)
- [Lezer](https://lezer.codemirror.net/docs/guide/)
- [The jq manual](https://jqlang.org/manual/)

## Publishing

Run `bun publish` to publish the package to NPM.
