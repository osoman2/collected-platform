"""
MongoDB connection and database management
"""
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from typing import Optional
from app.config import settings


class MongoDB:
    """MongoDB connection manager"""
    
    client: Optional[AsyncIOMotorClient] = None
    db: Optional[AsyncIOMotorDatabase] = None
    
    @classmethod
    async def connect(cls):
        """Connect to MongoDB"""
        try:
            cls.client = AsyncIOMotorClient(settings.mongodb_uri)
            cls.db = cls.client.get_default_database()
            
            # Test connection
            await cls.client.admin.command('ping')
            print(f"✅ Connected to MongoDB: {cls.db.name}")
            
            # Create indexes
            await cls.create_indexes()
            
        except Exception as e:
            print(f"❌ Failed to connect to MongoDB: {e}")
            raise
    
    @classmethod
    async def disconnect(cls):
        """Disconnect from MongoDB"""
        if cls.client:
            cls.client.close()
            print("✅ Disconnected from MongoDB")
    
    @classmethod
    async def create_indexes(cls):
        """Create database indexes for better performance"""
        if cls.db is None:
            return
        
        # Users
        await cls.db.users.create_index("client_id", unique=True)
        
        # Documents
        await cls.db.documents.create_index("client_id")
        await cls.db.documents.create_index("document_id", unique=True)
        
        # Conversations
        await cls.db.conversations.create_index("client_id")
        await cls.db.conversations.create_index("conversation_id", unique=True)
        
        # Chat Messages
        await cls.db.chat_messages.create_index("conversation_id")
        await cls.db.chat_messages.create_index("client_id")
        await cls.db.chat_messages.create_index([("created_at", -1)])
        
        # Analyses
        await cls.db.analyses.create_index("client_id")
        await cls.db.analyses.create_index("analysis_id", unique=True)
        
        print("✅ MongoDB indexes created")
    
    @classmethod
    def get_database(cls) -> AsyncIOMotorDatabase:
        """Get database instance"""
        if cls.db is None:
            raise Exception("Database not connected. Call connect() first.")
        return cls.db


# Global database instance
mongodb = MongoDB()


async def get_db() -> AsyncIOMotorDatabase:
    """Dependency for FastAPI routes"""
    return mongodb.get_database()

