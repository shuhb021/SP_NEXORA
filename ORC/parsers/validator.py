from typing import List, Dict, Any
from ..models.schemas import ClauseModel, FeatureModel, QualityReport

class ExtractionValidator:
    """
    Deterministic Quality Control Gate as specified in Section 7 of prompt.md.
    Evaluates extraction completeness, clause count, numeric consistency,
    and determines whether local extraction succeeded or fallback is required.
    """

    def validate(self, clauses: List[ClauseModel], features: List[FeatureModel], total_pages: int) -> QualityReport:
        warnings: List[str] = []
        missing_fields: List[str] = []
        fallback_recommended = False

        total_clauses = len(clauses)
        total_features = len(features)

        # 1. Page coverage check
        if total_pages > 0 and total_clauses == 0:
            missing_fields.append("clauses")
            warnings.append(f"Document has {total_pages} pages but 0 clauses were extracted.")
            fallback_recommended = True

        # Check if clauses are too sparse for a large document
        if total_pages > 5 and total_clauses < 3:
            warnings.append(f"Sparse extraction: only {total_clauses} clauses found across {total_pages} pages.")
            fallback_recommended = True

        # 2. Check for empty text in clauses
        empty_clauses = [c for c in clauses if not c.text.strip()]
        if empty_clauses:
            warnings.append(f"{len(empty_clauses)} clauses contain empty text.")

        # 3. Numeric consistency on technical values
        invalid_tech_vals = 0
        for f in features:
            if f.category == "technical_value" and f.unit:
                # Value should have some digits
                if not any(char.isdigit() for char in f.value):
                    invalid_tech_vals += 1

        if invalid_tech_vals > 0:
            warnings.append(f"{invalid_tech_vals} technical values flagged with non-numeric content.")

        # Calculate confidence score based on extraction depth and warnings
        base_score = 0.95
        if not clauses:
            base_score = 0.10
        elif warnings:
            base_score = max(0.40, base_score - (len(warnings) * 0.15))

        passed = total_clauses > 0 and base_score >= 0.65

        return QualityReport(
            passed=passed,
            total_clauses=total_clauses,
            total_features=total_features,
            confidence_score=round(base_score, 2),
            missing_fields=missing_fields,
            warnings=warnings,
            fallback_recommended=fallback_recommended or not passed
        )
