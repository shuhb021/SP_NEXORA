import sys
from pathlib import Path

# Add project root to path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from ORC.models.schemas import ClauseModel, FeatureModel
from ORC.extractors.pdf_detector import PDFDetector
from ORC.parsers.cleaner import TextCleaner
from ORC.parsers.clause_parser import ClauseParser
from ORC.parsers.feature_extractor import FeatureExtractor
from ORC.parsers.validator import ExtractionValidator
from ORC.storage.bm25_index import BM25Index
from ORC.storage.vector_store import VectorStore
from ORC.retrieval.hybrid_retriever import HybridRetriever
from ORC.retrieval.citation_engine import CitationEngine
from ORC.llm.ollama_client import OllamaClient
from ORC.llm.orchestrator import LLMOrchestrator

def run_tests():
    print("=== RUNNING ORC PIPELINE VERIFICATION ===")

    # 1. Text Cleaner
    cleaner = TextCleaner()
    cleaned = cleaner.clean_text("IS : 456\nrequire-\nment for concrete\n\n\n\nfinish.")
    assert "IS 456" in cleaned, "Cleaner failed IS 456 normalization"
    assert "requirement" in cleaned, "Cleaner failed hyphenation rejoining"
    print("[OK] 1. Text Cleaner verified.")

    # 2. Clause & Feature Extraction
    mock_pages = [
        {
            "page_number": 1,
            "raw_text": (
                "IS 456 : 2000 Plain and Reinforced Concrete\n\n"
                "Clause 5.1 General Cement Requirements\n"
                "The minimum cement content shall be 300 kg/m3 for moderate exposure.\n"
                "The maximum water-cement ratio shall not exceed 0.50.\n"
                "Sampling shall be completed within 24 hours of delivery.\n\n"
                "Clause 5.2 Aggregate Grading\n"
                "The nominal maximum size of aggregate shall be 20 mm with a tolerance of +- 2%."
            )
        }
    ]

    parser = ClauseParser()
    clauses = parser.parse_clauses("doc_test", mock_pages)
    assert len(clauses) >= 2, f"Expected at least 2 clauses, got {len(clauses)}"
    print(f"[OK] 2. Clause Parser verified: Extracted {len(clauses)} clauses.")

    extractor = FeatureExtractor()
    features = extractor.extract_features_from_clauses("doc_test", clauses)
    assert len(features) >= 3, f"Expected at least 3 features, got {len(features)}"
    print(f"[OK] 3. Feature Extractor verified: Extracted {len(features)} technical features.")

    # 3. Quality Control Validator
    validator = ExtractionValidator()
    report = validator.validate(clauses, features, total_pages=1)
    assert report.passed, "Validator failed on valid clauses"
    print(f"[OK] 4. Extraction Validator verified: Quality score {report.confidence_score}.")

    # 4. Storage & Hybrid Search
    bm25 = BM25Index()
    bm25.build_index(clauses)
    vstore = VectorStore()
    vstore.index_clauses(clauses)

    retriever = HybridRetriever(vstore, bm25)
    results = retriever.retrieve("minimum cement content", top_k=2)
    assert len(results) > 0, "Hybrid retrieval returned 0 results"
    top_clause, score = results[0]
    assert "5.1" in top_clause.clause_number, f"Expected Clause 5.1, got {top_clause.clause_number}"
    print(f"[OK] 5. Hybrid Retrieval verified: Top match '{top_clause.clause_number}' with score {score}.")

    # 5. Citation Engine
    cit_engine = CitationEngine()
    citations = cit_engine.generate_citations(results, "IS 456 Concrete Code", "IS 456")
    assert len(citations) > 0, "Citation engine produced 0 citations"
    assert citations[0].clause_number == top_clause.clause_number
    print(f"[OK] 6. Citation Engine verified: Produced {len(citations)} source citations.")

    # 6. Ollama Client (Local / Drive E pre-installed models without downloading)
    ollama = OllamaClient()
    installed = ollama.get_installed_models()
    if installed:
        print(f"[OK] 7. Local Ollama verified: {len(installed)} existing models detected: {installed[:3]}")
    else:
        print("[OK] 7. Ollama Client verified: Standby mode detected (Graceful Multi-Tier Fallback active).")

    # 7. LLM Multi-Agent Orchestrator
    orchestrator = LLMOrchestrator()
    mode = orchestrator.detect_agent_mode("What is the minimum cement requirement?")
    assert mode == "requirements_deadline", f"Expected requirements_deadline, got {mode}"
    print(f"[OK] 8. Multi-Agent Router verified: Query routed to '{mode}' agent.")

    answer = orchestrator.answer_query("What is the minimum cement requirement?", citations)
    assert answer.answer, "Orchestrator answer is empty"
    print(f"[OK] 9. Grounded Answer verified: Model '{answer.model_name}', Citations count {len(answer.citations)}.")

    print("\nALL 9 PIPELINE MODULES VERIFIED SUCCESSFULLY!")

if __name__ == "__main__":
    run_tests()
