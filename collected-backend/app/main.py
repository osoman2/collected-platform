"""
FastAPI Backend for Collected Capital Intelligence Portal
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import os

from app.config import settings
from app.database.mongodb import mongodb
from app.routes import chat, upload, analysis, auth


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events"""
    # Startup
    print("🚀 Starting Collected Capital Backend...")

    # Create upload directory
    os.makedirs(settings.upload_dir, exist_ok=True)
    print(f"📁 Upload directory: {settings.upload_dir}")

    # Connect to MongoDB
    await mongodb.connect()

    # Test AI models initialization
    print("\n🧪 Testing AI Models...")
    try:
        from app.services.chat_service import ChatService
        from app.services.analysis_service import AnalysisService

        # Test OpenAI
        print(f"   Testing OpenAI model: {settings.openai_model}")
        chat_service = ChatService(provider="openai")
        print(f"   ✅ OpenAI ChatService ready")

        analysis_service = AnalysisService(provider="openai")
        print(f"   ✅ OpenAI AnalysisService ready")

        # Test Groq if API key is available
        if settings.groq_api_key:
            print(f"   Testing Groq model: {settings.groq_model}")
            groq_service = ChatService(provider="groq")
            print(f"   ✅ Groq ChatService ready")

        print("✅ All AI models initialized successfully\n")
    except Exception as e:
        print(f"⚠️  Warning: AI model initialization test failed: {e}\n")

    yield

    # Shutdown
    print("👋 Shutting down...")
    await mongodb.disconnect()


# Create FastAPI app
app = FastAPI(
    title="Collected Capital API",
    description="AI-powered financial analysis with multimodal capabilities",
    version="1.0.0",
    lifespan=lifespan,
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url, "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(upload.router, prefix="/api", tags=["Upload"])
app.include_router(chat.router, prefix="/api", tags=["Chat"])
app.include_router(analysis.router, prefix="/api", tags=["Analysis"])


# Health check endpoints
@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "message": "Collected Capital API",
        "version": "1.0.0",
        "status": "running",
    }


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    try:
        # Check MongoDB connection
        db = mongodb.get_database()
        await db.command("ping")
        db_status = "connected"
    except Exception as e:
        db_status = f"error: {str(e)}"
    
    return {
        "status": "healthy",
        "environment": settings.environment,
        "database": db_status,
        "upload_dir": settings.upload_dir,
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.environment == "development",
    )

