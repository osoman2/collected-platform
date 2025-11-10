"""
Initialize demo users in MongoDB
"""
import asyncio
import sys
from pathlib import Path

# Add parent directory to path
sys.path.append(str(Path(__file__).parent.parent))

from motor.motor_asyncio import AsyncIOMotorClient
from app.config import settings
from datetime import datetime


async def init_users():
    """Create demo users"""
    print("🚀 Initializing demo users...")
    
    # Connect to MongoDB
    client = AsyncIOMotorClient(settings.mongodb_uri)
    db = client.get_default_database()
    
    try:
        # Check if users already exist
        existing_advisor = await db.users.find_one({"email": "asesora@collected.capital"})
        existing_client = await db.users.find_one({"email": "cliente@trace.com"})
        
        if existing_advisor and existing_client:
            print("✅ Demo users already exist!")
            return
        
        # Create advisor user
        if not existing_advisor:
            advisor = {
                "client_id": "advisor-001",
                "name": "María García",
                "email": "asesora@collected.capital",
                "role": "advisor",
                "company": "Collected Capital",
                "password": "demo1234",  # In production, hash this!
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow(),
            }
            await db.users.insert_one(advisor)
            print("✅ Created advisor user: asesora@collected.capital")
        
        # Create client user
        if not existing_client:
            client_user = {
                "client_id": "client-001",
                "name": "Juan Pérez",
                "email": "cliente@trace.com",
                "role": "client",
                "company": "TRACE PERÚ S.A.C.",
                "password": "demo1234",  # In production, hash this!
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow(),
            }
            await db.users.insert_one(client_user)
            print("✅ Created client user: cliente@trace.com")
        
        print("\n✅ Demo users initialized successfully!")
        print("\nCredentials:")
        print("  Advisor: asesora@collected.capital / demo1234")
        print("  Client:  cliente@trace.com / demo1234")
        
    except Exception as e:
        print(f"❌ Error: {e}")
    finally:
        client.close()


if __name__ == "__main__":
    asyncio.run(init_users())

