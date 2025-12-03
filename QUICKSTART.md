# Quick Start Guide

## Prerequisites

Make sure you have Node.js 18+ installed. Check with:
```bash
node --version
npm --version
```

## Running the Application

You need **two terminal windows** - one for the backend and one for the frontend.

### Terminal 1: Start Backend Server

```bash
cd backend
npm install  # Only needed the first time
npm run dev
```

You should see:
```
Server running on port 4000
```

### Terminal 2: Start Frontend

```bash
cd frontend
npm install  # Only needed the first time
npm run dev
```

You should see something like:
```
  VITE v7.2.4  ready in 500 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

### Open in Browser

Open http://localhost:5173 in your browser.

## Testing the Upload

1. Click or drag a PDF or DOCX file into the upload area
2. Click "Upload & Parse"
3. View the results showing filename, page count, and headings

## Troubleshooting

### Backend won't start
- Make sure port 4000 is not in use
- Check that all dependencies are installed: `cd backend && npm install`

### Frontend can't connect to backend
- Make sure backend is running on port 4000
- Check that `frontend/.env` exists with: `VITE_API_URL=http://localhost:4000`

### Port already in use
- Change the backend port in `backend/index.js`: `const PORT = process.env.PORT || 4000;`
- Update `frontend/.env` with the new port

## Stopping the Servers

Press `Ctrl+C` in each terminal window to stop the servers.

