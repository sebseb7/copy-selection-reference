import * as vscode from 'vscode';
import * as path from 'node:path';

enum CopyMode {
  Off = 'off',
  Ref = 'ref',
  Truc = 'truc',
  Full = 'full'
}

interface ExtensionState {
  mode: CopyMode;
}

function toOneBasedLine(lineZeroBased: number): number {
  return lineZeroBased + 1;
}

function buildNormalReference(editor: vscode.TextEditor): string | undefined {
  const { document, selection } = editor;

  if (selection.isEmpty) {
    return undefined;
  }

  const startLine = toOneBasedLine(selection.start.line);
  const endLine = toOneBasedLine(selection.end.line);

  // Use workspace-relative path when possible, otherwise basename.
  const workspaceFolder = vscode.workspace.getWorkspaceFolder(document.uri);
  let filePart: string;

  if (workspaceFolder) {
    filePart = path.relative(workspaceFolder.uri.fsPath, document.uri.fsPath);
  } else {
    filePart = path.basename(document.uri.fsPath);
  }

  return `${filePart}:${startLine}:${endLine}`;
}

function getSelectedLineRange(selection: vscode.Selection): { startLine: number; endLine: number } {
  let startLine = selection.start.line;
  let endLine = selection.end.line;

  // If selection ends at column 0 on a later line, treat the previous line as the last selected line.
  if (!selection.isEmpty && selection.end.character === 0 && endLine > startLine) {
    endLine -= 1;
  }

  return {
    startLine: startLine + 1,
    endLine: endLine + 1
  };
}

function buildInclusiveReference(editor: vscode.TextEditor): string | undefined {
  const { document, selection } = editor;

  if (selection.isEmpty) {
    return undefined;
  }

  const { startLine, endLine } = getSelectedLineRange(selection);

  // Use workspace-relative path when possible, otherwise basename.
  const workspaceFolder = vscode.workspace.getWorkspaceFolder(document.uri);
  let filePart: string;

  if (workspaceFolder) {
    filePart = path.relative(workspaceFolder.uri.fsPath, document.uri.fsPath);
  } else {
    filePart = path.basename(document.uri.fsPath);
  }

  return `${filePart}:${startLine}:${endLine}`;
}

function buildTrucReference(editor: vscode.TextEditor): string | undefined {
  const { document, selection } = editor;

  if (selection.isEmpty) {
    return undefined;
  }

  const { startLine, endLine } = getSelectedLineRange(selection);

  // Use workspace-relative path when possible, otherwise basename.
  const workspaceFolder = vscode.workspace.getWorkspaceFolder(document.uri);
  let filePart: string;

  if (workspaceFolder) {
    filePart = path.relative(workspaceFolder.uri.fsPath, document.uri.fsPath);
  } else {
    filePart = path.basename(document.uri.fsPath);
  }

  // Build markdown code block with line numbers: ```start:end:filename\ncontent\n```
  const resultLines: string[] = [];
  resultLines.push(`\`\`\`${startLine}:${endLine}:${filePart}`);

  // Add first 2 lines (or less if selection is smaller)
  const totalLines = endLine - startLine + 1;
  const firstLinesCount = Math.min(2, totalLines);
  for (let i = 0; i < firstLinesCount; i++) {
    const line = document.lineAt(startLine - 1 + i);
    resultLines.push(line.text);
  }

  // Add separator if there are more lines beyond the first 2
  if (totalLines > 2) {
    resultLines.push('....');

    // Add last 2 lines
    const lastLinesCount = Math.min(2, totalLines - firstLinesCount);
    for (let i = 0; i < lastLinesCount; i++) {
      const line = document.lineAt(endLine - lastLinesCount + i);
      resultLines.push(line.text);
    }
  }

  // Closing code fence
  resultLines.push('```');

  return resultLines.join('\n');
}

