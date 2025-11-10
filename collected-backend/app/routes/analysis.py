"""
Financial analysis API routes
"""
from fastapi import APIRouter, HTTPException, Depends
from motor.motor_asyncio import AsyncIOMotorDatabase
from pydantic import BaseModel
from typing import Optional
import uuid

from app.database.mongodb import get_db
from app.database.schemas import AnalysisRequest, AnalysisResponse, ErrorResponse
from app.services.analysis_service import AnalysisService
from app.services.database_service import DatabaseService


router = APIRouter()


class AnalyzeExistingDocumentRequest(BaseModel):
    """Request to analyze an existing document"""
    document_id: str
    client_id: str
    analysis_type: str = "advisor_report"
    period: Optional[str] = None


@router.post("/analysis", response_model=AnalysisResponse)
async def create_analysis(
    request: AnalysisRequest,
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """
    Perform financial analysis on documents
    
    - **document_paths**: List of document paths to analyze
    - **client_id**: Client identifier
    - **analysis_type**: Type of analysis (comprehensive, financial, comparative, trends)
    - **provider**: AI provider (only openai supported for multimodal)
    """
    try:
        # Validate
        if not request.document_paths or len(request.document_paths) == 0:
            raise HTTPException(
                status_code=400,
                detail="At least one document path is required"
            )
        
        if request.provider != "openai":
            raise HTTPException(
                status_code=400,
                detail="Multimodal analysis only supported with OpenAI provider"
            )
        
        # Initialize services
        analysis_service = AnalysisService(request.provider)
        db_service = DatabaseService(db)
        
        # Perform analysis
        result = await analysis_service.analyze_documents(
            document_paths=request.document_paths,
            client_id=request.client_id,
            analysis_type=request.analysis_type,
            period=request.period,
        )
        
        # Generate analysis ID
        analysis_id = str(uuid.uuid4())

        # Use extracted period from document if not provided manually
        period_to_save = request.period or result["result"].get("period")

        # Save to database
        await db_service.save_analysis({
            "analysis_id": analysis_id,
            "client_id": request.client_id,
            "document_paths": request.document_paths,
            "analysis_type": request.analysis_type,
            "period": period_to_save,
            "result": result["result"],
            "tokens_used": result["tokens_used"],
            "model": result["model"],
            "provider": result["provider"],
        })
        
        return AnalysisResponse(
            success=True,
            analysis_id=analysis_id,
            analysis=result["result"],
            tokens_used=result["tokens_used"],
            model=result["model"],
        )
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"Analysis error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/analysis/{analysis_id}")
async def get_analysis(
    analysis_id: str,
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Get analysis by ID"""
    try:
        db_service = DatabaseService(db)
        analysis = await db_service.get_analysis_by_id(analysis_id)
        
        if not analysis:
            raise HTTPException(status_code=404, detail="Analysis not found")
        
        return {
            "success": True,
            "analysis": analysis
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/analysis/client/{client_id}")
async def get_client_analyses(
    client_id: str,
    limit: int = 20,
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Get all analyses for a client"""
    try:
        db_service = DatabaseService(db)
        analyses = await db_service.get_analyses_by_client_id(client_id, limit)
        
        return {
            "success": True,
            "analyses": analyses
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/analysis/{analysis_id}")
async def delete_analysis(
    analysis_id: str,
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Delete an analysis"""
    try:
        db_service = DatabaseService(db)

        # Check if exists
        analysis = await db_service.get_analysis_by_id(analysis_id)
        if not analysis:
            raise HTTPException(status_code=404, detail="Analysis not found")

        # Delete
        await db_service.delete_analysis(analysis_id)

        return {
            "success": True,
            "message": "Analysis deleted successfully"
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/analysis/from-document", response_model=AnalysisResponse)
async def analyze_existing_document(
    request: AnalyzeExistingDocumentRequest,
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """
    Analyze an existing document without re-uploading

    - **document_id**: ID of the document to analyze
    - **client_id**: Client identifier
    - **analysis_type**: Type of analysis (default: advisor_report)
    - **period**: Period in YYYY-MM format (optional)
    """
    try:
        db_service = DatabaseService(db)

        # Get document from database
        document = await db_service.get_document_by_id(request.document_id)
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")

        # Verify document belongs to client
        if document["client_id"] != request.client_id:
            raise HTTPException(
                status_code=403,
                detail="Document does not belong to this client"
            )

        # Initialize analysis service
        analysis_service = AnalysisService("openai")

        # Perform analysis
        result = await analysis_service.analyze_documents(
            document_paths=[document["file_path"]],
            client_id=request.client_id,
            analysis_type=request.analysis_type,
            period=request.period,
        )

        # Generate analysis ID
        analysis_id = str(uuid.uuid4())

        # Use extracted period from document if not provided manually
        period_to_save = request.period or result["result"].get("period")

        # Save to database
        await db_service.save_analysis({
            "analysis_id": analysis_id,
            "client_id": request.client_id,
            "document_paths": [document["file_path"]],
            "analysis_type": request.analysis_type,
            "period": period_to_save,
            "result": result["result"],
            "tokens_used": result["tokens_used"],
            "model": result["model"],
            "provider": result["provider"],
        })

        return AnalysisResponse(
            success=True,
            analysis_id=analysis_id,
            analysis=result["result"],
            tokens_used=result["tokens_used"],
            model=result["model"],
        )

    except HTTPException:
        raise
    except Exception as e:
        print(f"Error analyzing existing document: {e}")
        raise HTTPException(status_code=500, detail=str(e))

