import Editor from '@monaco-editor/react';

function CodeEditor({ code, onChange, currentLine, breakpoints }) {
  const handleEditorDidMount = (editor, monaco) => {
    // Set editor theme to match our dark UI
    monaco.editor.defineTheme('gdb-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '6a737d', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'ff7b72' },
        { token: 'string', foreground: 'a5d6ff' },
        { token: 'number', foreground: '79c0ff' },
        { token: 'type', foreground: 'ffa657' },
        { token: 'function', foreground: 'd2a8ff' },
      ],
      colors: {
        'editor.background': '#0d1117',
        'editor.foreground': '#e6edf3',
        'editor.lineHighlightBackground': '#161b2244',
        'editorLineNumber.foreground': '#484f58',
        'editorLineNumber.activeForeground': '#e6edf3',
        'editor.selectionBackground': '#264f78',
        'editorCursor.foreground': '#58a6ff',
        'editorGutter.background': '#0d1117',
      },
    });
    monaco.editor.setTheme('gdb-dark');

    // Add current line decoration if debugging
    if (currentLine) {
      highlightLine(editor, monaco, currentLine);
    }

    // Add breakpoint decorations
    if (breakpoints && breakpoints.length > 0) {
      addBreakpointDecorations(editor, monaco, breakpoints);
    }

    // Click on gutter to toggle breakpoint (visual only in this prototype)
    editor.onMouseDown((e) => {
      if (e.target.type === monaco.editor.MouseTargetType.GUTTER_LINE_NUMBERS ||
          e.target.type === monaco.editor.MouseTargetType.GUTTER_GLYPH_MARGIN) {
        const lineNumber = e.target.position.lineNumber;
        // Visual feedback - add/remove red dot
        const model = editor.getModel();
        const existingDecorations = model.getLineDecorations(lineNumber);
        const hasBp = existingDecorations?.some(d =>
          d.options.glyphMarginClassName === 'breakpoint-glyph'
        );

        if (hasBp) {
          const bpDecs = existingDecorations.filter(d =>
            d.options.glyphMarginClassName === 'breakpoint-glyph'
          );
          editor.removeDecorations(bpDecs.map(d => d.id));
        } else {
          editor.createDecorationsCollection([{
            range: new monaco.Range(lineNumber, 1, lineNumber, 1),
            options: {
              isWholeLine: true,
              glyphMarginClassName: 'breakpoint-glyph',
              glyphMarginHoverMessage: { value: `Breakpoint at line ${lineNumber}` },
            },
          }]);
        }
      }
    });
  };

  const highlightLine = (editor, monaco, line) => {
    editor.createDecorationsCollection([{
      range: new monaco.Range(line, 1, line, 1),
      options: {
        isWholeLine: true,
        className: 'current-line-highlight',
        glyphMarginClassName: 'current-line-arrow',
      },
    }]);
  };

  const addBreakpointDecorations = (editor, monaco, bps) => {
    const decorations = bps.map(bp => {
      let line = 1;
      try {
        line = parseInt(bp.location, 10) || 1;
      } catch (e) {
        line = 1;
      }
      return {
        range: new monaco.Range(line, 1, line, 1),
        options: {
          isWholeLine: true,
          glyphMarginClassName: 'breakpoint-glyph',
        },
      };
    });
    editor.createDecorationsCollection(decorations);
  };

  return (
    <>
      <style>{`
        .breakpoint-glyph {
          background: #f85149;
          border-radius: 50%;
          width: 10px !important;
          height: 10px !important;
          margin-left: 5px;
          margin-top: 5px;
          cursor: pointer;
        }
        .current-line-highlight {
          background: rgba(88, 166, 255, 0.12) !important;
          border-left: 3px solid #58a6ff;
        }
        .current-line-arrow::before {
          content: '▶';
          color: #58a6ff;
          font-size: 12px;
        }
      `}</style>
      <Editor
        height="100%"
        defaultLanguage="cpp"
        value={code}
        onChange={(value) => onChange(value || '')}
        onMount={handleEditorDidMount}
        options={{
          fontSize: 14,
          fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
          lineNumbers: 'on',
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          glyphMargin: true,
          folding: true,
          lineDecorationsWidth: 10,
          renderLineHighlight: 'all',
          automaticLayout: true,
          padding: { top: 8 },
          smoothScrolling: true,
          cursorBlinking: 'smooth',
          cursorSmoothCaretAnimation: 'on',
        }}
      />
    </>
  );
}

export default CodeEditor;
