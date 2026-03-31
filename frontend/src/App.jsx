import { useState, useCallback } from 'react';
import { useSocket } from './hooks/useSocket';
import CodeEditor from './components/CodeEditor';
import Toolbar from './components/Toolbar';
import DebugPanels from './components/DebugPanels';
import Console from './components/Console';

const DEFAULT_CODE = `#include <iostream>
using namespace std;

int factorial(int n) {
    if (n <= 1) return 1;
    return n * factorial(n - 1);
}

int main() {
    int x = 5;
    int result = factorial(x);

    cout << "Factorial of " << x << " = " << result << endl;

    int* ptr = &x;
    *ptr = 10;

    cout << "x is now: " << x << endl;

    return 0;
}`;

function App() {
  const {
    isConnected,
    sessionId,
    mockMode,
    debugState,
    consoleLogs,
    addLog,
    emit,
  } = useSocket();

  const [code, setCode] = useState(DEFAULT_CODE);
  const [filename] = useState('program');
  const [isCompiled, setIsCompiled] = useState(false);
  const [isDebugging, setIsDebugging] = useState(false);

  const handleCompile = useCallback(() => {
    addLog('Compiling...', 'info');
    emit('compile', { code, filename });
    setIsCompiled(true);
    setIsDebugging(false);
  }, [code, filename, emit, addLog]);

  const handleStartDebug = useCallback(() => {
    emit('start_debug', { filename });
    setIsDebugging(true);
    addLog('Starting debugger...', 'info');
  }, [filename, emit, addLog]);

  const handleRun = useCallback(() => {
    if (!isCompiled) {
      handleCompile();
      return;
    }
    if (!isDebugging) {
      handleStartDebug();
      return;
    }
    emit('run');
  }, [isCompiled, isDebugging, handleCompile, handleStartDebug, emit]);

  const handleStepOver = useCallback(() => emit('step_over'), [emit]);
  const handleStepInto = useCallback(() => emit('step_into'), [emit]);
  const handleStepOut = useCallback(() => emit('step_out'), [emit]);
  const handleContinue = useCallback(() => emit('continue'), [emit]);

  const handleStop = useCallback(() => {
    setIsDebugging(false);
    addLog('Debug session stopped', 'info');
  }, [addLog]);

  const handleSetBreakpoint = useCallback((location) => {
    emit('set_breakpoint', { location: String(location) });
  }, [emit]);

  const handleDeleteBreakpoint = useCallback((bpNumber) => {
    emit('delete_breakpoint', { breakpoint_number: bpNumber });
  }, [emit]);

  const handleGdbCommand = useCallback((command) => {
    emit('gdb_command', { command });
    addLog(`(gdb) ${command}`, 'info');
  }, [emit, addLog]);

  return (
    <div className="app-container">
      {/* Header */}
      <header className="header">
        <div className="header-left">
          <div className="logo">
            <div className="logo-icon">G</div>
            <span>GDB-UI</span>
          </div>
          {mockMode && (
            <span className="mode-badge simulation">Simulation</span>
          )}
          {!mockMode && isConnected && (
            <span className="mode-badge live">Live GDB</span>
          )}
        </div>
        <div className="header-right">
          {sessionId && (
            <span className="session-badge">
              Session: {sessionId.slice(0, 8)}
            </span>
          )}
          <div className="connection-status">
            <span className={`status-dot ${isConnected ? 'connected' : 'disconnected'}`} />
            <span>{isConnected ? 'Connected' : 'Disconnected'}</span>
          </div>
        </div>
      </header>

      {/* Toolbar */}
      <Toolbar
        isConnected={isConnected}
        isCompiled={isCompiled}
        isDebugging={isDebugging}
        onCompile={handleCompile}
        onRun={handleRun}
        onStepOver={handleStepOver}
        onStepInto={handleStepInto}
        onStepOut={handleStepOut}
        onContinue={handleContinue}
        onStop={handleStop}
      />

      {/* Main Content */}
      <div className="main-content">
        {/* Code Editor */}
        <div className="editor-panel">
          <div className="panel-header">
            <div className="panel-header-title">
              <span>📄</span>
              <span>{filename}.cpp</span>
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {code.split('\n').length} lines
            </span>
          </div>
          <div className="editor-wrapper">
            <CodeEditor
              code={code}
              onChange={setCode}
              currentLine={debugState?.current_line}
              breakpoints={debugState?.breakpoints || []}
            />
          </div>
        </div>

        {/* Right Sidebar — Debug Panels */}
        <DebugPanels
          debugState={debugState}
          onSetBreakpoint={handleSetBreakpoint}
          onDeleteBreakpoint={handleDeleteBreakpoint}
        />
      </div>

      {/* Bottom Console */}
      <Console
        logs={consoleLogs}
        onCommand={handleGdbCommand}
      />
    </div>
  );
}

export default App;
