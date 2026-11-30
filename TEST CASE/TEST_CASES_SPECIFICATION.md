# NEXAURA / AI-OJAS — Master Test Case Specification & Execution Suite

This directory contains the exhaustive test matrix, automated verification harnesses, and empirical records for the **AI Life Admin Navigator (NEXAURA)** platform.

---

## 1. Overview of the Test Suite Structure

The test suite encompasses **70 formal test scenarios** structured across five distinct architectural tiers:

1. **Tier 1: Baseline Architecture & Microservices (TC-01 to TC-25)**: Validates multi-tier PDF ingestion, WinRT OCR native bridging, PyMuPDF vector streaming, clause segmentation, financial parameter extraction, Okapi BM25 keyword matching, FastEmbed dense retrieval, RRF ranking combiner ($k=60$), local Ollama inference, zero-hallucination refusal, interactive WebGL particle orb states, voice STT/TTS, client-side PDF export, JWT authentication, and IDOR multi-tenant isolation.
2. **Tier 2: Dual-Tier Token Quota & Context Window Management (TC-26 to TC-32)**: Validates single context window 100K token ceilings (`WINDOW_TOKEN_LIMIT = 100000`), multi-window context isolation, cumulative user 550K token ceilings (`USER_TOTAL_TOKEN_LIMIT = 550000`), automated query lockouts, administrative quota increase API (`/api/admin/assign-limit`), admin CLI tool (`assign-limit.js`), and user limit request workflows.
3. **Tier 3: DCX Hybrid RAG Retrieval & Pipeline Audits (TC-33 to TC-40)**: Validates ORC service health and port 8001 auto-discovery, active running header/footer stripping (`cleaner.py`), clause-aware hierarchical parsing (`clause_parser.py` extracting `C.1`, `C.3.1`, `C.3.2.1`, `C.3.2.2`, `D.3.1.1`), FastEmbed ONNX 384-dimensional dense vector embeddings (`all-MiniLM-L6-v2`), BM25Okapi lexical tokenization, Reciprocal Rank Fusion candidate expansion ($top\_k \times 6$), complete 1,400-character evidentiary citation preservation, and Explainer Agent 9 Strict Grounding Rules.
4. **Tier 4: Robustness, Security, API & Edge Conditions (TC-41 to TC-50)**: Validates multi-tenant IDOR protection on `/retry`, rapid burst rate limiting, Bcrypt password hashing (salt factor 10), missing disk file recovery, action checklist state toggles, WebGL particle orb multi-state transitions, voice synthesis audio buffer integrity, PyMuPDF sub-150ms latency, WinRT hardware acceleration fallback, and end-to-end primary customer question benchmarks.
5. **Tier 5: 20-Scenario Policy Regression Testing Suite (REG-01 to REG-20)**: Comprehensive evaluation of 20 realistic insurance dispute conditions against gold-standard policy documents.

---

## 2. Test Execution Command

To execute all 70 test cases and generate the real-time CSV report:

```powershell
# From project root
& "D:\Projects main\AI-OJAS\ORC\.venv\Scripts\python.exe" "TEST CASE\run_all_tests.py"
```

---

## 3. Output Deliverables in this Directory

- **`TEST_CASE_EXECUTION_RESULTS.csv`**: Contains all 70 individual test records, execution timestamps, duration in milliseconds, expected vs actual outputs, and pass/fail statuses.
- **`run_all_tests.py`**: The automated Python test execution script.
- **`TEST_CASES_SPECIFICATION.md`**: This formal test specification document.
