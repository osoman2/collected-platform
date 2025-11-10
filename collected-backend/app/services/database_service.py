"""
Database service for MongoDB operations
"""
from typing import List, Optional, Dict
from datetime import datetime
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.database.schemas import (
    User, Document, Conversation, ChatMessage, Analysis
)


class DatabaseService:
    """MongoDB operations service"""

    def __init__(self, db: AsyncIOMotorDatabase):
        """Initialize with database instance"""
        self.db = db

    @staticmethod
    def _convert_objectid(doc: Optional[Dict]) -> Optional[Dict]:
        """Convert MongoDB ObjectId to string"""
        if doc and "_id" in doc:
            doc["_id"] = str(doc["_id"])
        return doc

    @staticmethod
    def _convert_objectid_list(docs: List[Dict]) -> List[Dict]:
        """Convert MongoDB ObjectId to string for list of documents"""
        for doc in docs:
            if "_id" in doc:
                doc["_id"] = str(doc["_id"])
        return docs

    # ==================== USERS ====================
    
    async def create_user(self, user_data: Dict) -> str:
        """Create a new user"""
        user_data["created_at"] = datetime.utcnow()
        user_data["updated_at"] = datetime.utcnow()
        
        result = await self.db.users.insert_one(user_data)
        return str(result.inserted_id)
    
    async def get_user_by_client_id(self, client_id: str) -> Optional[Dict]:
        """Get user by client ID"""
        user = await self.db.users.find_one({"client_id": client_id})
        return self._convert_objectid(user)

    async def get_user_by_email(self, email: str) -> Optional[Dict]:
        """Get user by email"""
        user = await self.db.users.find_one({"email": email})
        return self._convert_objectid(user)

    async def get_all_clients(self, limit: int = 100) -> List[Dict]:
        """Get all users with role 'client'"""
        cursor = self.db.users.find({"role": "client"})
        cursor.sort("created_at", -1).limit(limit)
        clients = await cursor.to_list(length=limit)
        return self._convert_objectid_list(clients)

    # ==================== DOCUMENTS ====================
    
    async def save_document(self, doc_data: Dict) -> str:
        """Save document metadata"""
        doc_data["uploaded_at"] = datetime.utcnow()
        
        result = await self.db.documents.insert_one(doc_data)
        return str(result.inserted_id)
    
    async def get_documents_by_client_id(self, client_id: str) -> List[Dict]:
        """Get all documents for a client"""
        cursor = self.db.documents.find({"client_id": client_id})
        cursor.sort("uploaded_at", -1)
        documents = await cursor.to_list(length=100)
        return self._convert_objectid_list(documents)

    async def get_document_by_id(self, document_id: str) -> Optional[Dict]:
        """Get document by ID"""
        doc = await self.db.documents.find_one({"document_id": document_id})
        return self._convert_objectid(doc)
    
    async def delete_document(self, document_id: str) -> bool:
        """Delete document"""
        result = await self.db.documents.delete_one({"document_id": document_id})
        return result.deleted_count > 0
    
    # ==================== CONVERSATIONS ====================
    
    async def create_conversation(self, conversation_data: Dict) -> str:
        """Create a new conversation"""
        conversation_data["message_count"] = 0
        conversation_data["last_message_at"] = datetime.utcnow()
        conversation_data["created_at"] = datetime.utcnow()
        
        result = await self.db.conversations.insert_one(conversation_data)
        return str(result.inserted_id)
    
    async def get_conversation(self, conversation_id: str) -> Optional[Dict]:
        """Get conversation by ID"""
        conv = await self.db.conversations.find_one({"conversation_id": conversation_id})
        return self._convert_objectid(conv)

    async def get_conversations_by_client_id(
        self, client_id: str, limit: int = 20
    ) -> List[Dict]:
        """Get all conversations for a client"""
        cursor = self.db.conversations.find({"client_id": client_id})
        cursor.sort("last_message_at", -1).limit(limit)
        conversations = await cursor.to_list(length=limit)
        return self._convert_objectid_list(conversations)
    
    async def update_conversation(
        self, conversation_id: str, updates: Dict
    ) -> bool:
        """Update conversation"""
        result = await self.db.conversations.update_one(
            {"conversation_id": conversation_id},
            {"$set": updates}
        )
        return result.modified_count > 0
    
    # ==================== CHAT MESSAGES ====================
    
    async def save_chat_message(self, message_data: Dict) -> str:
        """Save chat message"""
        message_data["created_at"] = datetime.utcnow()
        
        result = await self.db.chat_messages.insert_one(message_data)
        
        # Update conversation
        message_count = await self.get_message_count(message_data["conversation_id"])
        await self.update_conversation(
            message_data["conversation_id"],
            {
                "message_count": message_count,
                "last_message_at": datetime.utcnow()
            }
        )
        
        return str(result.inserted_id)
    
    async def get_messages_by_conversation_id(
        self, conversation_id: str, limit: int = 50
    ) -> List[Dict]:
        """Get messages for a conversation"""
        cursor = self.db.chat_messages.find({"conversation_id": conversation_id})
        cursor.sort("created_at", 1).limit(limit)
        messages = await cursor.to_list(length=limit)
        return self._convert_objectid_list(messages)

    async def get_message_count(self, conversation_id: str) -> int:
        """Get message count for a conversation"""
        return await self.db.chat_messages.count_documents(
            {"conversation_id": conversation_id}
        )

    async def get_recent_messages(
        self, client_id: str, limit: int = 10
    ) -> List[Dict]:
        """Get recent messages for a client"""
        cursor = self.db.chat_messages.find({"client_id": client_id})
        cursor.sort("created_at", -1).limit(limit)
        messages = await cursor.to_list(length=limit)
        return self._convert_objectid_list(messages)
    
    # ==================== ANALYSES ====================
    
    async def save_analysis(self, analysis_data: Dict) -> str:
        """Save analysis result"""
        analysis_data["created_at"] = datetime.utcnow()
        
        result = await self.db.analyses.insert_one(analysis_data)
        return str(result.inserted_id)
    
    async def get_analysis_by_id(self, analysis_id: str) -> Optional[Dict]:
        """Get analysis by ID"""
        analysis = await self.db.analyses.find_one({"analysis_id": analysis_id})
        return self._convert_objectid(analysis)

    async def get_analyses_by_client_id(
        self, client_id: str, limit: int = 20
    ) -> List[Dict]:
        """Get all analyses for a client"""
        cursor = self.db.analyses.find({"client_id": client_id})
        cursor.sort("created_at", -1).limit(limit)
        analyses = await cursor.to_list(length=limit)
        return self._convert_objectid_list(analyses)
    
    async def delete_analysis(self, analysis_id: str) -> bool:
        """Delete analysis"""
        result = await self.db.analyses.delete_one({"analysis_id": analysis_id})
        return result.deleted_count > 0
    
    # ==================== UTILITY ====================
    
    async def get_conversation_history(
        self, conversation_id: str, limit: int = 10
    ) -> List[Dict]:
        """Get conversation history formatted for AI"""
        messages = await self.get_messages_by_conversation_id(conversation_id, limit)
        
        return [
            {
                "role": msg["role"],
                "content": msg["content"]
            }
            for msg in messages
        ]

