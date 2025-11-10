# 🚀 Deployment Guide - Separate Frontend & Backend

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    FRONTEND (Next.js)                       │
│                  http://localhost:3000                      │
│                                                             │
│  • React Components                                         │
│  • UI/UX                                                    │
│  • Client-side logic                                        │
└─────────────────────┬───────────────────────────────────────┘
                      │ HTTP Requests
                      ↓
┌─────────────────────────────────────────────────────────────┐
│                   BACKEND (FastAPI)                         │
│                  http://localhost:8000                      │
│                                                             │
│  • API Routes                                               │
│  • Business Logic                                           │
│  • AI Services (OpenAI, Groq)                               │
│  • File Storage                                             │
└─────────────────────┬───────────────────────────────────────┘
                      │ Database Connection
                      ↓
┌─────────────────────────────────────────────────────────────┐
│                    MONGODB                                  │
│                  mongodb://localhost:27017                  │
│                                                             │
│  • User data                                                │
│  • Documents metadata                                       │
│  • Chat history                                             │
│  • Analysis results                                         │
└─────────────────────────────────────────────────────────────┘
```

---

## 📦 Local Development

### 1. Backend Setup (FastAPI)

```bash
# Navigate to backend
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your API keys

# Run the backend
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Backend will be available at: `http://localhost:8000`
API Docs: `http://localhost:8000/docs`

### 2. Frontend Setup (Next.js)

```bash
# Navigate to frontend (root directory)
cd ..

# Install dependencies
npm install

# Configure environment
# Create .env.local with:
NEXT_PUBLIC_API_URL=http://localhost:8000

# Run the frontend
npm run dev
```

Frontend will be available at: `http://localhost:3000`

### 3. MongoDB Setup

**Option A: Local MongoDB**
```bash
# Install MongoDB locally
# macOS: brew install mongodb-community
# Ubuntu: sudo apt-get install mongodb
# Windows: Download from mongodb.com

# Start MongoDB
mongod --dbpath ./data/db
```

**Option B: MongoDB Atlas (Cloud)**
1. Go to https://www.mongodb.com/cloud/atlas
2. Create free cluster
3. Get connection string
4. Update `MONGODB_URI` in backend/.env

**Option C: Docker**
```bash
cd backend
docker-compose up mongodb
```

---

## 🐳 Docker Deployment

### Full Stack with Docker Compose

```bash
# Backend + MongoDB
cd backend
docker-compose up -d

# Frontend (separate terminal)
cd ..
npm run build
npm start
```

Or create a root docker-compose.yml for both:

```yaml
version: '3.8'

services:
  frontend:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_API_URL=http://backend:8000
    depends_on:
      - backend

  backend:
    build: ./backend
    ports:
      - "8000:8000"
    environment:
      - MONGODB_URI=mongodb://mongodb:27017/collected_capital
    depends_on:
      - mongodb

  mongodb:
    image: mongo:7
    ports:
      - "27017:27017"
    volumes:
      - mongodb_data:/data/db

volumes:
  mongodb_data:
```

---

## ☁️ Cloud Deployment

### Option 1: Vercel (Frontend) + Railway (Backend)

#### Frontend on Vercel
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set environment variable
vercel env add NEXT_PUBLIC_API_URL
# Enter: https://your-backend.railway.app
```

#### Backend on Railway
1. Go to https://railway.app
2. Create new project
3. Connect GitHub repository (backend folder)
4. Add environment variables:
   - `OPENAI_API_KEY`
   - `GROQ_API_KEY`
   - `MONGODB_URI` (use Railway MongoDB or Atlas)
   - `FRONTEND_URL=https://your-app.vercel.app`
5. Deploy automatically

### Option 2: AWS (Both)

#### Frontend on AWS Amplify
```bash
# Install Amplify CLI
npm install -g @aws-amplify/cli

# Initialize
amplify init

# Add hosting
amplify add hosting

# Deploy
amplify publish
```

