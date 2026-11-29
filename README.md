# jq language support for CodeMirror

![NPM Version](https://img.shields.io/npm/v/@exercism/codemirror-lang-jq)

This package gives the CodeMirror 6 editor a Lezer grammar for jq 1.8, with highlighting, indentation, folding and autocompletion.
Exercism uses it in the in-browser editor for the jq track.

The Exercism website needs these dependency ranges, so keep them as they are in `package.json`:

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
  - jq 1.8's built-in functions. A function with several argument counts gets one option per count. For example, `range` appears three times: `range(upto)`, `range(from; upto)` and `range(from; upto; by)`.
  - the string formats after `@`, and `$ENV` and `$__loc__` after `$`.
  - functions defined in the file and in scope at the cursor, with their parameters, and the parameters of the function that the cursor is inside.
  - variables in scope at the cursor: those bound by `as`, `reduce`, `foreach` and `label`, and the `$` parameters of the enclosing function.

Completion is active in code and inside a string's `\(...)`. It is off in comments, strings and field names.

## How the grammar is built

The grammar in `src/syntax.grammar` follows the yacc grammar in jq's own [`src/parser.y`](https://github.com/jqlang/jq/blob/master/src/parser.y), so it parses code the way jq does.
For example, `,` is grouped before `|`, so `a, b | c` means `(a, b) | c`. A `def`, an `as` binding or a `label` covers everything after it, up to the end of the query.
The syntax tree uses different node types for definitions (`FunctionName`, `ParameterName`, `VariableDefinition`) and references (`Identifier`, `VariableName`). The completion uses the definition nodes to find the names in scope.

## Prerequisites

- [Bun](https://bun.sh/)

## Setup

Run `bun install` to install all dependencies.

## Developing

Run `bun run dev` to start a [Vite](https://vite.dev/) dev server (usually at http://localhost:5173/). It shows `index.html` with some sample jq code.

The grammar is in `src/syntax.grammar`, and the completion is in `src/complete.ts` and `src/builtins.ts`.

## Building

Run `bun run prepare` to build the package into `dist`.
`bun install` also runs this script.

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

To publish a new version, set `version` in `package.json` and commit it.
Then push a git tag named `v` followed by that version, such as `v1.0.1` for version 1.0.1.
The publish workflow builds and tests the package, then publishes it to npm.
