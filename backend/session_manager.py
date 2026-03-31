"""
Session Manager for GDB-UI
Handles per-user GDB session isolation for multiuser support.
Each connected user gets their own GDB controller instance.
"""

import time
import threading
import shutil

GDB_AVAILABLE = shutil.which("gdb") is not None

if GDB_AVAILABLE:
    from pygdbmi.gdbcontroller import GdbController


class GdbSession:
    """Wraps a single GDB controller instance for one user session."""

    def __init__(self, session_id):
        self.session_id = session_id
        self.created_at = time.time()
        self.last_active = time.time()
        self.controller = None
        self.program_name = None
        self.is_running = False
        self.mock_mode = not GDB_AVAILABLE
        self._mock_state = {
            "breakpoints": [],
            "bp_counter": 0,
            "current_line": 1,
            "locals": {},
            "running": False,
            "source_lines": [],
            "call_stack": [],
        }

    def start(self, program_path):
        """Start a GDB session for the given compiled program."""
        self.last_active = time.time()
        self.program_name = program_path

        if self.mock_mode:
            self._mock_state["running"] = True
            self._mock_state["current_line"] = 1
            self._mock_state["call_stack"] = [
                {"func": "main", "file": program_path, "line": 1}
            ]
            self.is_running = True
            return {"success": True, "message": f"Started debugging {program_path} (simulation mode)"}

        try:
            if self.controller:
                self.controller.exit()
            self.controller = GdbController()
            resp = self.controller.write(f"-file-exec-and-symbols {program_path}")
            self.is_running = True
            return {"success": True, "result": self._parse_response(resp)}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def execute_command(self, command):
        """Execute an arbitrary GDB command."""
        self.last_active = time.time()

        if self.mock_mode:
            return self._mock_execute(command)

        if not self.controller:
            return {"success": False, "error": "No active GDB session"}
        try:
            resp = self.controller.write(command)
            return {"success": True, "result": self._parse_response(resp)}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def set_breakpoint(self, location):
        """Set a breakpoint at the given location (line number or function)."""
        self.last_active = time.time()

        if self.mock_mode:
            self._mock_state["bp_counter"] += 1
            bp = {
                "number": self._mock_state["bp_counter"],
                "location": location,
                "enabled": True,
                "hits": 0,
            }
            self._mock_state["breakpoints"].append(bp)
            return {
                "success": True,
                "result": f"Breakpoint {bp['number']} set at {location}",
                "breakpoints": self._mock_state["breakpoints"],
            }

        return self.execute_command(f"break {location}")

    def delete_breakpoint(self, bp_number):
        """Delete a breakpoint by number."""
        self.last_active = time.time()

        if self.mock_mode:
            self._mock_state["breakpoints"] = [
                b for b in self._mock_state["breakpoints"] if b["number"] != bp_number
            ]
            return {
                "success": True,
                "result": f"Breakpoint {bp_number} deleted",
                "breakpoints": self._mock_state["breakpoints"],
            }

        return self.execute_command(f"delete {bp_number}")

    def step_over(self):
        return self._step_command("next", "step_over")

    def step_into(self):
        return self._step_command("step", "step_into")

    def step_out(self):
        return self._step_command("finish", "step_out")

    def continue_exec(self):
        return self._step_command("continue", "continue")

    def run(self):
        return self._step_command("run", "run")

    def _step_command(self, gdb_cmd, action_name):
        self.last_active = time.time()

        if self.mock_mode:
            return self._mock_step(action_name)

        result = self.execute_command(gdb_cmd)
        # Gather full debug state after a step
        debug_state = self.get_debug_state()
        result["debug_state"] = debug_state
        return result

    def get_debug_state(self):
        """Get current full debug state (locals, stack, registers, breakpoints)."""
        if self.mock_mode:
            return self._mock_debug_state()

        state = {}
        for key, cmd in [
            ("locals", "info locals"),
            ("stack_trace", "bt"),
            ("registers", "info registers"),
            ("breakpoints", "info breakpoints"),
            ("threads", "info threads"),
        ]:
            try:
                resp = self.controller.write(cmd)
                state[key] = self._parse_response(resp)
            except Exception:
                state[key] = "N/A"
        return state

    def cleanup(self):
        """Clean up GDB controller on session end."""
        if self.controller:
            try:
                self.controller.exit()
            except Exception:
                pass
        self.controller = None
        self.is_running = False

    def _parse_response(self, response):
        if response is None:
            return ""
        parts = []
        for item in response:
            payload = item.get("payload")
            if payload:
                parts.append(str(payload))
        return "\n".join(parts) if parts else ""

    # ---- Mock / Simulation Methods ----

    def _mock_execute(self, command):
        return {"success": True, "result": f"[simulated] {command} → OK"}

    def _mock_step(self, action):
        st = self._mock_state
        if action == "run":
            st["current_line"] = 1
            st["running"] = True
            # Check if there's a breakpoint at line 1
            for bp in st["breakpoints"]:
                try:
                    if int(bp["location"]) == 1:
                        bp["hits"] += 1
                except (ValueError, TypeError):
                    pass
        elif action in ("step_over", "step_into"):
            st["current_line"] += 1
            for bp in st["breakpoints"]:
                try:
                    if int(bp["location"]) == st["current_line"]:
                        bp["hits"] += 1
                except (ValueError, TypeError):
                    pass
        elif action == "step_out":
            st["current_line"] = max(1, st["current_line"] - 1)
        elif action == "continue":
            # Jump to next breakpoint or end
            current = st["current_line"]
            bp_lines = []
            for bp in st["breakpoints"]:
                try:
                    bl = int(bp["location"])
                    if bl > current:
                        bp_lines.append(bl)
                except (ValueError, TypeError):
                    pass
            if bp_lines:
                st["current_line"] = min(bp_lines)
                for bp in st["breakpoints"]:
                    try:
                        if int(bp["location"]) == st["current_line"]:
                            bp["hits"] += 1
                    except (ValueError, TypeError):
                        pass
            else:
                total = len(st["source_lines"]) if st["source_lines"] else 20
                st["current_line"] = total
                st["running"] = False

        # Build simulated local variables based on line
        self._update_mock_locals()

        debug_state = self._mock_debug_state()
        return {
            "success": True,
            "result": f"[{action}] → stopped at line {st['current_line']}",
            "debug_state": debug_state,
        }

    def _update_mock_locals(self):
        line = self._mock_state["current_line"]
        # Simulate variables appearing as we step through code
        locals_map = {}
        if line >= 2:
            locals_map["argc"] = {"type": "int", "value": "1"}
        if line >= 3:
            locals_map["x"] = {"type": "int", "value": str(line * 5)}
        if line >= 5:
            locals_map["result"] = {"type": "int", "value": str(line * 5 + 10)}
        if line >= 7:
            locals_map["ptr"] = {"type": "int*", "value": "0x7ffd5e8b3a4c"}
        self._mock_state["locals"] = locals_map

    def _mock_debug_state(self):
        st = self._mock_state
        return {
            "current_line": st["current_line"],
            "locals": st["locals"],
            "breakpoints": st["breakpoints"],
            "stack_trace": [
                {"level": 0, "func": "main", "file": self.program_name or "program.cpp", "line": st["current_line"]},
                {"level": 1, "func": "__libc_start_main", "file": "libc-start.c", "line": 308},
            ],
            "registers": {
                "rax": hex(st["current_line"] * 0x1000),
                "rbx": "0x0",
                "rcx": hex(0x7fff0000 + st["current_line"]),
                "rdx": "0x0",
                "rsi": "0x7fffffffde48",
                "rdi": "0x1",
                "rbp": "0x7fffffffdd60",
                "rsp": "0x7fffffffdd40",
                "rip": hex(0x401130 + st["current_line"] * 4),
            },
            "threads": [
                {"id": 1, "target_id": "Thread 0x7ffff7c54740 (LWP 1234)", "name": "main", "state": "stopped"}
            ],
            "is_running": st["running"],
        }