#### Backend on AWS ECS/Fargate
1. Build Docker image
2. Push to ECR
3. Create ECS task definition
4. Deploy to Fargate

### Option 3: DigitalOcean App Platform

#### Frontend
1. Connect GitHub repository
2. Select root directory
3. Build command: `npm run build`
4. Run command: `npm start`
5. Add environment variable: `NEXT_PUBLIC_API_URL`

#### Backend
1. Connect GitHub repository
2. Select `backend` directory
3. Dockerfile detected automatically
4. Add environment variables
5. Deploy

### Option 4: Render (Both)

#### Frontend
1. New Web Service
2. Build command: `npm run build`
3. Start command: `npm start`
4. Add environment variable

#### Backend
1. New Web Service
2. Docker detected automatically
3. Add environment variables
4. Deploy

---

## 🔧 Environment Variables

### Backend (.env)
```env
OPENAI_API_KEY=sk-proj-...
GROQ_API_KEY=gsk_...
MONGODB_URI=mongodb://...
FRONTEND_URL=http://localhost:3000
HOST=0.0.0.0
PORT=8000
```

### Frontend (.env.local)
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

---

## 📊 MongoDB Setup

### Create Database and Indexes

```bash
# Connect to MongoDB
mongosh

# Use database
use collected_capital

# Create collections (automatic on first insert)
# Indexes are created automatically by the backend on startup
```

Or run the setup script:
```bash
cd backend
python -c "from app.database.mongodb import mongodb; import asyncio; asyncio.run(mongodb.connect())"
```

---

## 🔐 Security Checklist

- [ ] Change default MongoDB credentials
- [ ] Use environment variables for secrets
- [ ] Enable HTTPS in production
- [ ] Configure CORS properly
- [ ] Set up rate limiting
- [ ] Enable MongoDB authentication
- [ ] Use secure file upload validation
- [ ] Implement API authentication (JWT)
- [ ] Set up monitoring and logging

---

## 📈 Monitoring

### Backend Health Check
```bash
curl http://localhost:8000/health
```

### Frontend Health Check
```bash
curl http://localhost:3000
```

### MongoDB Health Check
```bash
mongosh --eval "db.adminCommand('ping')"
```

---

## 🧪 Testing

### Backend Tests
```bash
cd backend
pytest tests/
```

### Frontend Tests
```bash
npm test
```

---

## 🚀 Production Checklist

### Backend
- [ ] Set `ENVIRONMENT=production` in .env
- [ ] Use production MongoDB (Atlas or managed)
- [ ] Configure proper CORS origins
- [ ] Set up logging (Sentry, LogRocket)
- [ ] Enable rate limiting
- [ ] Set up health checks
- [ ] Configure auto-scaling
- [ ] Set up backups

### Frontend
- [ ] Build optimized production bundle
- [ ] Configure CDN for static assets
- [ ] Set up analytics
- [ ] Enable error tracking
- [ ] Configure caching
- [ ] Set up monitoring

### Database
- [ ] Use MongoDB Atlas or managed service
- [ ] Enable authentication
- [ ] Set up backups
- [ ] Configure replication
- [ ] Monitor performance

---

## 📞 Troubleshooting

### Backend won't start
- Check Python version (3.11+)
- Verify all dependencies installed
- Check MongoDB connection
- Verify API keys in .env

### Frontend can't connect to backend
- Check `NEXT_PUBLIC_API_URL` is correct
- Verify CORS is configured in backend
- Check backend is running

### MongoDB connection failed
- Verify MongoDB is running
- Check connection string
- Verify network access (Atlas)

---

## 📚 Additional Resources

- FastAPI Docs: https://fastapi.tiangolo.com
- Next.js Docs: https://nextjs.org/docs
- MongoDB Docs: https://docs.mongodb.com
- Docker Docs: https://docs.docker.com

---

**Status:** ✅ Deployment guide complete!

