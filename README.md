# FinTrust AI — Financial Document RAG Assistant

FinTrust AI is a Retrieval-Augmented Generation (RAG) assistant designed to analyze multi-page financial documents (PDFs and Word files). It parses uploaded documents, stores chunks in a local vector database, and uses Google Gemini to answer user questions with citations. It also includes an administrator telemetry dashboard for tracking user activities and document statistics.

---

## 📂 Project Structure

```
├── backend/                  # FastAPI Application
│   ├── app/
│   │   ├── api/              # API Endpoints (Auth, Documents, Chat, Admin)
│   │   ├── core/             # Security and Configuration
│   │   ├── db/               # SQLite Models and Database Session
│   │   ├── services/         # Document parsing, RAG index, and LLM connection
│   │   └── main.py           # FastAPI entrypoint
│   └── requirements.txt      # Python packages
│
├── frontend/                 # React Application (Vite + TailwindCSS)
│   ├── src/
│   │   ├── components/       # Decomposed dashboard components
│   │   ├── pages/            # View Pages (Landing, Login, User & Admin Dashboards)
│   │   └── main.jsx          # Entrypoint
│   └── package.json          # Node dependencies
```

---

## 🛠️ Tech Stack

*   **Frontend**: React 19, Vite, TailwindCSS, Zustand (State Management), Framer Motion (Animations), Axios.
*   **Backend**: FastAPI, SQLite (User data), SQLAlchemy (ORM), ChromaDB (Vector database), Google GenAI SDK.

---

## ⚙️ Running Locally

### 1. Configure Environment Variables
Create a `.env` file inside the `backend` folder:
```ini
SECRET_KEY=your_jwt_signing_key_here
GEMINI_API_KEY=your_google_ai_studio_api_key
```

### 2. Run the Backend
```bash
cd backend
python -m venv venv

# Activate venv
# Windows:
.\venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies and start server
pip install -r requirements.txt
uvicorn app.main:app --reload
```
The API docs will be available at `http://localhost:8000/docs`.

### 3. Run the Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173/` in your browser.

---

## 📊 Admin Dashboard Setup
1. Open the API documentation at `http://localhost:8000/docs`.
2. Use the `/api/admin/seed-admin` POST endpoint to create your admin user.
3. Log in through the frontend using the **Admin** toggle on the login page.
