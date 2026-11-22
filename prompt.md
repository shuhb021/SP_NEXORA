# STRICT RAG GROUNDING RULES & RESPONSE ARCHITECTURE

These rules govern all AI answer generation, retrieval-augmented grounding, LLM agents (Ollama, Gemini), and deterministic local fallback engines in NEXAURA / AI Life Admin Navigator.

---

## 1. STRICT RAG GROUNDING RULES

1. **Retrieved-Only Grounding**: Answer exclusively using retrieved policy content relevant to the customer's question.
2. **Zero Hallucination / Invention**: Never invent clause numbers, page numbers, policy conditions, deadlines, technical requirements or eligibility rules.
3. **Exact Clause Identification**: Before answering, identify the exact policy clause that addresses the customer's situation.
4. **Filter Irrelevant Context**: Ignore retrieved chunks that are unrelated to the customer's question, even if they belong to the same policy document.
5. **Verifiable Text Support**: Every explanation and citation must be supported by the actual retrieved text.
6. **Explicit Insufficient Information Guard**: If the retrieved context does not contain sufficient information, explicitly state:
   > *"The available policy document does not provide enough information to confirm this."*
7. **No Fallback Drift**: Never use unrelated clauses to fill missing information.
8. **No Generic Checklists**: Do not generate generic compliance instructions or action checklists unless explicitly requested.
9. **Question-First Priority**: Prioritize answering the customer's question over explaining the entire policy.

---

## 2. MANDATORY RESPONSE STRUCTURE

```markdown
### Direct Answer
[Provide a direct conclusion answering the customer's actual question first, supported strictly by retrieved text]

### Explanation of Applicable Policy Rules
[Simple, customer-friendly explanation of the applicable clause and conditions without changing legal meaning]

### Available Options
[Only included when applicable: Explain distinct options or conditions clearly]

### Important Conditions
[State critical eligibility limits, requirements, deductions, or consequences supported by the retrieved text]

### Verified Source Citation
- [Document Title] — Clause [X], Page [Y]
```

---

## 3. Implementation Files

- **ORC Microservice**: `ORC/llm/orchestrator.py` (Local Ollama, Gemini fallback, rule-based engine).
- **Backend Service**: `backend/src/services/gemini.js` (Cloud Gemini 2.0 Flash prompt).
- **Local Fallback Engine**: `backend/src/services/localAgentEngine.js` (Offline deterministic fallback).
