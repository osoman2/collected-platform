# 🏦 Collected Capital Intelligence Portal

AI-powered financial analysis platform with multimodal capabilities using OpenAI GPT-4 Omni and Groq.

---

## 🏗️ Architecture

This project uses a **separate frontend and backend** architecture:

- **Frontend**: Next.js 16 (React) - User interface
- **Backend**: FastAPI (Python) - API and business logic
- **Database**: MongoDB - Data storage

```
Frontend (Next.js)  →  Backend (FastAPI)  →  MongoDB
   Port 3000              Port 8000           Port 27017
```

---

## ✨ Features

### 🎨 Frontend (Next.js)
- ✅ Two role-based portals (Advisor & Client)
- ✅ Authentication system
- ✅ Dashboard with KPIs
- ✅ File upload interface
- ✅ AI chat interface
- ✅ Financial reports viewer
- ✅ Responsive design with Tailwind CSS

### 🔧 Backend (FastAPI)
- ✅ RESTful API with automatic documentation
- ✅ Multimodal AI chat (text + images)
- ✅ Financial document analysis
- ✅ File upload and storage
- ✅ MongoDB integration
- ✅ Conversation history
- ✅ Token usage tracking
- ✅ Streaming responses (SSE)

### 🤖 AI Capabilities
- ✅ OpenAI GPT-4 Omni (multimodal - text + vision)
- ✅ Groq (ultra-fast text-only inference)
- ✅ Analyze financial charts and graphs visually
- ✅ Process multiple documents (up to 5)
- ✅ Conversation context awareness

---

## 📁 Project Structure

```
collected-capital-portal/
├── backend/                      # FastAPI Backend
│   ├── app/
│   │   ├── main.py              # FastAPI application
│   │   ├── config.py            # Configuration
│   │   ├── database/            # MongoDB connection & schemas
│   │   ├── routes/              # API endpoints
│   │   ├── services/            # Business logic
│   │   └── utils/               # Utilities
│   ├── requirements.txt         # Python dependencies
│   ├── Dockerfile               # Docker configuration
│   └── README.md                # Backend documentation
│
├── app/                         # Next.js Frontend
│   ├── (auth)/                  # Auth pages
│   ├── page.tsx                 # Home page
│   └── layout.tsx               # Root layout
│
├── components/                  # React components
│   ├── client/                  # Client portal
│   ├── advisor/                 # Advisor portal
│   └── ui/                      # Shared UI components
│
├── package.json                 # Node.js dependencies
├── DEPLOYMENT.md                # Deployment guide
└── README.md                    # This file
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ (for frontend)
- Python 3.11+ (for backend)
- MongoDB (local or Atlas)

### 1. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your API keys

# Run backend
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Backend API: http://localhost:8000
API Docs: http://localhost:8000/docs

### 2. Frontend Setup

```bash
# Install dependencies
npm install

# Configure environment
echo "NEXT_PUBLIC_API_URL=http://localhost:8000" > .env.local

# Run frontend
npm run dev
```

Frontend: http://localhost:3000

### 3. MongoDB Setup

**Option A: Docker**
```bash
cd backend
docker-compose up mongodb
```

**Option B: MongoDB Atlas**
1. Create free cluster at https://www.mongodb.com/cloud/atlas
2. Get connection string
3. Update `MONGODB_URI` in backend/.env

---

## 🔧 Configuration

### Backend Environment Variables

Create `backend/.env`:
```env
OPENAI_API_KEY=sk-proj-your-key-here
GROQ_API_KEY=gsk_your-key-here
MONGODB_URI=mongodb://localhost:27017/collected_capital
FRONTEND_URL=http://localhost:3000
```

### Frontend Environment Variables

Create `.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

---

## 📚 API Documentation

Once the backend is running, visit:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

### Main Endpoints

#### Upload Files
```bash
POST /api/upload
Content-Type: multipart/form-data

files: [File, File, ...]
client_id: "client-123"
```

#### Chat
```bash
POST /api/chat
Content-Type: application/json

{
  "message": "Analyze this chart",
  "client_id": "client-123",
  "document_paths": ["/uploads/client-123/chart.png"],
  "provider": "openai"
}
```

#### Analysis
```bash
POST /api/analysis
Content-Type: application/json

{
  "document_paths": ["/uploads/client-123/chart.png"],
  "client_id": "client-123",
  "analysis_type": "comprehensive",
  "provider": "openai"
}
```

---

## 🐳 Docker Deployment

### Full Stack
```bash
# Backend + MongoDB
cd backend
docker-compose up -d

# Frontend
cd ..
npm run build
npm start
```

---

## ☁️ Cloud Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed deployment instructions:

- **Vercel** (Frontend) + **Railway** (Backend)
- **AWS** (Amplify + ECS)
- **DigitalOcean** App Platform
- **Render**

---

## 🧪 Testing

### Backend
```bash
cd backend
pytest tests/
```

### Frontend
```bash
npm test
```

---

## 📊 Tech Stack

### Frontend
- **Next.js 16** - React framework with App Router
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Shadcn/ui** - UI components
- **React Hook Form** - Form handling
- **Zod** - Validation

### Backend
- **FastAPI** - Modern Python web framework
- **Motor** - Async MongoDB driver
- **LangChain** - LLM orchestration
- **OpenAI** - GPT-4 Omni API
- **Groq** - Fast inference API
- **Pydantic** - Data validation
- **Uvicorn** - ASGI server

### Database
- **MongoDB** - NoSQL database
- **MongoDB Atlas** - Cloud database (optional)

---

## 🔐 Security

- ✅ CORS configured for frontend origin
- ✅ File type and size validation
- ✅ Token usage limits
- ✅ Environment variables for secrets
- ⚠️ TODO: Add JWT authentication
- ⚠️ TODO: Add rate limiting

---

## 📈 Features Roadmap

- [x] Multimodal AI chat
- [x] Financial document analysis
- [x] File upload system
- [x] MongoDB integration
- [x] Conversation history
- [ ] JWT authentication
- [ ] Rate limiting
- [ ] User management
- [ ] Real-time notifications
- [ ] Export reports (PDF)
- [ ] Advanced analytics dashboard

---

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

---

## 📝 License

This project is proprietary and confidential.

---

## 📞 Support

For issues or questions:
- Check [DEPLOYMENT.md](./DEPLOYMENT.md) for deployment help
- Check [backend/README.md](./backend/README.md) for backend details
- Open an issue on GitHub

---

## 🎉 Acknowledgments

- OpenAI for GPT-4 Omni API
- Groq for ultra-fast inference
- FastAPI for excellent Python framework
- Next.js for amazing React framework

---

**Built with ❤️ for Collected Capital**

