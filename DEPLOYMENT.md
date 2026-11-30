# NEXAURA Self-Hosted Live Deployment Guide

This guide details how **NEXAURA** is served live to the public internet directly from a local host machine using **Cloudflare Zero Trust Tunnel** and a custom domain (`nexaura.is-a.dev`).

---

## 🏗️ Architecture Overview

```mermaid
flowchart LR
    A["Public Internet Client"] -->|"HTTPS / SSL"| B["Cloudflare Global Anycast Edge"]
    B -->|"Encrypted Outbound Tunnel (QUIC)"| C["cloudflared Daemon (Host PC)"]
    C --> D["Node.js Express Server (:4000)"]
    D --> E["Compiled Vite Frontend"]
    D --> F["ORC Document Intelligence (:8001)"]
    D --> G["MongoDB Database (:27017)"]
```

- **Zero Port Forwarding**: The host router opens 0 inbound ports. All connections are routed through an outbound encrypted tunnel to Cloudflare Edge.
- **Enterprise DDoS & WAF Protection**: Cloudflare absorbs volumetric attacks and manages automatic TLS/SSL certificates.
- **Full-Stack on Host**: Node.js backend, React frontend, ORC Python FastAPI daemon, and MongoDB all execute locally.

---

## 🚀 Running the Live Server

### 1. Start Core Services
Ensure MongoDB, ORC, and Backend are active:
```powershell
# In terminal 1: Start ORC Engine
& "ORC/.venv/Scripts/python.exe" -m uvicorn ORC.api.main:app --host 127.0.0.1 --port 8001

# In terminal 2: Start Backend & Frontend
node backend/src/index.js
```

### 2. Launch Cloudflare Tunnel
Run the pre-configured launcher:
```powershell
./run-tunnel.bat
```
Or run directly with the binary:
```powershell
tools/cloudflared.exe tunnel run --token <YOUR_TOKEN>
```

---

## 🌐 Custom Domain Registration (`is-a.dev`)

The domain configuration is defined in [`domains/nexaura.json`](domains/nexaura.json):

```json
{
  "description": "NEXAURA - Beyond Information. Into Intelligence. AI-Powered Document and Life Navigator.",
  "repo": "https://github.com/shuhb021/SP_NEXORA",
  "owner": {
    "username": "shuhb021",
    "email": "shuhb2308@gmail.com"
  },
  "record": {
    "CNAME": "423e09ae-ce45-45df-b971-aa7e1213b4e5.cfargotunnel.com"
  }
}
```

To activate `nexaura.is-a.dev`:
1. Fork [is-a-dev/register](https://github.com/is-a-dev/register) on GitHub.
2. Add `domains/nexaura.json`.
3. Submit a Pull Request. Once CI passes and maintainers merge, `https://nexaura.is-a.dev` points directly to this host machine.
