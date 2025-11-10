"""
Chat service with multimodal support
"""
from typing import List, Dict, Optional
from langchain_openai import ChatOpenAI
from langchain_groq import ChatGroq
from langchain_core.messages import HumanMessage, SystemMessage

from app.config import settings
from app.utils.token_counter import TokenCounter
from app.utils.file_handler import FileHandler


class ChatService:
    """AI chat service with multimodal capabilities"""
    
    def __init__(self, provider: str = "openai", model: Optional[str] = None):
        """Initialize chat service"""
        self.provider = provider
        self.token_counter = TokenCounter()
        
        if provider == "openai":
            self.model = model or settings.openai_model

            # Initialize LLM - gpt-5 models ONLY support temperature=1 (default)
            if "gpt-5" in self.model.lower():
                # For gpt-5: MUST use temperature=1 (the only supported value)
                self.llm = ChatOpenAI(
                    model=self.model,
                    api_key=settings.openai_api_key,
                    temperature=1,  # GPT-5 only accepts temperature=1
                )
            else:
                # For other models: use custom temperature
                self.llm = ChatOpenAI(
                    model=self.model,
                    api_key=settings.openai_api_key,
                    temperature=0.7,
                )

            print(f"✅ ChatService initialized with OpenAI model: {self.model} (temperature: {self.llm.temperature})")

        elif provider == "groq":
            self.model = model or settings.groq_model

            # Groq models support temperature
            self.llm = ChatGroq(
                model=self.model,
                api_key=settings.groq_api_key,
                temperature=0.7,
            )
            print(f"✅ ChatService initialized with Groq model: {self.model}")
        else:
            raise ValueError(f"Invalid provider: {provider}")
    
    async def process_chat(
        self,
        message: str,
        client_id: str,
        document_paths: Optional[List[str]] = None,
        conversation_history: Optional[List[Dict[str, str]]] = None,
    ) -> Dict:
        """Process chat message with multimodal support"""

        # Build system prompt in Spanish
        system_prompt = """Eres un asistente de IA experto en asesoría financiera para Collected Capital.
Tu rol es analizar documentos financieros, gráficos y datos para proporcionar consejos perspicaces.

Al analizar documentos:
- Sé preciso con números y cálculos
- Proporciona recomendaciones accionables
- Destaca riesgos y oportunidades
- Usa terminología financiera profesional
- Cita puntos de datos específicos de los documentos

Siempre sé útil, preciso y profesional.
Responde SIEMPRE en español."""

        messages = [SystemMessage(content=system_prompt)]

        # Check if this is the first message in conversation (no history)
        is_first_message = not conversation_history or len(conversation_history) == 0

        # Add conversation history
        if conversation_history:
            for msg in conversation_history[-10:]:  # Last 10 messages
                if msg["role"] == "user":
                    messages.append(HumanMessage(content=msg["content"]))
                elif msg["role"] == "assistant":
                    messages.append(SystemMessage(content=msg["content"]))

        # OPTIMIZATION: Only send images on the FIRST message
        # After that, the AI will remember the document content from the conversation history
        if is_first_message and document_paths and len(document_paths) > 0 and self.provider == "openai":
            print(f"📸 Primera pregunta: Leyendo {len(document_paths)} documento(s)...")
            content = [{"type": "text", "text": f"Aquí están los documentos financieros. {message}"}]

            # Add images as base64
            for doc_path in document_paths:
                # Handle images
                if FileHandler.is_image(doc_path):
                    try:
                        data_url = FileHandler.read_image_as_base64(doc_path)
                        content.append({
                            "type": "image_url",
                            "image_url": {"url": data_url}
                        })
                    except Exception as e:
                        print(f"Error reading image {doc_path}: {e}")

                # Handle PDFs - convert to images
                elif FileHandler.is_pdf(doc_path):
                    try:
                        print(f"Converting PDF to images: {doc_path}")
                        pdf_images = FileHandler.convert_pdf_to_images(doc_path, max_pages=10)
                        print(f"Added {len(pdf_images)} pages from PDF")

                        for img_data_url in pdf_images:
                            content.append({
                                "type": "image_url",
                                "image_url": {"url": img_data_url}
                            })
                    except Exception as e:
                        print(f"Error converting PDF {doc_path}: {e}")

            messages.append(HumanMessage(content=content))
        else:
            # Text-only message (subsequent messages or no documents)
            if not is_first_message:
                print(f"💬 Pregunta subsecuente: Usando información ya extraída de los documentos")
            messages.append(HumanMessage(content=message))
        
        # Generate response
        response = await self.llm.ainvoke(messages)
        response_text = response.content
        
        # Estimate tokens
        tokens_used = self.token_counter.estimate_tokens(
            message + response_text
        )
        
        return {
            "text": response_text,
            "tokens_used": tokens_used,
            "model": self.model,
            "provider": self.provider,
        }
    
    async def stream_chat(
        self,
        message: str,
        client_id: str,
        document_paths: Optional[List[str]] = None,
        conversation_history: Optional[List[Dict[str, str]]] = None,
    ):
        """Stream chat response (for SSE)"""

        system_prompt = """Eres un asistente de IA experto en asesoría financiera para Collected Capital.
Proporciona análisis financiero perspicaz y consejos.
Responde SIEMPRE en español."""

        messages = [SystemMessage(content=system_prompt)]

        # Check if this is the first message
        is_first_message = not conversation_history or len(conversation_history) == 0

        # Add conversation history
        if conversation_history:
            for msg in conversation_history[-10:]:
                if msg["role"] == "user":
                    messages.append(HumanMessage(content=msg["content"]))
                elif msg["role"] == "assistant":
                    messages.append(SystemMessage(content=msg["content"]))

        # OPTIMIZATION: Only send images on the FIRST message
        if is_first_message and document_paths and len(document_paths) > 0 and self.provider == "openai":
            print(f"📸 Primera pregunta (stream): Leyendo {len(document_paths)} documento(s)...")
            content = [{"type": "text", "text": f"Aquí están los documentos financieros. {message}"}]

            for doc_path in document_paths:
                # Handle images
                if FileHandler.is_image(doc_path):
                    try:
                        data_url = FileHandler.read_image_as_base64(doc_path)
                        content.append({
                            "type": "image_url",
                            "image_url": {"url": data_url}
                        })
                    except Exception as e:
                        print(f"Error reading image {doc_path}: {e}")

                # Handle PDFs - convert to images
                elif FileHandler.is_pdf(doc_path):
                    try:
                        print(f"Converting PDF to images: {doc_path}")
                        pdf_images = FileHandler.convert_pdf_to_images(doc_path, max_pages=10)
                        print(f"Added {len(pdf_images)} pages from PDF")

                        for img_data_url in pdf_images:
                            content.append({
                                "type": "image_url",
                                "image_url": {"url": img_data_url}
                            })
                    except Exception as e:
                        print(f"Error converting PDF {doc_path}: {e}")

            messages.append(HumanMessage(content=content))
        else:
            if not is_first_message:
                print(f"💬 Pregunta subsecuente (stream): Usando información ya extraída")
            messages.append(HumanMessage(content=message))
        
        # Stream response
        async for chunk in self.llm.astream(messages):
            if hasattr(chunk, 'content'):
                yield chunk.content

