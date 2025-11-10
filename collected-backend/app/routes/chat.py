"""
Chat API routes
"""
from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import StreamingResponse
from motor.motor_asyncio import AsyncIOMotorDatabase
import uuid

from app.database.mongodb import get_db
from app.database.schemas import ChatRequest, ChatResponse, ErrorResponse
from app.services.chat_service import ChatService
from app.services.database_service import DatabaseService


router = APIRouter()


@router.post("/chat", response_model=ChatResponse)
async def chat(
    request: ChatRequest,
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """
    Send chat message with multimodal support
    
    - **message**: User message
    - **client_id**: Client identifier
    - **conversation_id**: Optional conversation ID (creates new if not provided)
    - **document_paths**: Optional list of document paths for multimodal analysis
    - **provider**: AI provider (openai or groq)
    - **model**: Optional model override
    """
    try:
        # Initialize services
        chat_service = ChatService(request.provider, request.model)
        db_service = DatabaseService(db)
        
        # Get or create conversation
        conversation_id = request.conversation_id
        if not conversation_id:
            conversation_id = str(uuid.uuid4())
            await db_service.create_conversation({
                "conversation_id": conversation_id,
                "client_id": request.client_id,
            })
        else:
            # Check if conversation exists
            conversation = await db_service.get_conversation(conversation_id)
            if not conversation:
                raise HTTPException(status_code=404, detail="Conversation not found")
        
        # Get conversation history
        history = await db_service.get_conversation_history(conversation_id, limit=10)
        
        # Process chat
        response = await chat_service.process_chat(
            message=request.message,
            client_id=request.client_id,
            document_paths=request.document_paths,
            conversation_history=history,
        )
        
        # Save user message
        await db_service.save_chat_message({
            "client_id": request.client_id,
            "conversation_id": conversation_id,
            "role": "user",
            "content": request.message,
            "document_paths": request.document_paths,
        })
        
        # Save assistant response
        await db_service.save_chat_message({
            "client_id": request.client_id,
            "conversation_id": conversation_id,
            "role": "assistant",
            "content": response["text"],
            "tokens_used": response["tokens_used"],
            "model": response["model"],
            "provider": response["provider"],
        })
        
        return ChatResponse(
            success=True,
            response=response["text"],
            conversation_id=conversation_id,
            tokens_used=response["tokens_used"],
            model=response["model"],
        )
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"Chat error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/chat/stream")
async def chat_stream(
    message: str,
    client_id: str,
    conversation_id: str = None,
    document_paths: str = None,  # Comma-separated paths
    provider: str = "openai",
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """
    Stream chat response (Server-Sent Events)
    """
    try:
        # Initialize services
        chat_service = ChatService(provider)
        db_service = DatabaseService(db)
        
        # Parse document paths
        doc_paths = document_paths.split(",") if document_paths else None
        
        # Get conversation history
        history = []
        if conversation_id:
            history = await db_service.get_conversation_history(conversation_id, limit=10)
        
        # Stream response
        async def generate():
            full_response = ""
            async for chunk in chat_service.stream_chat(
                message=message,
                client_id=client_id,
                document_paths=doc_paths,
                conversation_history=history,
            ):
                full_response += chunk
                yield f"data: {chunk}\n\n"
            
            yield "data: [DONE]\n\n"
        
        return StreamingResponse(
            generate(),
            media_type="text/event-stream"
        )
    
    except Exception as e:
        print(f"Stream error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/chat/history/{conversation_id}")
async def get_chat_history(
    conversation_id: str,
    limit: int = 50,
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Get chat history for a conversation"""
    try:
        db_service = DatabaseService(db)
        messages = await db_service.get_messages_by_conversation_id(
            conversation_id, limit
        )
        
        return {
            "success": True,
            "conversation_id": conversation_id,
            "messages": messages
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/chat/conversations/{client_id}")
async def get_client_conversations(
    client_id: str,
    limit: int = 20,
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Get all conversations for a client"""
    try:
        db_service = DatabaseService(db)
        conversations = await db_service.get_conversations_by_client_id(
            client_id, limit
        )

        return {
            "success": True,
            "conversations": conversations
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/chat/conversation/{conversation_id}")
async def delete_conversation(
    conversation_id: str,
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Delete a conversation and all its messages"""
    try:
        db_service = DatabaseService(db)

        # Check if conversation exists
        conversation = await db_service.get_conversation(conversation_id)
        if not conversation:
            raise HTTPException(status_code=404, detail="Conversation not found")

        # Delete all messages in the conversation
        await db_service.delete_conversation_messages(conversation_id)

        # Delete the conversation
        await db_service.delete_conversation(conversation_id)

        return {
            "success": True,
            "message": "Conversation deleted successfully"
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

