import { useRef, useEffect, useState } from 'react';

function Console({ logs, onCommand }) {
  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState([]);
  const [historyIdx, setHistoryIdx] = useState(-1);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input.trim()) {
      onCommand(input.trim());
      setHistory(prev => [input.trim(), ...prev]);
      setInput('');
      setHistoryIdx(-1);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (historyIdx < history.length - 1) {
        const newIdx = historyIdx + 1;
        setHistoryIdx(newIdx);
        setInput(history[newIdx]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx > 0) {
        const newIdx = historyIdx - 1;
        setHistoryIdx(newIdx);
        setInput(history[newIdx]);
      } else {
        setHistoryIdx(-1);
        setInput('');
      }
    }
  };

  return (
    <div className="bottom-panel">
      <div className="panel-header">
        <div className="panel-header-title">
          <span>Console</span>
        </div>
        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          {logs.length} messages
        </span>
      </div>

      <div className="console-output" ref={scrollRef}>
        {logs.map((log, i) => (
          <div key={i} className="console-line">
            <span className="console-timestamp">{log.timestamp}</span>
            <span className={`console-text ${log.type}`}>{log.text}</span>
          </div>
        ))}
        {logs.length === 0 && (
          <div className="console-line">
            <span className="console-text info">
              GDB-UI Console — Type GDB commands below or use the toolbar buttons
            </span>
          </div>
        )}
      </div>

      <form className="console-input-row" onSubmit={handleSubmit}>
        <span className="console-prompt">(gdb)</span>
        <input
          ref={inputRef}
          className="console-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Enter GDB command..."
          spellCheck={false}
          autoComplete="off"
        />
      </form>
    </div>
  );
}

export default Console;
