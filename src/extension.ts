
import * as vscode from 'vscode';
import { VisibilityManager } from './visibilityManager';

export function activate(context: vscode.ExtensionContext) {

    // Create one manager to control code visibility.
    const visibilityManager = new VisibilityManager(context);

    // Register the toggle command.
    const toggleCommand = vscode.commands.registerCommand(
    'code-hider.toggle',
    async () => {

        const editor = vscode.window.activeTextEditor;

        if (!editor) {
            vscode.window.showWarningMessage(
                'Code Hider: No active editor found.'
            );
            return;
        }

        const isNowHidden =
            await visibilityManager.toggle(editor);

        void vscode.commands.executeCommand(
            'setContext',
            'code-hider.isHidden',
            isNowHidden
        );

        vscode.window.showInformationMessage(
            isNowHidden
                ? 'Code hidden successfully.'
                : 'Code restored successfully.'
        );
    }
);

    // Update the context whenever the active editor changes.
    const editorChangeListener =
        vscode.window.onDidChangeActiveTextEditor(editor => {

            const isHidden = editor
                ? visibilityManager.isHidden(editor)
                : false;

            void vscode.commands.executeCommand(
                'setContext',
                'code-hider.isHidden',
                isHidden
            );
        });

    // Register resources for automatic cleanup.
    context.subscriptions.push(
        toggleCommand,
        editorChangeListener,
        visibilityManager
    );
}

export function deactivate() {}
