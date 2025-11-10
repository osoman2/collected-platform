"""
File upload and storage utilities
"""
import os
import uuid
import base64
import io
from pathlib import Path
from typing import List, Tuple
from fastapi import UploadFile, HTTPException
from PIL import Image
import fitz  # PyMuPDF

from app.config import settings


class FileHandler:
    """Handle file uploads and storage"""
    
    ALLOWED_EXTENSIONS = {
        "image": [".png", ".jpg", ".jpeg", ".gif", ".webp"],
        "document": [".pdf"],
        "spreadsheet": [".xlsx", ".xls", ".csv"],
    }
    
    ALLOWED_MIME_TYPES = {
        "image/png", "image/jpeg", "image/gif", "image/webp",
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/vnd.ms-excel",
        "text/csv",
    }
    
    @staticmethod
    def validate_file(file: UploadFile) -> Tuple[bool, str]:
        """Validate file type and size"""
        # Check file size
        if file.size and file.size > settings.max_file_size:
            return False, f"File size exceeds {settings.max_file_size / 1024 / 1024}MB limit"
        
        # Check file extension
        ext = Path(file.filename).suffix.lower()
        all_extensions = []
        for exts in FileHandler.ALLOWED_EXTENSIONS.values():
            all_extensions.extend(exts)
        
        if ext not in all_extensions:
            return False, f"File type {ext} not allowed"
        
        # Check MIME type
        if file.content_type not in FileHandler.ALLOWED_MIME_TYPES:
            return False, f"MIME type {file.content_type} not allowed"
        
        return True, "Valid"
    
    @staticmethod
    async def save_file(file: UploadFile, client_id: str) -> dict:
        """Save uploaded file and return metadata"""
        # Validate file
        is_valid, message = FileHandler.validate_file(file)
        if not is_valid:
            raise HTTPException(status_code=400, detail=message)
        
        # Generate unique document ID
        document_id = str(uuid.uuid4())
        
        # Create client directory
        client_dir = Path(settings.upload_dir) / client_id
        client_dir.mkdir(parents=True, exist_ok=True)
        
        # Generate file name
        ext = Path(file.filename).suffix
        file_name = f"{document_id}{ext}"
        file_path = client_dir / file_name
        
        # Save file
        content = await file.read()
        with open(file_path, "wb") as f:
            f.write(content)
        
        return {
            "document_id": document_id,
            "original_name": file.filename,
            "file_name": file_name,
            "file_path": str(file_path),
            "file_size": len(content),
            "file_type": file.content_type,
        }
    
    @staticmethod
    def read_image_as_base64(file_path: str) -> str:
        """Read image file and convert to base64"""
        with open(file_path, "rb") as f:
            image_data = f.read()
        
        base64_image = base64.b64encode(image_data).decode("utf-8")
        
        # Determine MIME type from extension
        ext = Path(file_path).suffix.lower()
        mime_type = "image/png" if ext == ".png" else "image/jpeg"
        
        return f"data:{mime_type};base64,{base64_image}"
    
    @staticmethod
    def is_image(file_path: str) -> bool:
        """Check if file is an image"""
        ext = Path(file_path).suffix.lower()
        return ext in FileHandler.ALLOWED_EXTENSIONS["image"]

    @staticmethod
    def is_pdf(file_path: str) -> bool:
        """Check if file is a PDF"""
        ext = Path(file_path).suffix.lower()
        return ext == ".pdf"

    @staticmethod
    def convert_pdf_to_images(pdf_path: str, max_pages: int = 10) -> List[str]:
        """
        Convert PDF pages to images and return base64 data URLs

        Args:
            pdf_path: Path to PDF file
            max_pages: Maximum number of pages to convert (default 10)

        Returns:
            List of base64 data URLs for each page
        """
        try:
            # Open PDF
            pdf_document = fitz.open(pdf_path)
            images = []

            # Convert each page to image (up to max_pages)
            num_pages = min(len(pdf_document), max_pages)

            for page_num in range(num_pages):
                # Get page
                page = pdf_document[page_num]

                # Render page to image (300 DPI for good quality)
                pix = page.get_pixmap(matrix=fitz.Matrix(300/72, 300/72))

                # Convert to PIL Image
                img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)

                # Convert to base64
                buffer = io.BytesIO()
                img.save(buffer, format="PNG")
                img_bytes = buffer.getvalue()
                base64_image = base64.b64encode(img_bytes).decode("utf-8")

                # Create data URL
                data_url = f"data:image/png;base64,{base64_image}"
                images.append(data_url)

            pdf_document.close()

            return images

        except Exception as e:
            print(f"Error converting PDF to images: {e}")
            return []

    @staticmethod
    def delete_file(file_path: str) -> bool:
        """Delete a file"""
        try:
            if os.path.exists(file_path):
                os.remove(file_path)
                return True
            return False
        except Exception as e:
            print(f"Error deleting file {file_path}: {e}")
            return False

