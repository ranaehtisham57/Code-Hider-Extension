
import * as vscode from 'vscode';

export class DecorationEngine {

    private hiddenTextDecoration: vscode.TextEditorDecorationType;
    private firstLineDecoration: vscode.TextEditorDecorationType;

    constructor(extensionUri: vscode.Uri) {

        this.hiddenTextDecoration =
            vscode.window.createTextEditorDecorationType({
                color: 'transparent',
                isWholeLine: true
            });

        const lineNumberIcon = vscode.Uri.joinPath(
            extensionUri,
            'media',
            'line-one.svg'
        );

        this.firstLineDecoration =
            vscode.window.createTextEditorDecorationType({
                gutterIconPath: lineNumberIcon,
                gutterIconSize: 'contain'
            });
    }

    public hideCode(editor: vscode.TextEditor): void {

        const document = editor.document;

        const lastLine = document.lineAt(
            document.lineCount - 1
        );

        const fullRange = new vscode.Range(
            0,
            0,
            document.lineCount - 1,
            lastLine.text.length
        );

        editor.setDecorations(
            this.hiddenTextDecoration,
            [fullRange]
        );

        const firstLineRange = new vscode.Range(
            new vscode.Position(0, 0),
            new vscode.Position(0, 0)
        );

        editor.setDecorations(
            this.firstLineDecoration,
            [firstLineRange]
        );
    }

    public showCode(editor: vscode.TextEditor): void {

        editor.setDecorations(this.hiddenTextDecoration, []);
        editor.setDecorations(this.firstLineDecoration, []);
    }

    public dispose(): void {

        this.hiddenTextDecoration.dispose();
        this.firstLineDecoration.dispose();
    }
}
