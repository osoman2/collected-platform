# 🚀 Collected Capital - FastAPI Backend

## Overview

This is the **FastAPI backend** for the Collected Capital Intelligence Portal. It provides AI-powered financial analysis using multimodal capabilities with OpenAI GPT-5 and Groq.

---

## 🏗️ Architecture

```
backend/
├── app/
│   ├── main.py                   # FastAPI application entry point
│   ├── config.py                 # Configuration and environment variables
│   ├── database/
│   │   ├── mongodb.py            # MongoDB connection
│   │   └── schemas.py            # Pydantic models for MongoDB
│   ├── routes/
│   │   ├── upload.py             # File upload endpoints
│   │   ├── chat.py               # AI chat endpoints
│   │   └── analysis.py           # Financial analysis endpoints
│   ├── services/
│   │   ├── chat_service.py       # Chat with multimodal support
│   │   ├── analysis_service.py   # Financial analysis
│   │   └── database_service.py   # MongoDB operations
│   └── utils/
│       ├── token_counter.py      # Token counting utilities
│       └── file_handler.py       # File upload/storage utilities
├── requirements.txt              # Python dependencies
├── .env.example                  # Environment variables template
└── README.md                     # This file
```

---

## 🚀 Quick Start

### 1. Install Dependencies

```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your API keys
```

### 3. Run the Server

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at: `http://localhost:8000`

API Documentation: `http://localhost:8000/docs`

---

## 📚 API Endpoints

### Health Check
- `GET /` - Health check
- `GET /health` - Detailed health status

### File Upload
- `POST /api/upload` - Upload files (max 5, 10MB each)

### Chat
- `POST /api/chat` - Send chat message with multimodal support
- `GET /api/chat/history/{conversation_id}` - Get conversation history

### Analysis
- `POST /api/analysis` - Perform financial analysis
- `GET /api/analysis/{analysis_id}` - Get analysis by ID
- `GET /api/analysis/client/{client_id}` - Get all analyses for a client

---

## 🔧 Environment Variables

```env
# OpenAI API (Required for multimodal)
OPENAI_API_KEY=sk-proj-...

# Groq API (Optional - for faster text-only chat)
GROQ_API_KEY=gsk_...

# MongoDB
MONGODB_URI=mongodb://localhost:27017/collected_capital

# File Storage
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=10485760
MAX_FILES_PER_UPLOAD=5

# CORS (Frontend URL)
FRONTEND_URL=http://localhost:3000

# Server
HOST=0.0.0.0
PORT=8000
```

---

## 🐳 Docker Deployment

```bash
docker build -t collected-capital-backend .
docker run -p 8000:8000 --env-file .env collected-capital-backend
```

---

## 📦 Dependencies

- **FastAPI** - Modern web framework
- **Uvicorn** - ASGI server
- **Motor** - Async MongoDB driver
- **LangChain** - LLM orchestration
- **OpenAI** - GPT-5 API
- **Groq** - Fast inference API
- **Pydantic** - Data validation
- **Python-multipart** - File upload support

---

## 🧪 Testing

```bash
pytest tests/
```

---

## 📊 MongoDB Collections

- `users` - User accounts
- `documents` - Uploaded files metadata
- `conversations` - Chat conversations
- `chat_messages` - Individual messages
- `analyses` - Financial analysis results

---

## 🔐 Security

- CORS configured for frontend origin
- File type validation
- File size limits
- Token usage limits
- API key authentication (optional)

---

## 📈 Monitoring

- Health check endpoint: `/health`
- Logs: Check console output
- MongoDB metrics: Use MongoDB Compass

---

## 🚀 Production Deployment

### Option 1: Railway / Render
1. Connect GitHub repository
2. Set environment variables
3. Deploy automatically

### Option 2: AWS / GCP / Azure
1. Use Docker container
2. Deploy to container service
3. Configure load balancer

### Option 3: VPS (DigitalOcean, Linode)
1. SSH into server
2. Clone repository
3. Run with systemd or PM2

---

## 📝 Development

### Add New Endpoint

1. Create route in `app/routes/`
2. Create service in `app/services/`
3. Register route in `app/main.py`

### Add New Service

1. Create service class in `app/services/`
2. Import in route handler
3. Use in endpoint

---

## 🎯 Features

- ✅ Multimodal AI chat (text + images)
- ✅ Financial document analysis
- ✅ File upload with validation
- ✅ MongoDB integration
- ✅ Conversation history
- ✅ Token usage tracking
- ✅ Streaming responses (SSE)
- ✅ CORS support
- ✅ API documentation (Swagger)

---

## 📞 Support

For issues or questions, check the main repository README.

