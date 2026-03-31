import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = 'http://localhost:10000';

export function useSocket() {
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [mockMode, setMockMode] = useState(false);
  const [debugState, setDebugState] = useState(null);
  const [consoleLogs, setConsoleLogs] = useState([]);

  const addLog = useCallback((text, type = 'default') => {
    const timestamp = new Date().toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setConsoleLogs(prev => [...prev, { timestamp, text, type }]);
  }, []);

  useEffect(() => {
    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      addLog('Connected to GDB-UI server', 'success');
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
      addLog('Disconnected from server', 'error');
    });

    socket.on('connected', (data) => {
      setSessionId(data.session_id);
      setMockMode(data.mock_mode);
      addLog(`Session: ${data.session_id.slice(0, 8)}...`, 'info');
      if (data.mock_mode) {
        addLog('Running in simulation mode (GDB not found — use Docker for real GDB)', 'info');
      }
    });

    socket.on('compile_result', (data) => {
      if (data.success) {
        addLog(`✓ ${data.message}`, 'success');
      } else {
        addLog(`✗ Compilation failed:\n${data.error}`, 'error');
      }
    });

    socket.on('debug_started', (data) => {
      if (data.success) {
        addLog('Debug session started', 'success');
      } else {
        addLog(`Failed to start debug: ${data.error}`, 'error');
      }
    });

    socket.on('debug_state', (state) => {
      setDebugState(state);
    });

    socket.on('step_result', (data) => {
      if (data.success) {
        addLog(data.result, 'default');
      } else {
        addLog(`Error: ${data.error}`, 'error');
      }
    });

    socket.on('breakpoint_set', (data) => {
      if (data.success) {
        addLog(`✓ ${data.result}`, 'success');
      } else {
        addLog(`✗ Failed to set breakpoint: ${data.error}`, 'error');
      }
    });

    socket.on('breakpoint_deleted', (data) => {
      if (data.success) {
        addLog(`✓ ${data.result}`, 'info');
      }
    });

    socket.on('command_result', (data) => {
      if (data.success) {
        addLog(data.result, 'default');
      } else {
        addLog(`Error: ${data.error}`, 'error');
      }
    });

    socket.on('error', (data) => {
      addLog(`Error: ${data.message}`, 'error');
    });

    return () => {
      socket.disconnect();
    };
  }, [addLog]);

  const emit = useCallback((event, data) => {
    if (socketRef.current) {
      socketRef.current.emit(event, data);
    }
  }, []);

  return {
    isConnected,
    sessionId,
    mockMode,
    debugState,
    consoleLogs,
    addLog,
    emit,
  };
}
