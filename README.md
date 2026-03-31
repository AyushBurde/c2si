# 🐛 GDB-UI — A Modern Web Interface for GDB

A modern, web-based interface for the **GNU Debugger (GDB)**, designed to simplify the debugging process for developers working with C and C++. This prototype demonstrates real-time interaction with GDB through an intuitive browser-based application — replacing the traditional command-line experience with a visual, accessible alternative.

> **Built as a proof-of-concept prototype for GSoC 2026.**

---

## ✨ Features

### Real-Time Debugging (WebSocket-Powered)
- Live debug state updates — variables, call stack, registers, and breakpoints refresh instantly with every step. **No page refreshes required.**
- All communication between the frontend and backend happens over WebSockets (`Socket.IO`), ensuring sub-second response times.

### Multiuser Session Isolation
- Each connected user gets their **own isolated GDB instance** managed by the `SessionManager`.
- Sessions are uniquely identified, thread-safe, and automatically cleaned up after 1 hour of inactivity.
- Multiple users can debug simultaneously without interfering with each other.

### Full-Featured Code Editor
- Powered by **Monaco Editor** (the same engine behind VS Code).
- C/C++ syntax highlighting with a custom dark theme.
- Clickable gutter for toggling breakpoints visually.
- Current execution line highlighting during debugging.

### Debug Panels
| Panel | Description |
|---|---|
| 📊 **Variables** | Inspect local variables with name, type, and value in a structured table |
| 🔴 **Breakpoints** | Add/delete breakpoints by line number or function name, with hit counters |
| 📚 **Call Stack** | View the full stack trace with function names, files, and line numbers |
| 🔧 **Registers** | Inspect CPU register values (`rax`, `rbx`, `rsp`, `rip`, etc.) |
| 🧵 **Threads** | View active threads and their current state |

### Interactive GDB Console
- Direct `(gdb)` command input at the bottom of the interface.
- Full command history navigation with **↑ / ↓ arrow keys**.
- Timestamped, color-coded log output (success, error, info).

### Dual-Mode Architecture
- **Live Mode** — Uses real GDB and `g++` (inside Docker or on a Linux system) for actual debugging.
- **Simulation Mode** — Automatically activates when GDB/g++ are not available (e.g., Windows without Docker). Simulates compilation, stepping, variable scoping, breakpoints, and register values to demonstrate the full UI workflow.

### Docker & CI/CD
- One-command deployment with `docker-compose up`.
- GitHub Actions CI/CD pipeline with 3 stages: backend tests → frontend build → Docker integration test.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        Browser (React + Vite)                       │
│  ┌──────────────┐  ┌──────────┐  ┌─────────────┐  ┌────────────┐  │
│  │ Monaco Editor │  │ Toolbar  │  │ Debug Panels│  │  Console   │  │
│  │  (C++ code)  │  │(controls)│  │(vars/stack/ │  │(gdb prompt)│  │
│  │              │  │          │  │ regs/threads)│  │            │  │
│  └──────────────┘  └──────────┘  └─────────────┘  └────────────┘  │
└──────────────────────────┬──────────────────────────────────────────┘
                           │ WebSocket (Socket.IO)
                           │ Real-time bidirectional events
