# Code Hider

**Code Hider** is a Visual Studio Code extension that allows you to visually hide and restore source code in the active editor without modifying the actual file contents.

## Features

- Hide source code in the active editor.
- Restore the original code with a single toggle.
- Preserve the original document content.
- Persist hidden state when files are closed and reopened.
- Hide native line numbers while code is hidden.
- Temporarily hide the minimap and indentation guides.
- Simple editor toolbar command.
- Keyboard shortcut support.

## Usage

1. Open any source code file in VS Code.
2. Press `Ctrl + Alt + H` to hide the code.
3. Press `Ctrl + Alt + H` again to restore it.

You can also use the **Toggle Code Visibility** command from the editor toolbar or the Command Palette.

### Keyboard Shortcuts

| Platform | Shortcut |
|---|---|
| Windows / Linux | `Ctrl + Alt + H` |
| macOS | `Cmd + Alt + H` |

## How It Works

Code Hider uses VS Code's editor decoration API to make source code visually transparent.

It does not delete, encrypt, or modify the original source code. The extension manages visibility separately from the actual document content.

Hidden file states are persisted using VS Code workspace storage.

## Requirements

- Visual Studio Code
- VS Code version 1.150.0 or later

## Installation

1. Open Visual Studio Code.
2. Open the Extensions panel.
3. Open the Extensions panel's `...` menu.
4. Select **Install from VSIX...**.
5. Select the `code-hider` VSIX package.

## License

This project is developed as an educational software project.