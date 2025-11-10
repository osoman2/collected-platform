"""
Configuration management for the FastAPI backend
"""
from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    """Application settings loaded from environment variables"""
    
    # API Keys
    openai_api_key: str
    groq_api_key: Optional[str] = None
    
    # MongoDB
    mongodb_uri: str = "mongodb://localhost:27017/collected_capital"
    
    # File Storage
    upload_dir: str = "./uploads"
    max_file_size: int = 10485760  # 10MB
    max_files_per_upload: int = 5
    
    # Token Limits
    max_document_tokens: int = 100000
    max_chat_tokens: int = 8000
    
    # CORS
    frontend_url: str = "http://localhost:3000"
    
    # Server
    host: str = "0.0.0.0"
    port: int = 8000
    environment: str = "development"
    
    # AI Models
    openai_model: str = "gpt-5-nano"  # GPT-4 Omni (latest with vision)
    groq_model: str = "meta-llama/llama-4-maverick-17b-128e-instruct"
    
    class Config:
        env_file = ".env"
        case_sensitive = False


# Global settings instance
settings = Settings()

