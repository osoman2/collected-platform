# ⚡ Quick Start Guide

Get the Collected Capital Intelligence Portal running in 5 minutes!

---

## 🎯 What You'll Run

- **Backend (FastAPI)** on `http://localhost:8000`
- **Frontend (Next.js)** on `http://localhost:3000`
- **MongoDB** on `localhost:27017`

---

## 📋 Prerequisites

Make sure you have:
- ✅ **Python 3.11+** - [Download](https://www.python.org/downloads/)
- ✅ **Node.js 18+** - [Download](https://nodejs.org/)
- ✅ **MongoDB** - [Download](https://www.mongodb.com/try/download/community) or use Docker
- ✅ **OpenAI API Key** - [Get one](https://platform.openai.com/api-keys)
- ✅ **Groq API Key** (optional) - [Get one](https://console.groq.com/)

---

## 🚀 Step 1: Start MongoDB

### Option A: Docker (Easiest)
```bash
docker run -d -p 27017:27017 --name mongodb mongo:7
```

### Option B: Local Installation
```bash
# macOS
brew services start mongodb-community

# Ubuntu
sudo systemctl start mongod

# Windows
# Start MongoDB from Services or run mongod.exe
```

### Option C: MongoDB Atlas (Cloud)
1. Go to https://www.mongodb.com/cloud/atlas
2. Create free cluster
3. Get connection string
4. Use it in Step 2

---

## 🚀 Step 2: Start Backend (FastAPI)

```bash
# Navigate to backend
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# macOS/Linux:
source venv/bin/activate
# Windows:
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create .env file
cp .env.example .env

# Edit .env with your API keys
# Use your favorite editor (nano, vim, VSCode, etc.)
nano .env
```

**Edit `.env` file:**
```env
OPENAI_API_KEY=sk-proj-YOUR-ACTUAL-KEY-HERE
GROQ_API_KEY=gsk_YOUR-ACTUAL-KEY-HERE
MONGODB_URI=mongodb://localhost:27017/collected_capital
FRONTEND_URL=http://localhost:3000
```

**Start the backend:**
```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

✅ **Backend is running!** Visit http://localhost:8000/docs to see API documentation.

---

## 🚀 Step 3: Start Frontend (Next.js)

Open a **new terminal** (keep backend running):

```bash
# Navigate to project root
cd ..

# Install dependencies
npm install

# Create .env.local file
echo "NEXT_PUBLIC_API_URL=http://localhost:8000" > .env.local

# Start frontend
npm run dev
```

✅ **Frontend is running!** Visit http://localhost:3000

---

## 🎉 You're Done!

### Test the Application

1. **Open browser**: http://localhost:3000
2. **Login** with demo credentials:
   - **Advisor**: `advisor@collected.com` / `password`
   - **Client**: `client@collected.com` / `password`
3. **Upload a financial chart** (PNG/JPEG)
4. **Chat with AI** about the chart
5. **Run analysis** on documents

---

## 🔍 Verify Everything is Working

### Check Backend
```bash
curl http://localhost:8000/health
```

Should return:
```json
{
  "status": "healthy",
  "environment": "development",
  "database": "connected",
  "upload_dir": "./uploads"
}
```

### Check Frontend
Open http://localhost:3000 - should see login page

### Check MongoDB
```bash
mongosh
> show dbs
> use collected_capital
> show collections
```

---

## 📊 API Documentation

Once backend is running, visit:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

Try the API directly from Swagger UI!

---

## 🐛 Troubleshooting

### Backend won't start

**Error: `ModuleNotFoundError`**
```bash
# Make sure virtual environment is activated
source venv/bin/activate  # or venv\Scripts\activate on Windows
pip install -r requirements.txt
```

**Error: `MongoDB connection failed`**
```bash
# Check if MongoDB is running
docker ps  # if using Docker
# or
mongosh  # try to connect
```

**Error: `OpenAI API key invalid`**
- Check your `.env` file
- Make sure API key starts with `sk-proj-`
- No quotes around the key

### Frontend won't start

**Error: `Module not found`**
```bash
rm -rf node_modules package-lock.json
npm install
```

**Error: `Can't connect to backend`**
- Check backend is running on port 8000
- Check `.env.local` has correct URL
- Check CORS is configured in backend

### MongoDB issues

**Can't connect to MongoDB**
```bash
# If using Docker
docker start mongodb

# If local installation
# macOS
brew services start mongodb-community
# Ubuntu
sudo systemctl start mongod
```

**Port 27017 already in use**
```bash
# Find what's using the port
lsof -i :27017  # macOS/Linux
netstat -ano | findstr :27017  # Windows

# Kill the process or use different port
```

---

## 🎯 Next Steps

### 1. Test File Upload
1. Go to Client Portal
2. Click "Upload Documents"
3. Upload a financial chart (PNG/JPEG)
4. See it in the documents list

### 2. Test AI Chat
1. Go to "Chat IA" tab
2. Upload a chart
3. Ask: "What do you see in this chart?"
4. Get AI analysis

### 3. Test Financial Analysis
1. Upload multiple financial documents
2. Click "Analyze Documents"
3. Select analysis type
4. Get comprehensive analysis

### 4. Explore API
1. Visit http://localhost:8000/docs
2. Try different endpoints
3. See request/response examples

---

## 📚 Learn More

- **Backend Details**: [backend/README.md](backend/README.md)
- **Deployment Guide**: [DEPLOYMENT.md](DEPLOYMENT.md)
- **Architecture**: [ARCHITECTURE.md](ARCHITECTURE.md)
- **FastAPI Summary**: [BACKEND_FASTAPI_SUMMARY.md](BACKEND_FASTAPI_SUMMARY.md)

---

## 🛑 Stopping the Application

### Stop Backend
Press `Ctrl+C` in the backend terminal

### Stop Frontend
Press `Ctrl+C` in the frontend terminal

### Stop MongoDB (Docker)
```bash
docker stop mongodb
```

### Stop MongoDB (Local)
```bash
# macOS
brew services stop mongodb-community
# Ubuntu
sudo systemctl stop mongod
```

---

## 🔄 Restarting

### Backend
```bash
cd backend
source venv/bin/activate  # or venv\Scripts\activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend
```bash
npm run dev
```

### MongoDB (Docker)
```bash
docker start mongodb
```

---

## 💡 Pro Tips

1. **Keep terminals organized**: Use 3 separate terminals (MongoDB, Backend, Frontend)
2. **Use Docker for MongoDB**: Easiest way to get started
3. **Check logs**: If something fails, read the error messages
4. **Test API first**: Use Swagger UI to test backend before frontend
5. **Use MongoDB Compass**: Visual tool to inspect database

---

## ✅ Checklist

- [ ] Python 3.11+ installed
- [ ] Node.js 18+ installed
- [ ] MongoDB running
- [ ] OpenAI API key obtained
- [ ] Backend dependencies installed
- [ ] Backend .env configured
- [ ] Backend running on port 8000
- [ ] Frontend dependencies installed
- [ ] Frontend .env.local configured
- [ ] Frontend running on port 3000
- [ ] Can access http://localhost:3000
- [ ] Can access http://localhost:8000/docs
- [ ] Can login to application
- [ ] Can upload files
- [ ] Can chat with AI

---

**🎉 Congratulations! You're ready to build amazing financial AI applications!**

