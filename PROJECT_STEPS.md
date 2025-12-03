# Upload-Parse-Preview — Step-by-step Checklist

This file is a single-file, sequential checklist you can follow from **boilerplate → running locally → deployment**. Copy it into your repo as `PROJECT_STEPS.md` if you like.

---

## Quick overview

You will build a small full‑stack app:

* Backend: Node + Express `/upload` endpoint that accepts PDF/DOCX and returns `{ filename, totalPages, headings }`.

* Frontend: React (Vite) single-page UI to upload files and display parsed data.

* Deploy: Backend to Railway or Render; Frontend to Vercel (or serve frontend from backend).

Follow these steps one by one.

---

## A — Repo & boilerplate

1. ✅ Create a new folder for the project and initialize a git repo.

```bash
mkdir upload-parse-preview
cd upload-parse-preview
git init
```

2. ✅ Create two top-level folders: `backend/` and `frontend/`.

```bash
mkdir backend frontend
```

3. (Optional) create a `README.md` at the root describing the project.

---

## B — Backend setup (Node + Express)

Follow these commands inside the `backend` folder.

1. ✅ Initialize npm and install dependencies.

```bash
cd backend
npm init -y
npm i express multer pdf-parse mammoth cheerio cors
npm i -D nodemon
```

2. ✅ Create `index.js` and paste the server code (you can use the code provided in the project spec). Key behaviors:

* `POST /upload` accepts single file under field name `file`.
* Uses `pdf-parse` for PDFs and `mammoth` + `cheerio` for DOCX.
* Cleans up uploaded file.

3. ✅ Add scripts to `package.json`.

```json
"scripts": {
  "start": "node index.js",
  "dev": "nodemon index.js"
}
```

4. Create `.gitignore` and ignore `node_modules/` and `uploads/`.

```
node_modules
uploads
.env
```

5. Quick local test:

```bash
npm run dev
# server will run at http://localhost:4000
```

Use a tool like Postman or `curl` to POST a PDF to `http://localhost:4000/upload` with field `file`.

Example `curl`:

```bash
curl -X POST -F "file=@/path/to/file.pdf" http://localhost:4000/upload
```

If you get JSON with `filename`, `totalPages`, and `headings`, backend is working.

---

## C — Frontend setup (React + Vite)

Do this inside the `frontend` folder.

1. Create a Vite + React app (recommended):

```bash
cd ../frontend
npm create vite@latest . -- --template react
npm install
```

2. Replace `src/App.jsx`, `src/main.jsx`, and `src/styles.css` with the minimal UI code from the project spec.

3. Update `package.json` scripts (Vite creates them already):

```json
"scripts": {
  "dev": "vite",
  "build": "vite build",
  "preview": "vite preview"
}
```

4. Add a quick `.env` to set the backend URL for development if you like (Vite uses `VITE_` prefix):

```
VITE_API_URL=http://localhost:4000
```

In your code use `import.meta.env.VITE_API_URL` as the base API URL.

5. Run frontend locally:

```bash
npm run dev
# open the URL shown (e.g. http://localhost:5173)
```

6. Test: choose a PDF/DOCX in the UI and click upload. The UI should display the parsed results.

---

## D — Connect frontend to backend (CORS & env)

1. ✅ Ensure backend uses CORS (install `cors` and `app.use(require('cors')())`).

2. In frontend fetch requests, use the environment variable (`VITE_API_URL`) as the base URL.

Example:

```js
const res = await fetch(`${import.meta.env.VITE_API_URL}/upload`, { method: 'POST', body: fd });
```

3. Re-run both apps and verify local flow.

---

## E — Add small extras (optional but recommended)

1. ✅ Limit file size using multer options.

2. ✅ Validate file extensions on server before parsing.

3. Add clearer UI states (loading spinner, success, error messages).

4. Add basic readme and license.

---

## F — Prepare for deployment

1. Create a production build of the frontend (Vite creates `dist`):

```bash
cd frontend
npm run build
```

2. Option A (recommended): Deploy frontend separately (Vercel) and backend separately (Railway/Render). This keeps things simple and free in many cases.