┌──────────────────────────┴──────────────────────────────────────────┐
│                   Backend (Flask + Flask-SocketIO)                   │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │                      app.py (Server)                        │    │
│  │  Events: compile | start_debug | step_over | step_into |   │    │
│  │  step_out | continue | run | set_breakpoint | gdb_command   │    │
│  └─────────────────────────┬───────────────────────────────────┘    │
│                             │                                       │
│  ┌─────────────────────────┴───────────────────────────────────┐    │
│  │               session_manager.py                            │    │
│  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐          │    │
│  │  │ GdbSession  │ │ GdbSession  │ │ GdbSession  │  ...      │    │
│  │  │  (User A)   │ │  (User B)   │ │  (User C)   │          │    │
│  │  │  own GDB    │ │  own GDB    │ │  own GDB    │          │    │
│  │  └─────────────┘ └─────────────┘ └─────────────┘          │    │
│  └─────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────┘
```

### Data Flow

1. **User writes C++ code** in the Monaco editor.
2. **Clicks Compile** → code is sent via WebSocket to the backend → backend writes the file and runs `g++ -g` → result pushed back instantly.
3. **Clicks Debug** → backend creates a GDB session via `pygdbmi` → initial debug state (variables, stack, registers) is pushed to the frontend.
4. **Clicks Step Over / Continue / etc.** → backend executes the corresponding GDB command → new debug state is pushed back in real-time.
5. **Every state update** includes: current line, local variables, breakpoints, stack trace, registers, and threads — the frontend renders it all instantly.

---

## 🚀 Quick Start

### Option 1: Docker (Recommended)

```bash
docker-compose up
```

Then open **http://localhost:5173** in your browser.

This gives you the **full experience** with real GDB and g++ inside the container.

### Option 2: Manual Setup (Simulation Mode)

If you don't have Docker, you can run both services manually. The app will automatically run in **simulation mode** (GDB commands are simulated, but the full UI workflow is functional).

**Backend:**
```bash
cd backend
pip install -r requirements.txt
python app.py
```

**Frontend (in a separate terminal):**
```bash
cd frontend
npm install
npm run dev
```

Then open **http://localhost:5173** in your browser.

---

## 📁 Project Structure

```
GDB-UI/
├── backend/
│   ├── app.py                  # Flask + SocketIO server (all WebSocket events)
│   ├── session_manager.py      # Per-user GDB session isolation + simulation mode
│   ├── requirements.txt        # Python dependencies
│   ├── Dockerfile              # Backend container (Python + GDB + g++)
│   └── output/                 # Compiled binaries (generated at runtime)
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx             # Main app layout and state management
│   │   ├── main.jsx            # React entry point
│   │   ├── index.css           # Complete design system (17KB)
│   │   ├── hooks/
│   │   │   └── useSocket.js    # WebSocket connection and event handling
│   │   └── components/
│   │       ├── CodeEditor.jsx  # Monaco editor with breakpoint gutter
│   │       ├── Toolbar.jsx     # Compile/Debug/Step control buttons
│   │       ├── DebugPanels.jsx # Variables, Breakpoints, Call Stack, Registers, Threads
│   │       └── Console.jsx     # GDB command input with history
│   ├── index.html              # HTML entry point with SEO meta tags
│   ├── vite.config.js          # Vite config with WebSocket proxy
│   ├── package.json            # Node dependencies
│   └── Dockerfile              # Frontend container (Node 18)
│
├── .github/
│   └── workflows/
│       └── ci.yml              # CI/CD pipeline (3-stage: test → build → docker)
│
├── docker-compose.yml          # Orchestrates both services
└── README.md
```

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend** | React 18, Vite | UI framework and dev server |
| **Code Editor** | Monaco Editor (`@monaco-editor/react`) | VS Code-grade editing experience |
| **Real-Time** | Socket.IO Client | WebSocket communication |
| **Backend** | Flask, Flask-SocketIO | HTTP + WebSocket server |
| **GDB Interface** | pygdbmi | Programmatic GDB control via GDB/MI |
| **Async** | eventlet | Async support for Flask-SocketIO |
| **Compiler** | g++ (GCC) | C/C++ compilation with debug symbols |
| **Containers** | Docker, Docker Compose | Reproducible deployment |
| **CI/CD** | GitHub Actions | Automated test, build, and deploy |

---

## 🔄 WebSocket Events Reference

| Event (Client → Server) | Payload | Description |
|---|---|---|
| `compile` | `{code, filename}` | Compile C++ code with `g++ -g` |
| `start_debug` | `{filename}` | Start a GDB session for the compiled binary |
| `set_breakpoint` | `{location}` | Set breakpoint at line number or function |
| `delete_breakpoint` | `{breakpoint_number}` | Remove a breakpoint |
| `step_over` | — | Execute `next` (step over) |
| `step_into` | — | Execute `step` (step into) |
| `step_out` | — | Execute `finish` (step out) |
| `continue` | — | Execute `continue` |
| `run` | — | Execute `run` |
| `gdb_command` | `{command}` | Execute any raw GDB command |

| Event (Server → Client) | Payload | Description |
|---|---|---|
| `connected` | `{session_id, mock_mode, gcc_available}` | Connection established |
| `compile_result` | `{success, message/error}` | Compilation result |
| `debug_started` | `{success, result/error}` | Debug session started |
| `debug_state` | `{current_line, locals, breakpoints, stack_trace, registers, threads}` | Full debug state snapshot |
| `step_result` | `{success, result, debug_state}` | Result of any step action |
| `breakpoint_set` | `{success, result, breakpoints}` | Breakpoint confirmation |
| `command_result` | `{success, result/error}` | Raw GDB command response |

---

## 🎯 GSoC Objectives — Prototype Coverage

| Objective | Status | Implementation |
|---|---|---|
| **First Deployment** | ✅ Done | Docker Compose with health checks, ready for cloud deployment |
| **CI/CD Integration** | ✅ Done | GitHub Actions: backend tests → frontend build → Docker integration test |
| **Multiuser Session Management** | ✅ Done | `SessionManager` with per-user `GdbSession`, thread-safe, auto-cleanup |
| **Real-Time Debugging Results** | ✅ Done | WebSocket-driven state updates, zero page refreshes |

### What This Prototype Demonstrates
- End-to-end debugging workflow: write code → compile → set breakpoints → step through → inspect state
- Real-time WebSocket communication between browser and GDB
- Complete session isolation for multiple simultaneous users
- Dual-mode architecture (real GDB + simulation fallback)
- Production-ready containerization and CI/CD

### Future Enhancements (Full Project Scope)
- User authentication and persistent sessions (Redis/SQLite)
- File upload support (.c/.cpp files)
- Conditional breakpoints and watchpoints
- Memory viewer (hex dump)
- Production deployment to cloud platforms (Render/Railway)
- Comprehensive test suite

---

## 📜 License

This project is developed as a GSoC 2026 prototype.
