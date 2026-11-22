import re
from typing import List, Dict, Any, Optional
from ..models.schemas import GroundedAnswer, CitationModel
from .ollama_client import OllamaClient
from .gemini_fallback import GeminiFallbackClient
from ..retrieval.citation_engine import CitationEngine

class LLMOrchestrator:
    """
    Multi-Agent LLM Orchestrator:
    Routes queries to Explainer, Requirements/Deadline, or Action-Planner agents,
    grounds responses in retrieved evidence with exact citations, and manages Gemini fallback.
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

        # Build specialized system prompt per agent mode
        if agent_mode == "explainer":
            system_prompt = (
                "You are an expert Document Intelligence Explainer Agent. "
                "Your role is to translate complex technical standard clauses, legal terms, or administrative notices "
                "into plain, accessible language without losing accuracy. "
                "Every statement MUST be strictly grounded in the provided Evidence. "
                "Always cite the relevant Clause Number and Page Number from the evidence."
            )
        elif agent_mode == "requirements_deadline":
            system_prompt = (
                "You are a Technical Requirements and Deadline Verification Agent. "
                "Your role is to extract exact numerical tolerances, mandatory limits, standards conformance, "
                "deadlines, and consequences. "
                "Be strictly factual, precise, and quote the exact values and clause numbers."
            )
        elif agent_mode == "action_planner":
            system_prompt = (
                "You are an Action Planning Agent. "
                "Your role is to synthesize the document requirements into a clear, actionable numbered checklist "
                "of concrete next steps the user must take. "
                "Highlight any deadlines, appeal steps, or required documentation grounded in the evidence."
            )
        else:
            system_prompt = (
                "You are an advanced Document Intelligence AI Assistant. "
                "Answer the user query accurately and concisely using ONLY the provided Source Evidence. "
                "Cite clause numbers and page numbers where applicable."
            )

        user_prompt = (
            f"USER QUESTION:\n{question}\n\n"
            f"{evidence_text}\n\n"
            f"INSTRUCTION: Provide a direct, grounded answer. Include clause and page references from the evidence above."
        )

        # 1. Try local Ollama with existing Drive E model
        ollama_res = self.ollama.generate(
            prompt=user_prompt,
            system_prompt=system_prompt,
            temperature=0.2
        )

        if ollama_res["success"] and ollama_res["response"].strip():
            return GroundedAnswer(
                answer=ollama_res["response"].strip(),
                citations=citations,
                agent_used=agent_mode,
                model_name=ollama_res["model"],
                fallback_used=False,
                confidence=0.95
            )

        # 2. Try Gemini fallback if Ollama was unreachable or empty
        if self.gemini.is_configured():
            gemini_res = self.gemini.generate(
                prompt=user_prompt,
                system_instruction=system_prompt,
                temperature=0.2
            )
            if gemini_res["success"] and gemini_res["response"].strip():
                return GroundedAnswer(
                    answer=gemini_res["response"].strip(),
                    citations=citations,
                    agent_used=agent_mode,
                    model_name=gemini_res["model"],
                    fallback_used=True,
                    confidence=0.92
                )

        # 3. Rule-based extraction fallback if LLMs unavailable
        fallback_answer = self._generate_rule_based_answer(question, citations, agent_mode)
        return GroundedAnswer(
            answer=fallback_answer,
            citations=citations,
            agent_used=agent_mode,
            model_name="rule_based_fallback",
            fallback_used=True,
            confidence=0.80
        )

    def _generate_rule_based_answer(
        self,
        question: str,
        citations: List[CitationModel],
        agent_mode: str
    ) -> str:
        if not citations:
            return "No matching clauses or evidence found in the indexed documents for this query."

        top_citation = citations[0]
        c_ref = f"Clause {top_citation.clause_number}" if top_citation.clause_number else "Section"
        p_ref = f"Page {top_citation.page_number}"

        if agent_mode == "action_planner":
            lines = [
                f"Action checklist based on {top_citation.document_title} ({c_ref}, {p_ref}):",
                f"1. Review the requirement: \"{top_citation.source_text}\"",
                f"2. Verify compliance against standard {top_citation.standard_or_doc_num or 'requirements'}.",
                "3. Ensure all relevant documentation and verification forms are filed before deadline."
            ]
            return "\n".join(lines)
        elif agent_mode == "requirements_deadline":
            return (
                f"According to {top_citation.document_title} ({c_ref}, {p_ref}):\n"
                f"Requirement: \"{top_citation.source_text}\""
            )
        else:
            return (
                f"Based on {top_citation.document_title} ({c_ref}, {p_ref}):\n"
                f"\"{top_citation.source_text}\""
            )
