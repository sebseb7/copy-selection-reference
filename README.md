# Copy Selection Reference

A VS Code extension that helps you copy code references and snippets in different formats for easy sharing and documentation.

## Features

- **Ref mode**: Copy file path with line numbers (e.g., `src/extension.ts:10:15`)
- **Truc mode**: Copy a markdown code block with a preview of the selected code
- **Full mode**: Copy a markdown code block with the full selected code and absolute file path
- **Off mode**: Copy the selected text normally without formatting
- **Status bar indicator**: Always see the current mode with an icon
- **Easy mode switching**: Click the status bar item or use the command palette

```bash
code --install-extension copy-selection-reference-0.1.0.vsix
````

#### Off Mode (⏸️)

Copies the selected text as-is, with no formatting.

#### Ref Mode (📄)

Copies a file reference with line numbers.

**Example output:**

```text
src/utils/helpers.ts:15:20
```

#### Truc Mode (📝)

Copies a markdown code block showing the first 2 and last 2 lines of your selection with a separator.

**Example output:**

````text
```15:20:src/utils/helpers.ts
function calculateTotal(items) {
  let sum = 0;
....
  return sum * 1.1;
}
```
````

#### Full Mode (📋)

Copies a markdown code block containing the full selected text, with the absolute file path after the opening backticks.

**Example output:**

````text
```/Users/alex/project/src/utils/helpers.ts
function calculateTotal(items) {
  let sum = 0;
  for (const item of items) {
    sum += item.price;
  }
  return sum * 1.1;
}
```
````

## Commands

| Command                                | Description                                     | Default Shortcut           |
| -------------------------------------- | ----------------------------------------------- | -------------------------- |
| `copySelectionReference.copyReference` | Copy the current selection based on active mode | `Ctrl+C` / `Cmd+C`         |
| `copySelectionReference.toggleMode`    | Cycle between Off → Ref → Truc → Full → Off     | `Ctrl+Alt+C` / `Cmd+Alt+C` |

```bash
# Install dependencies
npm install

# Compile
npm run compile

# Package
npm run package
```

## License

0bsd
