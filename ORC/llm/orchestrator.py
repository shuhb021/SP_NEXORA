import re
from typing import List, Dict, Any, Optional
from ..models.schemas import GroundedAnswer, CitationModel, TokenUsage
from .ollama_client import OllamaClient
from .gemini_fallback import GeminiFallbackClient
from ..retrieval.citation_engine import CitationEngine

STRICT_RAG_GROUNDING_RULES = """
### STRICT RAG GROUNDING RULES

1. Answer exclusively using retrieved policy content relevant to the customer's question.
2. Never invent clause numbers, page numbers, policy conditions, deadlines, technical requirements or eligibility rules.
3. Before answering, identify the exact policy clause that addresses the customer's situation.
4. Ignore retrieved chunks that are unrelated to the customer's question, even if they belong to the same policy document.
5. Every explanation and citation must be supported by the actual retrieved text.
6. If the retrieved context does not contain sufficient information, explicitly state: "The available policy document does not provide enough information to confirm this."
7. Never use unrelated clauses to fill missing information.
8. Do not generate generic compliance instructions or action checklists unless explicitly requested.
9. Prioritize answering the customer's question over explaining the entire policy.

### RESPONSE STRUCTURE
### Direct Answer
[Direct conclusion answering the customer's actual question first, supported strictly by retrieved text]

### Explanation of Applicable Policy Rules
[Simple, customer-friendly breakdown of the relevant policy clause and conditions]

### Available Options
[Only include when multiple distinct options/conditions exist; otherwise omit this section]

### Important Conditions
[Highlight critical exceptions, deductions, deadlines, or eligibility conditions supported by retrieved text]

### Verified Source Citation
- [Document Title] — Clause [X], Page [Y]
"""