function buildFullReference(editor: vscode.TextEditor): string | undefined {
  const { document, selection } = editor;

  if (selection.isEmpty) {
    return undefined;
  }

  const { startLine, endLine } = getSelectedLineRange(selection);

  const resultLines: string[] = [];
  resultLines.push(`\`\`\`${document.uri.fsPath}`);

  for (let lineNumber = startLine; lineNumber <= endLine; lineNumber++) {
    const line = document.lineAt(lineNumber - 1);
    resultLines.push(line.text);
  }

  resultLines.push('```');

  return resultLines.join('\n');
}

function buildReference(editor: vscode.TextEditor, mode: CopyMode): string | undefined {
  switch (mode) {
    case CopyMode.Ref:
      return buildNormalReference(editor);
    case CopyMode.Truc:
      return buildTrucReference(editor);
    case CopyMode.Full:
      return buildFullReference(editor);
    case CopyMode.Off:
      return undefined;
  }
}

function getModeDisplayName(mode: CopyMode): string {
  switch (mode) {
    case CopyMode.Off:
      return 'Off';
    case CopyMode.Ref:
      return 'Ref';
    case CopyMode.Truc:
      return 'Truc';
    case CopyMode.Full:
      return 'Full';
  }
}

function getStatusBarIcon(mode: CopyMode): string {
  switch (mode) {
    case CopyMode.Off:
      return '⏸️';
    case CopyMode.Ref:
      return '📄';
    case CopyMode.Truc:
      return '📝';
    case CopyMode.Full:
      return '📋';
  }
}

export function activate(context: vscode.ExtensionContext) {
  const state: ExtensionState = {
    mode: CopyMode.Off
  };

  const statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBarItem.command = 'copySelectionReference.toggleMode';
  statusBarItem.tooltip = 'Click to toggle copy mode';
  updateStatusBar(statusBarItem, state.mode);
  statusBarItem.show();

  const copyCommand = vscode.commands.registerTextEditorCommand(
    'copySelectionReference.copyReference',
    async (editor) => {
      const ref = buildReference(editor, state.mode);

      // In Off mode, just copy the selection normally
      if (state.mode === CopyMode.Off) {
        const { selection } = editor;
        if (!selection.isEmpty) {
          const selectedText = editor.document.getText(selection);
          await vscode.env.clipboard.writeText(selectedText);
          vscode.window.setStatusBarMessage('Copied selection', 2000);
          return;
        } else {
          vscode.window.showInformationMessage('No selection to copy.');
          return;
        }
      }

      if (!ref) {
        vscode.window.showInformationMessage('No selection to copy.');
        return;
      }

      await vscode.env.clipboard.writeText(ref);
      const modeName = getModeDisplayName(state.mode);
      vscode.window.setStatusBarMessage(
        `Copied reference (${modeName.toLowerCase()}): ${ref.substring(0, 50)}${ref.length > 50 ? '...' : ''}`,
        2000
      );
    }
  );

  const toggleModeCommand = vscode.commands.registerCommand(
    'copySelectionReference.toggleMode',
    () => {
      // Cycle through modes: Off -> Ref -> Truc -> Full -> Off
      switch (state.mode) {
        case CopyMode.Off:
          state.mode = CopyMode.Ref;
          break;
        case CopyMode.Ref:
          state.mode = CopyMode.Truc;
          break;
        case CopyMode.Truc:
          state.mode = CopyMode.Full;
          break;
        case CopyMode.Full:
          state.mode = CopyMode.Off;
          break;
      }
      updateStatusBar(statusBarItem, state.mode);
      vscode.window.setStatusBarMessage(`Copy mode: ${getModeDisplayName(state.mode)}`, 1500);
    }
  );

  context.subscriptions.push(copyCommand, toggleModeCommand, statusBarItem);
}

function updateStatusBar(statusBarItem: vscode.StatusBarItem, mode: CopyMode) {
  const icon = getStatusBarIcon(mode);
  const displayName = getModeDisplayName(mode);
  statusBarItem.text = `${icon} ${displayName}`;
}

export function deactivate() {}