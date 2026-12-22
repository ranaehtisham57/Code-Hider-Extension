
import * as vscode from 'vscode';
import { DecorationEngine } from './decorationEngine';

export class VisibilityManager {

    private decorationEngine: DecorationEngine;

    private editorStates: Map<string, boolean>;

    private originalEditorOptions:
        Map<string, vscode.TextEditorOptions>;

    private originalWorkspaceSettings:
        Map<string, unknown>;

    private documentChangeListener: vscode.Disposable;
    private visibleEditorsListener: vscode.Disposable;
    private activeEditorListener: vscode.Disposable;

    private context: vscode.ExtensionContext;

    private readonly storageKey = 'code-hider.hiddenFiles';

    constructor(context: vscode.ExtensionContext) {

        this.context = context;

        this.decorationEngine =
            new DecorationEngine(context.extensionUri);

        // Load previously hidden files from workspace storage.
        const savedFiles =
            context.workspaceState.get<string[]>(
                this.storageKey,
                []
            );

        this.editorStates = new Map(
            savedFiles.map(uri => [uri, true])
        );

        this.originalEditorOptions =
            new Map<string, vscode.TextEditorOptions>();

        this.originalWorkspaceSettings =
            new Map<string, unknown>();

        // Listen for document changes.
        this.documentChangeListener =
            vscode.workspace.onDidChangeTextDocument(event => {

                const documentKey = event.document.uri.toString();

                if (this.isDocumentHidden(documentKey)) {

                    for (const editor of vscode.window.visibleTextEditors) {

                        if (editor.document.uri.toString() === documentKey) {
                            this.applyHiddenAppearance(editor);
                        }
                    }
                }
            });

        // Reapply hiding when editors become visible.
        this.visibleEditorsListener =
            vscode.window.onDidChangeVisibleTextEditors(editors => {

                for (const editor of editors) {

                    const documentKey =
                        editor.document.uri.toString();

                    if (this.isDocumentHidden(documentKey)) {

                        this.applyHiddenAppearance(editor);

                        void this.applyHiddenSettings();
                    }
                }
            });

        // Reapply hiding when the active editor changes.
        this.activeEditorListener =
            vscode.window.onDidChangeActiveTextEditor(editor => {

                if (!editor) {
                    return;
                }

                const documentKey =
                    editor.document.uri.toString();

                if (this.isDocumentHidden(documentKey)) {

                    this.applyHiddenAppearance(editor);

                    void this.applyHiddenSettings();
                }
            });

        // Handle editors already open during activation.
        for (const editor of vscode.window.visibleTextEditors) {

            const documentKey = editor.document.uri.toString();

            if (this.isDocumentHidden(documentKey)) {

                this.applyHiddenAppearance(editor);

                void this.applyHiddenSettings();
            }
        }
    }

    // Check whether a document is hidden.
    private isDocumentHidden(documentKey: string): boolean {

        return this.editorStates.get(documentKey) === true;
    }

    // Save hidden file URIs in workspace storage.
    private async saveHiddenFiles(): Promise<void> {

        const hiddenFiles = Array.from(
            this.editorStates.entries()
        )
            .filter(([, hidden]) => hidden)
            .map(([uri]) => uri);

        await this.context.workspaceState.update(
            this.storageKey,
            hiddenFiles
        );
    }

    // Apply hidden appearance to an editor.
    private applyHiddenAppearance(editor: vscode.TextEditor): void {

        const documentKey = editor.document.uri.toString();

        // Save original editor settings only once.
        if (!this.originalEditorOptions.has(documentKey)) {

            this.originalEditorOptions.set(
                documentKey,
                { ...editor.options }
            );
        }

        // Hide native line numbers.
        editor.options = {
            ...editor.options,
            lineNumbers: vscode.TextEditorLineNumbersStyle.Off
        };

        // Move cursor to the beginning of the document.
        const firstPosition = new vscode.Position(0, 0);

        editor.selection = new vscode.Selection(
            firstPosition,
            firstPosition
        );

        // Reveal the first line.
        editor.revealRange(
            new vscode.Range(firstPosition, firstPosition),
            vscode.TextEditorRevealType.AtTop
        );

        // Hide source code using decorations.
        this.decorationEngine.hideCode(editor);
    }

    // Temporarily hide minimap and indentation guides.
    private async applyHiddenSettings(): Promise<void> {

        const config =
            vscode.workspace.getConfiguration('editor');

        const settings = [
            'minimap.enabled',
            'guides.indentation',
            'guides.highlightActiveIndentation',
            'glyphMargin'
        ];

        // Save original workspace settings once.
        if (this.originalWorkspaceSettings.size === 0) {

            for (const setting of settings) {

                const inspected = config.inspect(setting);

                this.originalWorkspaceSettings.set(
                    setting,
                    inspected?.workspaceValue
                );
            }
        }

        for (const setting of settings) {

            await config.update(
                setting,
                setting === 'glyphMargin',
                vscode.ConfigurationTarget.Workspace
            );
        }
    }

    // Restore original workspace settings.
    private async restoreHiddenSettings(): Promise<void> {

        const config =
            vscode.workspace.getConfiguration('editor');

        for (const [setting, originalValue]
            of this.originalWorkspaceSettings) {

            await config.update(
                setting,
                originalValue,
                vscode.ConfigurationTarget.Workspace
            );
        }

        this.originalWorkspaceSettings.clear();
    }

    // Toggle code visibility.
    public async toggle(editor: vscode.TextEditor): Promise<boolean> {

        const documentKey = editor.document.uri.toString();

        const currentlyHidden =
            this.isDocumentHidden(documentKey);

        // Restore source code.
        if (currentlyHidden) {

            this.decorationEngine.showCode(editor);

            const originalOptions =
                this.originalEditorOptions.get(documentKey);

            if (originalOptions) {
                editor.options = originalOptions;
            }

            this.originalEditorOptions.delete(documentKey);

            this.editorStates.set(documentKey, false);

            await this.saveHiddenFiles();

            // Restore settings if no documents remain hidden.
            const anyHidden = Array.from(
                this.editorStates.values()
            ).some(value => value);

            if (!anyHidden) {
                await this.restoreHiddenSettings();
            }

            return false;
        }

        // Mark document as hidden.
        this.editorStates.set(documentKey, true);

        // Persist hidden state.
        await this.saveHiddenFiles();

        // Apply visual hiding.
        this.applyHiddenAppearance(editor);

        await this.applyHiddenSettings();

        return true;
    }

    // Public visibility check.
    public isHidden(editor: vscode.TextEditor): boolean {

        return this.isDocumentHidden(
            editor.document.uri.toString()
        );
    }

    // Dispose resources.
    public dispose(): void {

        this.documentChangeListener.dispose();
        this.visibleEditorsListener.dispose();
        this.activeEditorListener.dispose();

        for (const editor of vscode.window.visibleTextEditors) {

            const documentKey = editor.document.uri.toString();

            const originalOptions =
                this.originalEditorOptions.get(documentKey);

            if (originalOptions) {
                editor.options = originalOptions;
            }

            this.decorationEngine.showCode(editor);
        }

        // Restore workspace settings.
        if (this.originalWorkspaceSettings.size > 0) {
            void this.restoreHiddenSettings();
        }

        this.decorationEngine.dispose();

        this.originalEditorOptions.clear();
    }
}
