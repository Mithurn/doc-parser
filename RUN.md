# How to Run the Application

## ✅ Backend is Already Running!

The backend server is running on **http://localhost:4000**

## 🚀 Start the Frontend (New Terminal Window)

1. **Open a new terminal window** (keep the backend running)

2. Navigate to the frontend directory:
```bash
cd /Users/mithurnjeromme/upload-parse-preview/frontend
```

3. Start the frontend development server:
```bash
npm run dev
```

4. You should see output like:
```
  VITE v7.2.4  ready in 500 ms

  ➜  Local:   http://localhost:5173/
```

5. **Open your browser** and go to: **http://localhost:5173**

## 📤 Testing the Upload

1. On the landing page, you can:
   - **Drag and drop** a PDF or DOCX file into the upload area, OR
   - **Click** the upload area to browse for a file

2. Click **"Upload & Parse"** button

3. View the results showing:
   - Filename
   - Total pages (for PDFs)
   - All headings extracted from the document

## 🛑 Stopping the Servers

- **Backend**: Go to the terminal where it's running and press `Ctrl+C`
- **Frontend**: Go to the frontend terminal and press `Ctrl+C`

## 🔧 If Frontend Won't Start

If you get errors, make sure dependencies are installed:
```bash
cd /Users/mithurnjeromme/upload-parse-preview/frontend
npm install
```

## 📝 Quick Commands Summary

**Start Backend** (if not running):
```bash
cd backend && npm run dev
```

**Start Frontend**:
```bash
cd frontend && npm run dev
```

**View App**: Open http://localhost:5173 in your browser

---

That's it! Your app should be running. 🎉

