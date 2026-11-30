from typing import Dict, Any, List, Optional
import pymongo
from pymongo import MongoClient
from ..config import settings
from ..models.schemas import DocumentMetadata, ClauseModel, FeatureModel

class MongoDBStorage:
    """
    Manages MongoDB persistence for raw document metadata,
    extracted clauses, and technical features.
    Provides in-memory fallback if MongoDB is unreachable.
    """

    def __init__(self):
        self.client = None
        self.db = None
        self._memory_docs: Dict[str, Dict[str, Any]] = {}
        self._memory_clauses: Dict[str, List[Dict[str, Any]]] = {}
        self._memory_features: Dict[str, List[Dict[str, Any]]] = {}
        self._connect()

    def _connect(self):
        try:
            self.client = MongoClient(settings.MONGODB_URI, serverSelectionTimeoutMS=2000)
            self.client.admin.command("ping")
            self.db = self.client[settings.MONGODB_DB_NAME]
            # Ensure indexes
            self.db["documents"].create_index("id", unique=True)
            self.db["clauses"].create_index([("document_id", 1), ("clause_number", 1)])
            self.db["features"].create_index([("document_id", 1), ("category", 1)])
        except Exception:
            self.client = None
            self.db = None

    def is_connected(self) -> bool:
        if not self.client:
            self._connect()
        return self.client is not None

    def save_document(self, metadata: DocumentMetadata) -> bool:
        doc_dict = metadata.model_dump()
        self._memory_docs[metadata.id] = doc_dict

        if self.is_connected() and self.db is not None:
            try:
                self.db["documents"].replace_one({"id": metadata.id}, doc_dict, upsert=True)
                return True
            except Exception:
                pass
        return True

    def get_document(self, document_id: str) -> Optional[Dict[str, Any]]:
        if self.is_connected() and self.db is not None:
            try:
                res = self.db["documents"].find_one({"id": document_id}, {"_id": 0})
                if res:
                    return res
            except Exception:
                pass
        return self._memory_docs.get(document_id)

    def list_documents(self) -> List[Dict[str, Any]]:
        if self.is_connected() and self.db is not None:
            try:
                cursor = self.db["documents"].find({}, {"_id": 0}).sort("created_at", -1)
                docs = list(cursor)
                if docs:
                    return docs
            except Exception:
                pass
        return list(self._memory_docs.values())

    def save_clauses(self, document_id: str, clauses: List[ClauseModel]):
        clause_dicts = [c.model_dump() for c in clauses]
        if self.is_connected() and self.db is not None:
            try:
                self.db["clauses"].delete_many({"document_id": document_id})
                if clause_dicts:
                    self.db["clauses"].insert_many(clause_dicts)
                return
            except Exception:
                pass
        self._memory_clauses[document_id] = clause_dicts

    def get_clauses(self, document_id: str) -> List[Dict[str, Any]]:
        if self.is_connected() and self.db is not None:
            try:
                cursor = self.db["clauses"].find({"document_id": document_id}, {"_id": 0})
                res = list(cursor)
                if res:
                    return res
            except Exception:
                pass
        return self._memory_clauses.get(document_id, [])

    def save_features(self, document_id: str, features: List[FeatureModel]):
        feature_dicts = [f.model_dump() for f in features]
        if self.is_connected() and self.db is not None:
            try:
                self.db["features"].delete_many({"document_id": document_id})
                if feature_dicts:
                    self.db["features"].insert_many(feature_dicts)
                return
            except Exception:
                pass
        self._memory_features[document_id] = feature_dicts

    def get_features(self, document_id: str) -> List[Dict[str, Any]]:
        if self.is_connected() and self.db is not None:
            try:
                cursor = self.db["features"].find({"document_id": document_id}, {"_id": 0})
                res = list(cursor)
                if res:
                    return res
            except Exception:
                pass
        return self._memory_features.get(document_id, [])
