import re
import base64
import urllib.request
import zlib
import time
from pathlib import Path

out_dir = Path("d:/Projects main/AI-OJAS/architecture_diagrams")
out_dir.mkdir(parents=True, exist_ok=True)

content = Path("d:/Projects main/AI-OJAS/ARCHITECTURE.md").read_text(encoding="utf-8")
matches = re.findall(r"```mermaid\s*\n(.*?)\n```", content, re.DOTALL)

diagram_info = [
    {
        "num": "01",
        "id": "01_high_level_system_architecture",
        "title": "High-Level System Architecture",
        "desc": "Visualizes the three physical tiers (Client, Gateway, Intelligence Core) and their loopback/network linkages.",
        "mermaid": matches[0]
    },
    {
        "num": "02",
        "id": "02_complete_execution_pipeline",
        "title": "Complete End-to-End Execution Pipeline",
        "desc": "Traces the 10-stage execution pipeline from client upload to quality validation, vector indexing, and split-screen UI rendering.",
        "mermaid": matches[1]
    },
    {
        "num": "03",
        "id": "03_internal_module_dependency_graph",
        "title": "Internal Module Dependency Graph",
        "desc": "Details the directional dependency couplings across all internal files and services.",
        "mermaid": matches[2]
    },
    {
        "num": "04",
        "id": "04_data_flow_diagram",
        "title": "Data Flow Diagram (DFD Layer 1 / 2)",
        "desc": "Illustrates data ingress, normalization, vectorization, persistence, and grounded query flows.",
        "mermaid": matches[3]
    },
    {
        "num": "05",
        "id": "05_database_entity_relationship_diagram",
        "title": "Database Entity-Relationship (ERD)",
        "desc": "Full data models for User, Document, Claim, GlossaryItem, ActionStep, ORCMetadata, ORCClause, ORCFeature, and QualityReport.",
        "mermaid": matches[4]
    },
    {
        "num": "06",
        "id": "06_ai_ml_architecture_pipeline",
        "title": "AI/ML Architecture & Reasoning Pipeline",
        "desc": "Illustrates multimodal speech ingestion, hybrid RRF retrieval, specialized prompt synthesis, and tri-tier LLM inference cascade.",
        "mermaid": matches[5]
    },
    {
        "num": "07",
        "id": "07_end_to_end_sequence_diagram",
        "title": "End-to-End Sequence Diagram",
        "desc": "Chronological execution sequence showing document review, click-to-verify highlighting, voice querying, and citation badging.",
        "mermaid": matches[6]
    },
    {
        "num": "08",
        "id": "08_deployment_architecture_diagram",
        "title": "Deployment Architecture & Host Topology",
        "desc": "Maps runtime process execution, ports (5173, 4000, 8000, 27017, 11434), Drive E external mount bindings, OS native APIs, and cloud fallback channels.",
        "mermaid": matches[7]
    }
]

print(f"Starting image generation for {len(diagram_info)} diagrams...")

results = []

for item in diagram_info:
    diag_id = item["id"]
    num = item["num"]
    m_code = item["mermaid"].strip()
    
    # Save .mmd raw source
    mmd_path = out_dir / f"{diag_id}.mmd"
    mmd_path.write_text(m_code, encoding="utf-8")
    
    # Compress for Kroki
    comp = zlib.compress(m_code.encode("utf-8"), 9)
    b64 = base64.urlsafe_b64encode(comp).decode()
    
    svg_ok = False
    png_ok = False
    
    # 1. Fetch SVG
    svg_url = f"https://kroki.io/mermaid/svg/{b64}"
    try:
        req = urllib.request.Request(svg_url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=30) as resp:
            svg_data = resp.read()
            svg_path = out_dir / f"{diag_id}.svg"
            svg_path.write_bytes(svg_data)
            print(f"[{num}/08] SVG Saved: {svg_path.name} ({len(svg_data):,} bytes)")
            svg_ok = True
    except Exception as e:
        print(f"[{num}/08] SVG Error for {diag_id}: {e}")
        
    # 2. Fetch PNG
    png_url = f"https://kroki.io/mermaid/png/{b64}"
    try:
        req = urllib.request.Request(png_url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=35) as resp:
            png_data = resp.read()
            png_path = out_dir / f"{diag_id}.png"
            png_path.write_bytes(png_data)
            print(f"[{num}/08] PNG Saved: {png_path.name} ({len(png_data):,} bytes)")
            png_ok = True
    except Exception as e:
        print(f"[{num}/08] PNG Error for {diag_id}: {e}")
        
    results.append({
        "num": num,
        "title": item["title"],
        "desc": item["desc"],
        "svg": f"{diag_id}.svg" if svg_ok else None,
        "png": f"{diag_id}.png" if png_ok else None,
        "mmd": f"{diag_id}.mmd"
    })
    time.sleep(0.5)