class SessionManager:
    """Manages multiple GDB sessions for different users."""

    SESSION_TIMEOUT = 3600  # 1 hour

    def __init__(self):
        self._sessions = {}
        self._lock = threading.Lock()
        # Start cleanup thread
        self._cleanup_thread = threading.Thread(target=self._cleanup_loop, daemon=True)
        self._cleanup_thread.start()

    def create_session(self, session_id):
        with self._lock:
            if session_id in self._sessions:
                self._sessions[session_id].cleanup()
            session = GdbSession(session_id)
            self._sessions[session_id] = session
            return session

    def get_session(self, session_id):
        with self._lock:
            return self._sessions.get(session_id)

    def remove_session(self, session_id):
        with self._lock:
            session = self._sessions.pop(session_id, None)
            if session:
                session.cleanup()

    def get_active_sessions_count(self):
        with self._lock:
            return len(self._sessions)

    def _cleanup_loop(self):
        """Periodically clean up expired sessions."""
        while True:
            time.sleep(60)
            now = time.time()
            expired = []
            with self._lock:
                for sid, session in self._sessions.items():
                    if now - session.last_active > self.SESSION_TIMEOUT:
                        expired.append(sid)
                for sid in expired:
                    session = self._sessions.pop(sid, None)
                    if session:
                        session.cleanup()
            if expired:
                print(f"[SessionManager] Cleaned up {len(expired)} expired sessions")
