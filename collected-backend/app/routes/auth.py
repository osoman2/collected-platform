"""
Authentication API routes
"""
from fastapi import APIRouter, HTTPException, Depends
from motor.motor_asyncio import AsyncIOMotorDatabase
from pydantic import BaseModel, EmailStr
from typing import Literal

from app.database.mongodb import get_db
from app.services.database_service import DatabaseService


router = APIRouter()


class LoginRequest(BaseModel):
    """Login request"""
    email: EmailStr
    password: str


class LoginResponse(BaseModel):
    """Login response"""
    success: bool
    user: dict
    role: Literal["advisor", "client"]
    token: str  # For future JWT implementation


@router.post("/login", response_model=LoginResponse)
async def login(
    request: LoginRequest,
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """
    Authenticate user and return role
    
    - **email**: User email
    - **password**: User password
    
    Returns user info and role (advisor or client)
    """
    try:
        db_service = DatabaseService(db)
        
        # Find user by email
        user = await db_service.get_user_by_email(request.email)
        
        if not user:
            raise HTTPException(
                status_code=401,
                detail="Invalid email or password"
            )
        
        # Verify password (in production, use proper password hashing)
        # For demo, we accept "demo1234" for all users
        if request.password != "demo1234":
            raise HTTPException(
                status_code=401,
                detail="Invalid email or password"
            )
        
        # Generate token (for now, just use client_id)
        # In production, use JWT
        token = user["client_id"]
        
        return LoginResponse(
            success=True,
            user={
                "id": user["client_id"],
                "name": user["name"],
                "email": user["email"],
                "company": user.get("company"),
            },
            role=user["role"],
            token=token,
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Login failed: {str(e)}"
        )


@router.post("/register", response_model=LoginResponse)
async def register(
    request: LoginRequest,
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """
    Register a new user (demo only)
    
    - **email**: User email
    - **password**: User password
    
    Automatically determines role based on email domain:
    - @collected.capital -> advisor
    - Other domains -> client
    """
    try:
        db_service = DatabaseService(db)
        
        # Check if user already exists
        existing_user = await db_service.get_user_by_email(request.email)
        if existing_user:
            raise HTTPException(
                status_code=400,
                detail="User already exists"
            )
        
        # Determine role based on email domain
        role = "advisor" if "@collected.capital" in request.email else "client"
        
        # Extract name from email
        name = request.email.split("@")[0].replace(".", " ").title()
        
        # Create user
        import uuid
        client_id = str(uuid.uuid4())
        
        user_data = {
            "client_id": client_id,
            "name": name,
            "email": request.email,
            "role": role,
            "password": request.password,  # In production, hash this!
        }
        
        if role == "advisor":
            user_data["company"] = "Collected Capital"
        
        await db_service.create_user(user_data)
        
        # Generate token
        token = client_id
        
        return LoginResponse(
            success=True,
            user={
                "id": client_id,
                "name": name,
                "email": request.email,
                "company": user_data.get("company"),
            },
            role=role,
            token=token,
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Registration failed: {str(e)}"
        )


@router.get("/me")
async def get_current_user(
    token: str,
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """
    Get current user info from token
    
    - **token**: User token (client_id for now)
    """
    try:
        db_service = DatabaseService(db)
        
        # Find user by client_id (token)
        user = await db_service.get_user_by_client_id(token)
        
        if not user:
            raise HTTPException(
                status_code=401,
                detail="Invalid token"
            )
        
        return {
            "success": True,
            "user": {
                "id": user["client_id"],
                "name": user["name"],
                "email": user["email"],
                "company": user.get("company"),
            },
            "role": user["role"],
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to get user: {str(e)}"
        )


@router.get("/clients")
async def get_all_clients(
    limit: int = 100,
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """
    Get all clients (for advisors)

    - **limit**: Maximum number of clients to return (default: 100)
    """
    try:
        db_service = DatabaseService(db)

        # Get all clients
        clients = await db_service.get_all_clients(limit)

        # Format response
        formatted_clients = [
            {
                "id": client["client_id"],
                "name": client["name"],
                "email": client["email"],
                "company": client.get("company"),
                "created_at": client.get("created_at"),
            }
            for client in clients
        ]

        return {
            "success": True,
            "clients": formatted_clients
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to get clients: {str(e)}"
        )