# Generate README.md in the folder
readme_lines = [
    "# AI-OJAS System Architecture Diagrams Gallery",
    "",
    "This directory contains high-resolution graphical renders of all 8 system architecture diagrams for the **AI Life Admin Navigator & NEXAURA ORC Engine (AI-OJAS)** project.",
    "",
    "> **Formats Available**:",
    "> - **`.png`**: High-resolution bitmap images (ready for presentations, docs, and direct preview).",
    "> - **`.svg`**: Lossless scalable vector graphics (infinitely zoomable with crisp typography).",
    "> - **`.mmd`**: Raw Mermaid source files for editing in Mermaid Live Editor or VS Code.",
    "",
    "---",
    "",
    "## Visual Directory of Diagrams",
    ""
]

for r in results:
    readme_lines.append(f"### {r['num']}. {r['title']}")
    readme_lines.append(f"*{r['desc']}*")
    readme_lines.append("")
    if r['png']:
        readme_lines.append(f"![{r['title']}]({r['png']})")
    readme_lines.append("")
    readme_lines.append(f"- **Download / View**: [SVG Vector File]({r['svg']}) | [PNG High-Res Image]({r['png']}) | [Mermaid Code]({r['mmd']})")
    readme_lines.append("")
    readme_lines.append("---")
    readme_lines.append("")

(out_dir / "README.md").write_text("\n".join(readme_lines), encoding="utf-8")
print(f"README.md created in {out_dir}")

# Generate index.html for interactive visual viewing in any browser
html_content = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AI-OJAS Architecture Diagrams Gallery</title>
  <style>
    :root {
      --bg: #f8fafc;
      --card-bg: #ffffff;
      --text: #0f172a;
      --muted: #64748b;
      --primary: #0d9488;
      --primary-hover: #0f766e;
      --border: #e2e8f0;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background: var(--bg);
      color: var(--text);
      margin: 0;
      padding: 32px 20px;
      line-height: 1.6;
    }
    .container {
      max-width: 1300px;
      margin: 0 auto;
    }
    header {
      margin-bottom: 36px;
      border-bottom: 2px solid var(--border);
      padding-bottom: 24px;
    }
    h1 {
      font-size: 2.2rem;
      margin: 0 0 8px 0;
      color: #115e59;
    }
    p.lead {
      font-size: 1.1rem;
      color: var(--muted);
      margin: 0;
    }
    .diagram-grid {
      display: flex;
      flex-direction: column;
      gap: 40px;
    }
    .card {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 14px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.04);
      padding: 24px;
      overflow: hidden;
    }
    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      border-bottom: 1px solid var(--border);
      padding-bottom: 14px;
      margin-bottom: 18px;
    }
    .card-title {
      font-size: 1.35rem;
      font-weight: 600;
      color: #0f172a;
      margin: 0;
    }
    .badge {
      background: #ccfbf1;
      color: #115e59;
      font-size: 0.85rem;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 9999px;
    }
    .desc {
      color: var(--muted);
      font-size: 0.95rem;
      margin-bottom: 20px;
    }
    .img-wrapper {
      background: #ffffff;
      border: 1px solid #f1f5f9;
      border-radius: 10px;
      padding: 16px;
      text-align: center;
      overflow-x: auto;
    }
    .img-wrapper img {
      max-width: 100%;
      height: auto;
      border-radius: 6px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.02);
    }
    .actions {
      margin-top: 18px;
      display: flex;
      gap: 12px;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      padding: 8px 16px;
      font-size: 0.9rem;
      font-weight: 500;
      color: #ffffff;
      background: var(--primary);
      text-decoration: none;
      border-radius: 8px;
      transition: background 0.2s;
    }
    .btn:hover {
      background: var(--primary-hover);
    }
    .btn-secondary {
      background: #f1f5f9;
      color: #334155;
    }
    .btn-secondary:hover {
      background: #e2e8f0;
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>AI-OJAS System Architecture Diagrams Gallery</h1>
      <p class="lead">Interactive visual renders of all 8 core architecture diagrams for the AI Life Admin Navigator & NEXAURA ORC Engine.</p>
    </header>
    <div class="diagram-grid">
"""

for r in results:
    html_content += f"""
      <div class="card" id="{r['num']}">
        <div class="card-header">
          <h2 class="card-title">{r['num']}. {r['title']}</h2>
          <span class="badge">Architecture Verified</span>
        </div>
        <p class="desc">{r['desc']}</p>
        <div class="img-wrapper">
          <a href="{r['svg']}" target="_blank" title="Click to open full-scale vector SVG">
            <img src="{r['png']}" alt="{r['title']}" loading="lazy" />
          </a>
        </div>
        <div class="actions">
          <a class="btn" href="{r['png']}" download>Download PNG (High-Res)</a>
          <a class="btn btn-secondary" href="{r['svg']}" target="_blank">Open Vector SVG (Lossless)</a>
          <a class="btn btn-secondary" href="{r['mmd']}" target="_blank">View Mermaid Code</a>
        </div>
      </div>
    """

html_content += """
    </div>
  </div>
</body>
</html>
"""

(out_dir / "index.html").write_text(html_content, encoding="utf-8")
print(f"index.html created in {out_dir}")
print("ALL DONE!")

