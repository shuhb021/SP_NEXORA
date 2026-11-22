const { spawn } = require("node:child_process");
const path = require("node:path");
const fs = require("node:fs");

const ROOT = __dirname;

// Detect python executable in ORC/.venv
const venvPythonWin = path.join(ROOT, "ORC", ".venv", "Scripts", "python.exe");
const pythonCmd = fs.existsSync(venvPythonWin) ? venvPythonWin : "python";

const services = [
  {
    name: "ORC",
    color: "\x1b[36m", // Cyan
    cwd: path.join(ROOT, "ORC"),
    cmd: pythonCmd,
    args: ["run.py"],
  },
  {
    name: "BACKEND",
    color: "\x1b[32m", // Green
    cwd: path.join(ROOT, "backend"),
    cmd: process.platform === "win32" ? "npm.cmd" : "npm",
    args: ["start"],
  },
  {
    name: "FRONTEND",
    color: "\x1b[35m", // Magenta
    cwd: path.join(ROOT, "frontend", "website"),
    cmd: process.platform === "win32" ? "npm.cmd" : "npm",
    args: ["run", "dev"],
  },
];

console.log("\x1b[1m\x1b[34m====================================================\x1b[0m");
console.log("\x1b[1m\x1b[34m    🚀 STARTING ALL 3 SERVICES IN ONE TERMINAL     \x1b[0m");
console.log("\x1b[1m\x1b[34m====================================================\x1b[0m\n");
console.log("  🌐 ORC Engine:  http://127.0.0.1:8000");
console.log("  🌐 Backend API:  http://localhost:4000");
console.log("  🌐 Frontend Web: http://localhost:5173\n");
console.log("💡 Press \x1b[1mCtrl+C\x1b[0m to stop all services together.\n");

const children = [];

function pipeOutput(stream, prefix, color) {
  if (!stream) return;
  let buffer = "";
  stream.on("data", (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split("\n");
    buffer = lines.pop();
    for (const line of lines) {
      if (line.trim()) {
        console.log(`${color}[${prefix}]\x1b[0m ${line}`);
      }
    }
  });
}

for (const svc of services) {
  const child = spawn(svc.cmd, svc.args, {
    cwd: svc.cwd,
    shell: true,
    env: { ...process.env, FORCE_COLOR: "1" },
  });

  pipeOutput(child.stdout, svc.name, svc.color);
  pipeOutput(child.stderr, svc.name, svc.color);

  child.on("error", (err) => {
    console.error(`${svc.color}[${svc.name} ERROR]\x1b[0m ${err.message}`);
  });

  children.push(child);
}

function cleanup() {
  console.log("\n\x1b[33m[SHUTDOWN] Stopping all services...\x1b[0m");
  for (const child of children) {
    try {
      if (process.platform === "win32" && child.pid) {
        spawn("taskkill", ["/pid", child.pid.toString(), "/f", "/t"]);
      } else {
        child.kill();
      }
    } catch (_) {}
  }
  setTimeout(() => process.exit(0), 500);
}

process.on("SIGINT", cleanup);
process.on("SIGTERM", cleanup);
