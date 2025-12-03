# Upload-Parse-Preview

A full-stack application for parsing PDF and DOCX files, extracting document structure, headings, and metadata. Built with a modern React frontend and Node.js/Express backend.

## Features

- 📄 **PDF & DOCX Support** - Upload and parse both PDF and DOCX files
- 📊 **Document Structure** - Extract headings hierarchy from documents
- 📑 **Page Count** - Get total page count for PDF files
- 🎨 **Beautiful UI** - Notion-inspired modern interface
- ⚡ **Fast Processing** - Quick parsing and instant results

## Tech Stack

### Frontend
- React 18
- Vite
- Modern CSS with Notion-inspired design

### Backend
- Node.js
- Express
- Multer (file uploads)
- pdf-parse (PDF parsing)
- mammoth (DOCX parsing)
- cheerio (HTML parsing)

## Getting Started

### Prerequisites

- Node.js 18+ and npm

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd upload-parse-preview
```

2. Install backend dependencies:
```bash
cd backend
npm install
```

3. Install frontend dependencies:
```bash
cd ../frontend
npm install
```

4. Set up environment variables:

Create `frontend/.env`:
```
VITE_API_URL=http://localhost:4000
```

### Running Locally

1. Start the backend server:
```bash
cd backend
npm run dev
```
Backend will run on `http://localhost:4000`

2. Start the frontend development server:
```bash
cd frontend
npm run dev
```
Frontend will run on `http://localhost:5173`

3. Open your browser and navigate to the frontend URL

## Project Structure

```
upload-parse-preview/
├── backend/
│   ├── index.js          # Express server and upload endpoint
│   ├── package.json
│   └── uploads/          # Temporary file storage (gitignored)
├── frontend/
│   ├── src/
│   │   ├── App.jsx       # Main React component
│   │   ├── App.css       # Styles
│   │   └── main.jsx      # Entry point
│   ├── package.json
│   └── .env              # Environment variables
├── PROJECT_STEPS.md      # Detailed step-by-step checklist
└── README.md
```

## API Endpoints

### POST /upload
Upload and parse a PDF or DOCX file.

**Request:**
- Method: POST
- Content-Type: multipart/form-data
- Body: FormData with `file` field

**Response:**
```json
{
  "filename": "example.pdf",
  "totalPages": 10,
  "headings": [
    {
      "level": "h1",
      "text": "Introduction"
    },
    {
      "level": "h2",
      "text": "Getting Started"
    }
  ]
}
```

### GET /health
Health check endpoint.

**Response:**
```json
{
  "status": "ok"
}
```

## Deployment

See `PROJECT_STEPS.md` for detailed deployment instructions to:
- Railway/Render (backend)
- Vercel (frontend)

## Development

### Backend
- Uses nodemon for hot-reloading in development
- File uploads are stored temporarily and deleted after processing
- Supports files up to 10MB

### Frontend
- Vite for fast development and building
- Responsive design
- Drag-and-drop file upload
- Real-time parsing feedback

## License

ISC

