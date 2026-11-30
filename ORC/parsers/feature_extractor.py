import re
from typing import List, Dict, Any, Optional
from ..models.schemas import FeatureModel, ClauseModel

class FeatureExtractor:
    """
    Extracts technical parameters, limits, tolerances, products, materials,
    processes, and dates/deadlines from clauses and document text.
    """

    def __init__(self):
        # Patterns for numeric values + technical units
        self.tech_value_pattern = re.compile(
            r"(\b[0-9]+(?:\.[0-9]+)?(?:\s*(?:to|-)\s*[0-9]+(?:\.[0-9]+)?)?)\s*(mm|cm|m|km|MPa|N/mm2|kN|kg|g|mg|kg/m3|%|°C|deg|hrs|hours|days|seconds|litres|L|ml|V|A|W|kW|Hz)\b",
            re.IGNORECASE
        )

        # Tolerances (e.g. ±2%, +5/-2 mm)
        self.tolerance_pattern = re.compile(
            r"(?:±|\+\/-|\bplus or minus\b)\s*([0-9]+(?:\.[0-9]+)?(?:\s*%|\s*mm|\s*kg)?)\b",
            re.IGNORECASE
        )

        # Requirement keywords
        self.requirement_pattern = re.compile(
            r"\b(shall not exceed|shall be at least|shall be not less than|minimum|maximum|mandatory|required|shall conform to)\b\s*([^\.;\n]{5,100})",
            re.IGNORECASE
        )

        # Dates & deadlines
        self.date_pattern = re.compile(
            r"\b([0-9]{1,2}[-\/][0-9]{1,2}[-\/][0-9]{2,4}|(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+[0-9]{1,2},?\s+[0-9]{4}|(?:within|before|by)\s+[0-9]{1,3}\s+(?:days|hours|months))\b",
            re.IGNORECASE
        )

    def extract_features_from_clauses(self, document_id: str, clauses: List[ClauseModel]) -> List[FeatureModel]:
        features: List[FeatureModel] = []
        feat_counter = 1

        for clause in clauses:
            text = clause.text
            page_num = clause.page_number
            c_num = clause.clause_number

            # 1. Technical values with units
            for m in self.tech_value_pattern.finditer(text):
                val = m.group(1).strip()
                unit = m.group(2).strip()
                features.append(FeatureModel(
                    id=f"{document_id}_f{feat_counter}",
                    document_id=document_id,
                    category="technical_value",
                    name=f"Technical Spec in Clause {c_num}",
                    value=val,
                    unit=unit,
                    source_clause=c_num,
                    page_number=page_num,
                    confidence=0.92
                ))
                feat_counter += 1

            # 2. Tolerances
            for m in self.tolerance_pattern.finditer(text):
                val = m.group(1).strip()
                features.append(FeatureModel(
                    id=f"{document_id}_f{feat_counter}",
                    document_id=document_id,
                    category="tolerance",
                    name=f"Tolerance in Clause {c_num}",
                    value=f"± {val}",
                    unit=None,
                    source_clause=c_num,
                    page_number=page_num,
                    confidence=0.90
                ))
                feat_counter += 1

            # 3. Specific requirements / limits
            for m in self.requirement_pattern.finditer(text):
                req_type = m.group(1).strip()
                req_desc = m.group(2).strip()
                features.append(FeatureModel(
                    id=f"{document_id}_f{feat_counter}",
                    document_id=document_id,
                    category="technical_value",
                    name=req_type.capitalize(),
                    value=req_desc,
                    unit=None,
                    source_clause=c_num,
                    page_number=page_num,
                    confidence=0.88
                ))
                feat_counter += 1

            # 4. Dates / deadlines
            for m in self.date_pattern.finditer(text):
                date_val = m.group(1).strip()
                features.append(FeatureModel(
                    id=f"{document_id}_f{feat_counter}",
                    document_id=document_id,
                    category="deadline",
                    name=f"Timeline / Date in Clause {c_num}",
                    value=date_val,
                    unit=None,
                    source_clause=c_num,
                    page_number=page_num,
                    confidence=0.94
                ))
                feat_counter += 1

        return features

def _extract_dates(text: str) -> List[str]:
    """Utility helper for extracting statutory date patterns from text."""
    fe = FeatureExtractor()
    return [m.group(1).strip() for m in fe.date_pattern.finditer(text)]