class LLMOrchestrator:
    """
    Multi-Agent LLM Orchestrator:
    Routes queries to Explainer, Requirements/Deadline, or Action-Planner agents,
    grounds responses strictly in retrieved evidence with exact citations,
    and enforces the 9 Strict RAG Grounding Rules.
    """

    def __init__(self):
        self.ollama = OllamaClient()
        self.gemini = GeminiFallbackClient()
        self.citation_engine = CitationEngine()

    def detect_agent_mode(self, question: str) -> str:
        q = question.lower()
        if any(w in q for w in ["step", "plan", "checklist", "what to do", "next", "how to", "procedure"]):
            return "action_planner"
        elif any(w in q for w in ["limit", "deadline", "date", "requirement", "tolerance", "value", "minimum", "maximum", "expire", "consequence"]):
            return "requirements_deadline"
        elif any(w in q for w in ["explain", "meaning", "simple", "clarify", "what is", "why", "plain english"]):
            return "explainer"
        return "general"

    def answer_query(
        self,
        question: str,
        citations: List[CitationModel],
        forced_mode: Optional[str] = None
    ) -> GroundedAnswer:
        agent_mode = forced_mode if forced_mode and forced_mode != "auto" else self.detect_agent_mode(question)
        evidence_text = self.citation_engine.format_evidence_prompt(citations)

        # Build specialized system prompt per agent mode with Critical Answer Generation Rules
        role_desc = {
            "explainer": "You are an expert Document Intelligence Explainer Agent translating complex clauses into plain, accessible language without losing accuracy.",
            "requirements_deadline": "You are a Technical Requirements and Deadline Verification Agent extracting exact values, limits, deadlines, and policy conditions.",
            "action_planner": "You are an Action Planning Agent synthesizing policy requirements into concrete, actionable options when requested.",
            "general": "You are an advanced Document Intelligence AI Assistant grounding all answers strictly in source policy evidence."
        }.get(agent_mode, "You are an advanced Document Intelligence AI Assistant.")

        system_prompt = f"{role_desc}\n\n{STRICT_RAG_GROUNDING_RULES}"

        user_prompt = (
            f"CUSTOMER QUESTION:\n{question}\n\n"
            f"{evidence_text}\n\n"
            f"INSTRUCTION: Strictly follow the STRICT RAG GROUNDING RULES and RESPONSE STRUCTURE. "
            f"Answer exclusively using the retrieved evidence above. Never invent facts, clauses, or conditions. "
            f"Provide a direct conclusion first. If the evidence is insufficient, state: "
            f"\"The available policy document does not provide enough information to confirm this.\""
        )

        # 1. Try local Ollama with existing Drive E model
        ollama_res = self.ollama.generate(
            prompt=user_prompt,
            system_prompt=system_prompt,
            temperature=0.2
        )

        if ollama_res["success"] and ollama_res["response"].strip():
            usage_dict = ollama_res.get("token_usage") or {}
            tok_usage = TokenUsage(
                prompt_tokens=usage_dict.get("prompt_tokens", 0),
                completion_tokens=usage_dict.get("completion_tokens", 0),
                total_tokens=usage_dict.get("total_tokens", 0)
            )
            return GroundedAnswer(
                answer=ollama_res["response"].strip(),
                citations=citations,
                agent_used=agent_mode,
                model_name=ollama_res["model"],
                fallback_used=False,
                confidence=0.95,
                token_usage=tok_usage
            )

        # 2. Try Gemini fallback if Ollama was unreachable or empty
        if self.gemini.is_configured():
            gemini_res = self.gemini.generate(
                prompt=user_prompt,
                system_instruction=system_prompt,
                temperature=0.2
            )
            if gemini_res["success"] and gemini_res["response"].strip():
                usage_dict = gemini_res.get("token_usage") or {}
                tok_usage = TokenUsage(
                    prompt_tokens=usage_dict.get("prompt_tokens", 0),
                    completion_tokens=usage_dict.get("completion_tokens", 0),
                    total_tokens=usage_dict.get("total_tokens", 0)
                )
                return GroundedAnswer(
                    answer=gemini_res["response"].strip(),
                    citations=citations,
                    agent_used=agent_mode,
                    model_name=gemini_res["model"],
                    fallback_used=True,
                    confidence=0.92,
                    token_usage=tok_usage
                )

        # 3. Rule-based extraction fallback if LLMs unavailable
        fallback_answer = self._generate_rule_based_answer(question, citations, agent_mode)
        est_prompt_tokens = max(1, len(user_prompt) // 4)
        est_completion_tokens = max(1, len(fallback_answer) // 4)
        return GroundedAnswer(
            answer=fallback_answer,
            citations=citations,
            agent_used=agent_mode,
            model_name="rule_based_fallback",
            fallback_used=True,
            confidence=0.80,
            token_usage=TokenUsage(
                prompt_tokens=est_prompt_tokens,
                completion_tokens=est_completion_tokens,
                total_tokens=est_prompt_tokens + est_completion_tokens
            )
        )

    def _generate_rule_based_answer(
        self,
        question: str,
        citations: List[CitationModel],
        agent_mode: str
    ) -> str:
        if not citations:
            return (
                "### Direct Answer\n"
                "The available policy document does not provide enough information to confirm this.\n\n"
                "### Explanation of Applicable Policy Rules\n"
                "No matching policy clauses or documents were found in the retrieved evidence for this specific query.\n\n"
                "### Important Conditions\n"
                "Strict RAG grounding prevents generating answers without verified source policy content.\n\n"
                "### Verified Source Citation\n"
                "- No verified citation available."
            )

        top = citations[0]
        c_ref = f"Clause {top.clause_number}" if top.clause_number else "Section"
        p_ref = f"Page {top.page_number}"
        doc_title = top.document_title or "Policy Document"

        # 1. Direct answer concluding the query first
        direct_conclusion = (
            f"In accordance with {doc_title} ({c_ref}), the policy explicitly establishes: "
            f"{top.source_text.strip()}"
        )

        # 2. Explanation of applicable policy rules in simple terms
        explanation = (
            f"Under {doc_title}, {c_ref} directly addresses your inquiry. "
            f"This rule mandates that: \"{top.source_text.strip()}\"."
        )

        # 3. Available options (only when multiple distinct conditions exist)
        options_block = ""
        if len(citations) > 1:
            options_lines = [
                f"- Primary Condition ({c_ref}): Satisfy the baseline requirement (\"{top.source_text.strip()}\")."
            ]
            for i, c in enumerate(citations[1:3]):
                c_sub = f"Clause {c.clause_number}" if c.clause_number else "Related Clause"
                options_lines.append(f"- Secondary Condition ({c_sub}, Page {c.page_number}): \"{c.source_text.strip()}\".")
            options_block = "### Available Options\n" + "\n".join(options_lines) + "\n\n"

        # 4. Important conditions
        conditions = (
            f"Eligibility is conditional upon strict compliance with {c_ref}. "
            f"All stated parameters must be satisfied in accordance with {top.standard_or_doc_num or 'governing standards'}."
        )

        # 5. Verified Source Citation
        citation_lines = [f"- {c.document_title} — Clause {c.clause_number or 'N/A'}, Page {c.page_number}" for c in citations[:3]]
        citations_text = "\n".join(citation_lines)

        return (
            f"### Direct Answer\n{direct_conclusion}\n\n"
            f"### Explanation of Applicable Policy Rules\n{explanation}\n\n"
            f"{options_block}"
            f"### Important Conditions\n{conditions}\n\n"
            f"### Verified Source Citation\n{citations_text}"
        )
