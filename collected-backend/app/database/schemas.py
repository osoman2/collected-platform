"""
Pydantic models for MongoDB documents and API requests/responses
"""
from pydantic import BaseModel, Field, ConfigDict, field_validator
from pydantic.json_schema import JsonSchemaValue
from pydantic_core import core_schema
from typing import Optional, List, Dict, Any, Literal, Annotated
from datetime import datetime
from bson import ObjectId


class PyObjectId(str):
    """Custom ObjectId type for Pydantic v2"""

    @classmethod
    def __get_pydantic_core_schema__(
        cls,
        _source_type: Any,
        _handler: Any,
    ) -> core_schema.CoreSchema:
        return core_schema.union_schema([
            core_schema.is_instance_schema(ObjectId),
            core_schema.chain_schema([
                core_schema.str_schema(),
                core_schema.no_info_plain_validator_function(cls.validate),
            ])
        ], serialization=core_schema.plain_serializer_function_ser_schema(
            lambda x: str(x)
        ))

    @classmethod
    def validate(cls, v):
        if isinstance(v, ObjectId):
            return v
        if isinstance(v, str):
            if ObjectId.is_valid(v):
                return ObjectId(v)
        raise ValueError("Invalid ObjectId")

    @classmethod
    def __get_pydantic_json_schema__(
        cls, _core_schema: core_schema.CoreSchema, handler: Any
    ) -> JsonSchemaValue:
        return {"type": "string"}


# ==================== USER ====================

class User(BaseModel):
    """User/Client model"""
    model_config = ConfigDict(
        populate_by_name=True,
        arbitrary_types_allowed=True,
        json_encoders={ObjectId: str}
    )

    id: Optional[PyObjectId] = Field(alias="_id", default=None)
    client_id: str
    name: str
    email: str
    role: Literal["advisor", "client"]
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


# ==================== DOCUMENT ====================

class Document(BaseModel):
    """Uploaded document model"""
    model_config = ConfigDict(
        populate_by_name=True,
        arbitrary_types_allowed=True,
        json_encoders={ObjectId: str}
    )

    id: Optional[PyObjectId] = Field(alias="_id", default=None)
    document_id: str
    client_id: str
    original_name: str
    file_name: str
    file_path: str
    file_size: int
    file_type: str
    uploaded_at: datetime = Field(default_factory=datetime.utcnow)
    metadata: Optional[Dict[str, Any]] = None


# ==================== CONVERSATION ====================

class Conversation(BaseModel):
    """Conversation model"""
    model_config = ConfigDict(
        populate_by_name=True,
        arbitrary_types_allowed=True,
        json_encoders={ObjectId: str}
    )

    id: Optional[PyObjectId] = Field(alias="_id", default=None)
    conversation_id: str
    client_id: str
    title: Optional[str] = None
    message_count: int = 0
    last_message_at: datetime = Field(default_factory=datetime.utcnow)
    created_at: datetime = Field(default_factory=datetime.utcnow)


# ==================== CHAT MESSAGE ====================

class ChatMessage(BaseModel):
    """Chat message model"""
    model_config = ConfigDict(
        populate_by_name=True,
        arbitrary_types_allowed=True,
        json_encoders={ObjectId: str}
    )

    id: Optional[PyObjectId] = Field(alias="_id", default=None)
    client_id: str
    conversation_id: str
    role: Literal["user", "assistant", "system"]
    content: str
    document_paths: Optional[List[str]] = None
    tokens_used: Optional[int] = None
    model: Optional[str] = None
    provider: Optional[Literal["openai", "groq"]] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)


# ==================== ANALYSIS ====================

class AnalysisResult(BaseModel):
    """Analysis result structure"""
    summary: str
    period: Optional[str] = None  # Extracted period from document (YYYY-MM format)
    key_metrics: Dict[str, Any] = Field(default_factory=dict)  # For comprehensive analysis (strings)
    kpis: Dict[str, Any] = Field(default_factory=dict)  # For advisor_report analysis (numbers)
    insights: List[str] = Field(default_factory=list)
    recommendations: List[str] = Field(default_factory=list)
    risks: List[str] = Field(default_factory=list)
    opportunities: List[str] = Field(default_factory=list)


class Analysis(BaseModel):
    """Financial analysis model"""
    model_config = ConfigDict(
        populate_by_name=True,
        arbitrary_types_allowed=True,
        json_encoders={ObjectId: str}
    )

    id: Optional[PyObjectId] = Field(alias="_id", default=None)
    analysis_id: str
    client_id: str
    document_paths: List[str]
    analysis_type: Literal["comprehensive", "financial", "comparative", "trends", "advisor_report"]
    result: AnalysisResult
    tokens_used: int
    model: str
    provider: Literal["openai", "groq"]
    created_at: datetime = Field(default_factory=datetime.utcnow)


# ==================== API REQUEST/RESPONSE MODELS ====================

class ChatRequest(BaseModel):
    """Chat API request"""
    message: str
    client_id: str
    conversation_id: Optional[str] = None
    document_paths: Optional[List[str]] = None
    provider: Literal["openai", "groq"] = "openai"
    model: Optional[str] = None


class ChatResponse(BaseModel):
    """Chat API response"""
    success: bool
    response: str
    conversation_id: str
    tokens_used: int
    model: str


class AnalysisRequest(BaseModel):
    """Analysis API request"""
    document_paths: List[str]
    client_id: str
    analysis_type: Literal["comprehensive", "financial", "comparative", "trends", "advisor_report"] = "comprehensive"
    provider: Literal["openai", "groq"] = "openai"
    period: Optional[str] = None  # Format: "YYYY-MM" (e.g., "2025-01")


class AnalysisResponse(BaseModel):
    """Analysis API response"""
    success: bool
    analysis_id: str
    analysis: AnalysisResult
    tokens_used: int
    model: str


class UploadResponse(BaseModel):
    """Upload API response"""
    success: bool
    files: List[Dict[str, str]]


class ErrorResponse(BaseModel):
    """Error response"""
    error: str
    code: Optional[str] = None

