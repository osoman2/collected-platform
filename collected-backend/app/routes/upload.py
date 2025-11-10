"""
File upload API routes
"""
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Depends
from fastapi.responses import FileResponse
from typing import List
from motor.motor_asyncio import AsyncIOMotorDatabase
import os

from app.database.mongodb import get_db
from app.database.schemas import UploadResponse, ErrorResponse
from app.services.database_service import DatabaseService
from app.utils.file_handler import FileHandler
from app.config import settings


router = APIRouter()


@router.post("/upload", response_model=UploadResponse)
async def upload_files(
    files: List[UploadFile] = File(...),
    client_id: str = Form(...),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """
    Upload files (max 5, 10MB each)
    
    - **files**: List of files to upload
    - **client_id**: Client identifier
    """
    try:
        # Validate number of files
        if len(files) > settings.max_files_per_upload:
            raise HTTPException(
                status_code=400,
                detail=f"Maximum {settings.max_files_per_upload} files allowed"
            )
        
        if not client_id:
            raise HTTPException(status_code=400, detail="client_id is required")
        
        # Initialize database service
        db_service = DatabaseService(db)
        
        uploaded_files = []
        
        for file in files:
            # Save file
            file_data = await FileHandler.save_file(file, client_id)
            
            # Save metadata to database
            await db_service.save_document({
                "document_id": file_data["document_id"],
                "client_id": client_id,
                "original_name": file_data["original_name"],
                "file_name": file_data["file_name"],
                "file_path": file_data["file_path"],
                "file_size": file_data["file_size"],
                "file_type": file_data["file_type"],
            })
            
            uploaded_files.append({
                "document_id": file_data["document_id"],
                "original_name": file_data["original_name"],
                "file_path": file_data["file_path"],
            })
        
        return UploadResponse(
            success=True,
            files=uploaded_files
        )
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/documents/{client_id}")
async def get_client_documents(
    client_id: str,
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Get all documents for a client"""
    try:
        db_service = DatabaseService(db)
        documents = await db_service.get_documents_by_client_id(client_id)
        
        return {
            "success": True,
            "documents": documents
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/documents/view/{document_id}")
async def view_document(
    document_id: str,
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """View/download a document"""
    try:
        db_service = DatabaseService(db)

        # Get document metadata
        document = await db_service.get_document_by_id(document_id)
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")

        file_path = document["file_path"]

        # Check if file exists
        if not os.path.exists(file_path):
            raise HTTPException(status_code=404, detail="File not found on server")

        # Return file
        return FileResponse(
            path=file_path,
            filename=document["original_name"],
            media_type=document["file_type"]
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/documents/{document_id}")
async def delete_document(
    document_id: str,
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Delete a document"""
    try:
        db_service = DatabaseService(db)

        # Get document to get file path
        document = await db_service.get_document_by_id(document_id)
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")

        # Delete file from filesystem
        FileHandler.delete_file(document["file_path"])

        # Delete from database
        await db_service.delete_document(document_id)

        return {
            "success": True,
            "message": "Document deleted successfully"
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

