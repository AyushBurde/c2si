import { useState } from 'react';

const TABS = [
  { id: 'variables', label: '📊 Variables' },
  { id: 'breakpoints', label: '🔴 Breakpoints' },
  { id: 'callstack', label: '📚 Call Stack' },
  { id: 'registers', label: '🔧 Registers' },
  { id: 'threads', label: '🧵 Threads' },
];

function DebugPanels({ debugState, onSetBreakpoint, onDeleteBreakpoint }) {
  const [activeTab, setActiveTab] = useState('variables');
  const [bpInput, setBpInput] = useState('');

  const handleAddBreakpoint = (e) => {
    e.preventDefault();
    if (bpInput.trim()) {
      onSetBreakpoint(bpInput.trim());
      setBpInput('');
    }
  };

  const renderContent = () => {
    if (!debugState) {
      return (
        <div className="empty-state">
          <p style={{ fontSize: 32, opacity: 0.3 }}>🐛</p>
          <p>Start a debug session to see debug information</p>
          <p style={{ fontSize: 11 }}>Compile your code and click Debug</p>
        </div>
      );
    }

    switch (activeTab) {
      case 'variables':
        return <VariablesPanel locals={debugState.locals} />;
      case 'breakpoints':
        return (
          <BreakpointsPanel
            breakpoints={debugState.breakpoints}
            bpInput={bpInput}
            setBpInput={setBpInput}
            onAdd={handleAddBreakpoint}
            onDelete={onDeleteBreakpoint}
          />
        );
      case 'callstack':
        return <CallStackPanel stackTrace={debugState.stack_trace} />;
      case 'registers':
        return <RegistersPanel registers={debugState.registers} />;
      case 'threads':
        return <ThreadsPanel threads={debugState.threads} />;
      default:
        return null;
    }
  };

  return (
    <div className="sidebar">
      <div className="sidebar-tabs">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            className={`sidebar-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="sidebar-content">
        {renderContent()}
      </div>
    </div>
  );
}

/* ─── Sub-panels ────────────────────────────────────────────────────────────── */

function VariablesPanel({ locals }) {
  if (!locals || Object.keys(locals).length === 0) {
    return (
      <div className="empty-state">
        <p>No local variables in scope</p>
      </div>
    );
  }

  return (
    <table className="debug-table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Type</th>
          <th>Value</th>
        </tr>
      </thead>
      <tbody>
        {Object.entries(locals).map(([name, info]) => (
          <tr key={name} className="highlight-update">
            <td className="var-name">{name}</td>
            <td className="var-type">{info.type || '—'}</td>
            <td className="var-value">{info.value || '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function BreakpointsPanel({ breakpoints, bpInput, setBpInput, onAdd, onDelete }) {
  return (
    <div>
      <form className="bp-add-form" onSubmit={onAdd}>
        <input
          className="bp-add-input"
          type="text"
          placeholder="Line number or function name..."
          value={bpInput}
          onChange={(e) => setBpInput(e.target.value)}
        />
        <button className="bp-add-btn" type="submit">Add</button>
      </form>

      {(!breakpoints || breakpoints.length === 0) ? (
        <div className="empty-state">
          <p>No breakpoints set</p>
          <p style={{ fontSize: 11 }}>Add a breakpoint using the input above</p>
        </div>
      ) : (
        breakpoints.map((bp) => (
          <div key={bp.number} className="bp-item">
            <span className="bp-dot" />
            <span className="bp-location">Line {bp.location}</span>
            <span className="bp-hits">hits: {bp.hits}</span>
            <button
              className="bp-delete"
              onClick={() => onDelete(bp.number)}
              title="Delete breakpoint"
            >
              ×
            </button>
          </div>
        ))
      )}
    </div>
  );
}

function CallStackPanel({ stackTrace }) {
  if (!stackTrace || stackTrace.length === 0) {
    return (
      <div className="empty-state">
        <p>No call stack available</p>
      </div>
    );
  }

  return (
    <div>
      {stackTrace.map((frame, i) => (
        <div key={i} className={`stack-frame ${i === 0 ? 'current' : ''}`}>
          <span className="stack-level">#{frame.level}</span>
          <span className="stack-func">{frame.func}</span>
          <span className="stack-loc">
            {frame.file}:{frame.line}
          </span>
        </div>
      ))}
    </div>
  );
}

function RegistersPanel({ registers }) {
  if (!registers || Object.keys(registers).length === 0) {
    return (
      <div className="empty-state">
        <p>No register data available</p>
      </div>
    );
  }

  return (
    <div className="register-grid">
      {Object.entries(registers).map(([name, value]) => (
        <div key={name} className="register-item">
          <span className="register-name">{name}</span>
          <span className="register-value">{value}</span>
        </div>
      ))}
    </div>
  );
}

function ThreadsPanel({ threads }) {
  if (!threads || threads.length === 0) {
    return (
      <div className="empty-state">
        <p>No thread information available</p>
      </div>
    );
  }

  return (
    <table className="debug-table">
      <thead>
        <tr>
          <th>ID</th>
          <th>Name</th>
          <th>State</th>
        </tr>
      </thead>
      <tbody>
        {threads.map((t) => (
          <tr key={t.id}>
            <td className="var-name">{t.id}</td>
            <td>{t.name}</td>
            <td className="var-type">{t.state}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default DebugPanels;