3. Option B: Serve frontend from backend by copying `dist` into backend and using `express.static()` to serve it. (Simpler single deploy but more configuration.)

---

## G — Deploy backend to Railway (or Render)

These instructions are for Railway; Render is similar.

1. Commit and push your repo to GitHub.

2. Create a Railway account and start a new Project → Deploy from GitHub.

3. Link the repository and choose the backend folder as the service root.

4. Railway auto-detects `npm install` and `npm start`. If not, set the start command to `node index.js` and the build command to `npm install`.

5. ✅ Ensure the service uses `PORT` environment variable — no extra configuration needed in code (`process.env.PORT || 4000`).

6. Deploy — note the generated base URL (e.g. `https://your-railway-url.up.railway.app`).

If using Render, create a web service, link repo, set build and start commands accordingly.

**Important**: Railway and Render create ephemeral file systems. Don't rely on uploaded files being persisted.

---

## H — Deploy frontend to Vercel

1. Create a Vercel account and import the `frontend` project from GitHub (or the monorepo root and set the root to `/frontend`).

2. Set build command: `npm run build`. Output directory: `dist`.

3. Add an Environment Variable `VITE_API_URL` set to your backend URL (the Railway/Render URL).

4. Deploy and note the frontend URL.

---

## I — Test production flow

1. Open the frontend URL, upload a sample PDF/DOCX and confirm the backend returns the correct JSON.

2. Inspect network calls (browser DevTools) to ensure the frontend hits your deployed backend and CORS is ok.

3. If errors, check backend logs on Railway/Render and fix.

---

## J — (Optional) Single-repo deploy: serve frontend from backend

If you prefer a single deployment:

1. In `frontend`, run `npm run build` to create `dist`.

2. Copy or set CI to move `frontend/dist` into `backend/public` during deploy.

3. In `backend/index.js` add:

```js
app.use(express.static(path.join(__dirname, 'public')));
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
```

4. Deploy backend (which now also serves the frontend) to Railway/Render.

---

## K — Docker (optional) — backend container

Create `Dockerfile` in `backend/` for a simple Node container:

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY . .
EXPOSE 4000
CMD ["node", "index.js"]
```

Build and test locally (optional):

```bash
docker build -t upload-parse-backend .
docker run -p 4000:4000 upload-parse-backend
```

You can then deploy Docker to many platforms.

---

## L — Git workflow & commits

Make logical commits as you implement features. Example commit sequence:

* `init: repo structure backend + frontend`
* `feat(backend): add upload endpoint + pdf/docx parsing`
* `feat(frontend): add upload UI and display results`
* `chore: add README and deploy configs`

Push to GitHub once you have a working demo.

---

## M — Loom 1-minute script checklist

Record a short Loom (approx 60s) following this outline:

* 0–10s: Quick intro and goal.
* 10–25s: Show backend `index.js`, mention `/upload`, libraries used (`multer`, `pdf-parse`, `mammoth`, `cheerio`).
* 25–45s: Show frontend, upload flow and result display.
* 45–60s: Mention deploy URLs and where code is on GitHub.

Tip: Have the server and frontend running, and a demo file ready to upload.

---

## N — Troubleshooting common issues

* `CORS errors`: add and enable `cors()` in backend.
* `pdf-parse doesn't return pages`: some PDF streams don't expose page counts — fine to return `null`.
* `DOCX headings missing`: ensure DOCX is not a protected file and `mammoth` conversion succeeds.
* `Deployment errors`: check build logs on the platform, ensure correct root folders and commands.

---

## O — Security & production recommendations (short)

* Validate and sanitize uploads; limit size and types.
* Store uploads in S3 instead of local filesystem.
* Add authentication if deploying public endpoint.
* Add logging, monitoring, and rate limiting.

---

## P — Done! 🎉

Follow each numbered step in this file in order. If you want, I can now generate the exact files (backend `index.js`, frontend files, Dockerfile, Procfile) into the canvas for you to copy — or produce a ready-to-upload ZIP. Which would you like?

