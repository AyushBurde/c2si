function Toolbar({
  isConnected,
  isCompiled,
  isDebugging,
  onCompile,
  onRun,
  onStepOver,
  onStepInto,
  onStepOut,
  onContinue,
  onStop,
}) {
  return (
    <div className="toolbar">
      {/* Compile & Run Group */}
      <div className="toolbar-group">
        <button
          id="btn-compile"
          className="toolbar-btn compile"
          onClick={onCompile}
          disabled={!isConnected}
          title="Compile code (Ctrl+B)"
        >
          ⚙ Compile
        </button>

        <button
          id="btn-run"
          className="toolbar-btn run"
          onClick={onRun}
          disabled={!isConnected}
          title="Run / Start Debugger (F5)"
        >
          ▶ {!isCompiled ? 'Build & Debug' : isDebugging ? 'Restart' : 'Debug'}
        </button>
      </div>

      <div className="toolbar-separator" />

      {/* Step Controls Group */}
      <div className="toolbar-group">
        <button
          id="btn-continue"
          className="toolbar-btn"
          onClick={onContinue}
          disabled={!isDebugging}
          title="Continue (F8)"
        >
          ⏩ Continue
        </button>

        <button
          id="btn-step-over"
          className="toolbar-btn"
          onClick={onStepOver}
          disabled={!isDebugging}
          title="Step Over (F10)"
        >
          ⤵ Step Over
        </button>

        <button
          id="btn-step-into"
          className="toolbar-btn"
          onClick={onStepInto}
          disabled={!isDebugging}
          title="Step Into (F11)"
        >
          ↓ Step Into
        </button>

        <button
          id="btn-step-out"
          className="toolbar-btn"
          onClick={onStepOut}
          disabled={!isDebugging}
          title="Step Out (Shift+F11)"
        >
          ↑ Step Out
        </button>
      </div>

      <div className="toolbar-separator" />

      <div className="toolbar-group">
        <button
          id="btn-stop"
          className="toolbar-btn stop"
          onClick={onStop}
          disabled={!isDebugging}
          title="Stop Debugging (Shift+F5)"
        >
          ■ Stop
        </button>
      </div>

      {/* Status text */}
      <div className="toolbar-status">
        {!isConnected
          ? '● Disconnected'
          : !isCompiled
          ? '● Ready to compile'
          : !isDebugging
          ? '● Compiled — ready to debug'
          : '● Debugging'}
      </div>
    </div>
  );
}

export default Toolbar;
