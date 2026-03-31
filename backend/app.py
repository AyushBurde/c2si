"""
GDB-UI Backend Server
Flask + Flask-SocketIO for real-time debugging via WebSockets.
Supports multiuser sessions with isolated GDB instances.
"""

import os
import subprocess
import shutil
from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_socketio import SocketIO, emit, join_room, leave_room

from session_manager import SessionManager

app = Flask(__name__)
app.config["SECRET_KEY"] = "gdb-ui-secret-key"
CORS(app, resources={r"/*": {"origins": "*"}})

socketio = SocketIO(app, cors_allowed_origins="*", async_mode="eventlet")

session_manager = SessionManager()

OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "output")
os.makedirs(OUTPUT_DIR, exist_ok=True)

GCC_AVAILABLE = shutil.which("g++") is not None or shutil.which("gcc") is not None


# ─── WebSocket Events ───────────────────────────────────────────────────────────

@socketio.on("connect")
def handle_connect():
    sid = request.sid
    session = session_manager.create_session(sid)
    join_room(sid)
    emit("connected", {
        "session_id": sid,
        "message": "Connected to GDB-UI server",
        "mock_mode": session.mock_mode,
        "gcc_available": GCC_AVAILABLE,
        "active_sessions": session_manager.get_active_sessions_count(),
    })
    print(f"[+] Client connected: {sid}")


@socketio.on("disconnect")
def handle_disconnect():
    sid = request.sid
    leave_room(sid)
    session_manager.remove_session(sid)
    print(f"[-] Client disconnected: {sid}")


@socketio.on("compile")
def handle_compile(data):
    sid = request.sid
    code = data.get("code", "")
    filename = data.get("filename", "program")

    if not code.strip():
        emit("compile_result", {"success": False, "error": "No code provided"})
        return

    # Write source file
    src_path = os.path.join(OUTPUT_DIR, f"{filename}.cpp")
    exe_path = os.path.join(OUTPUT_DIR, f"{filename}")

    with open(src_path, "w") as f:
        f.write(code)

    if GCC_AVAILABLE:
        result = subprocess.run(
            ["g++", "-g", "-o", exe_path, src_path],
            capture_output=True, text=True
        )
        if result.returncode == 0:
            emit("compile_result", {
                "success": True,
                "message": "Compilation successful",
                "executable": exe_path,
            })
            # Store source lines in the session for simulation
            session = session_manager.get_session(sid)
            if session:
                session._mock_state["source_lines"] = code.strip().split("\n")
        else:
            emit("compile_result", {
                "success": False,
                "error": result.stderr,
            })
    else:
        # Simulation mode — pretend compilation succeeded
        emit("compile_result", {
            "success": True,
            "message": "Compilation successful (simulation mode — g++ not found)",
            "executable": exe_path,
            "simulated": True,
        })
        session = session_manager.get_session(sid)
        if session:
            session._mock_state["source_lines"] = code.strip().split("\n")


@socketio.on("start_debug")
def handle_start_debug(data):
    sid = request.sid
    session = session_manager.get_session(sid)
    if not session:
        emit("error", {"message": "No active session"})
        return

    filename = data.get("filename", "program")
    exe_path = os.path.join(OUTPUT_DIR, filename)
    result = session.start(exe_path)
    emit("debug_started", result)

    if result.get("success"):
        state = session.get_debug_state()
        emit("debug_state", state)


@socketio.on("set_breakpoint")
def handle_set_breakpoint(data):
    sid = request.sid
    session = session_manager.get_session(sid)
    if not session:
        emit("error", {"message": "No active session"})
        return

    location = data.get("location", "")
    result = session.set_breakpoint(location)
    emit("breakpoint_set", result)

    state = session.get_debug_state()
    emit("debug_state", state)


@socketio.on("delete_breakpoint")
def handle_delete_breakpoint(data):
    sid = request.sid
    session = session_manager.get_session(sid)
    if not session:
        emit("error", {"message": "No active session"})
        return

    bp_number = data.get("breakpoint_number", 0)
    result = session.delete_breakpoint(bp_number)
    emit("breakpoint_deleted", result)

    state = session.get_debug_state()
    emit("debug_state", state)


@socketio.on("step_over")
def handle_step_over():
    _do_step(request.sid, "step_over")


@socketio.on("step_into")
def handle_step_into():
    _do_step(request.sid, "step_into")


@socketio.on("step_out")
def handle_step_out():
    _do_step(request.sid, "step_out")


@socketio.on("continue")
def handle_continue():
    _do_step(request.sid, "continue_exec")


@socketio.on("run")
def handle_run():
    _do_step(request.sid, "run")


@socketio.on("gdb_command")
def handle_gdb_command(data):
    sid = request.sid
    session = session_manager.get_session(sid)
    if not session:
        emit("error", {"message": "No active session"})
        return

    command = data.get("command", "")
    result = session.execute_command(command)
    emit("command_result", result)

    state = session.get_debug_state()
    emit("debug_state", state)


def _do_step(sid, action):
    session = session_manager.get_session(sid)
    if not session:
        emit("error", {"message": "No active session"})
        return

    method = getattr(session, action, None)
    if not method:
        emit("error", {"message": f"Unknown action: {action}"})
        return

    result = method()
    emit("step_result", result)

    if "debug_state" in result:
        emit("debug_state", result["debug_state"])


# ─── REST Endpoints ──────────────────────────────────────────────────────────────

@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "active_sessions": session_manager.get_active_sessions_count(),
        "gcc_available": GCC_AVAILABLE,
        "gdb_available": shutil.which("gdb") is not None,
    })


# ─── Main ────────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    print("=" * 60)
    print("  GDB-UI Backend Server")
    print(f"  GCC available: {GCC_AVAILABLE}")
    print(f"  GDB available: {shutil.which('gdb') is not None}")
    if not shutil.which("gdb"):
        print("  ⚠  Running in SIMULATION mode (GDB not found)")
    print("=" * 60)
    socketio.run(app, host="0.0.0.0", port=10000, debug=True)
