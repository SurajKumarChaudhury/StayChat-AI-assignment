# StayChat File Vault Assignment

Multi-user file vault app with a React frontend and an Express + MongoDB backend.

## Stack

- Frontend: React + Vite
- Backend: Node.js + Express
- Database: MongoDB Atlas
- File upload: `multer` with local disk storage
- Auth: JWT-based login/signup
- Deployment targets: Vercel for frontend, Render for backend

## Project Structure

```text
frontend/   React app
backend/    Express API
```

## Features

- Signup, login, logout
- Demo account shown on the login screen for reviewer access
- User-scoped files only
- Single-level folders
- Grid/list vault views
- Sort controls
- Upload progress
- Image preview
- Per-user storage usage meter
- Hard per-user quota of `100 MB`

## Backend API

Auth:
- `POST /auth/signup`
- `POST /auth/login`
- `GET /auth/me`

Folders:
- `GET /folders`
- `POST /folders`

Files:
- `POST /files` uploads a file using multipart form data with the field name `file`
- `GET /files` returns the current user’s files and usage summary
- `DELETE /files/:id` deletes a file and updates usage summary
- `GET /health` returns a health-check response

## Local Setup

### 1. Install dependencies

```powershell
cd backend
npm install
cd ..\frontend
npm install
```

If PowerShell blocks `npm`, use `npm.cmd install` instead.

### 2. Configure environment variables

Backend: create `backend/.env`

```env
PORT=5000
MONGODB_URI=your-mongodb-atlas-connection-string
CLIENT_URL=http://localhost:5173
JWT_SECRET=replace-with-a-long-random-secret
DEMO_USERNAME=reviewer
DEMO_PASSWORD=reviewer123
```

Frontend: create `frontend/.env`

```env
VITE_API_URL=http://localhost:5000
```

### Demo reviewer account

The backend seeds a demo account on startup using:

```env
DEMO_USERNAME=reviewer
DEMO_PASSWORD=reviewer123
```

Those same credentials are displayed on the login screen.

### 3. Run both apps

Backend:

```powershell
cd backend
npm run dev
```

Frontend:

```powershell
cd frontend
npm run dev
```

## MongoDB Atlas Setup

1. Create a free cluster.
2. Create a database user.
3. Add your IP address or temporarily allow `0.0.0.0/0` during development.
4. Copy the connection string and place it in `backend/.env` as `MONGODB_URI`.

## Render Backend Deployment

1. Push this repo to GitHub.
2. In Render, create a new `Web Service`.
3. Set the root directory to `backend`.
4. Build command: `npm install`
5. Start command: `npm start`
6. Add environment variables:
   - `MONGODB_URI`
   - `CLIENT_URL` with your Vercel frontend URL
   - `JWT_SECRET`
   - `DEMO_USERNAME`
   - `DEMO_PASSWORD`
   - `PORT` if needed
7. Deploy and note the public backend URL.

Important: this app stores files on the Render filesystem, which is not permanent across redeploys or restarts. That is acceptable for the assignment demo.

## Vercel Frontend Deployment

1. Import the repo in Vercel.
2. Set the root directory to `frontend`.
3. Add environment variable:
   - `VITE_API_URL` with your Render backend URL
4. Deploy and confirm uploads, listing, image previews, and deletes all work.

## Sample API Requests

Login:

```powershell
curl -X POST http://localhost:5000/auth/login -H "Content-Type: application/json" -d "{\"username\":\"reviewer\",\"password\":\"reviewer123\"}"
```

List files:

```powershell
curl http://localhost:5000/files -H "Authorization: Bearer <token>"
```

Upload a file:

```powershell
curl -X POST http://localhost:5000/files -H "Authorization: Bearer <token>" -F "file=@C:\path\to\image.png"
```

Delete a file:

```powershell
curl -X DELETE http://localhost:5000/files/<file-id> -H "Authorization: Bearer <token>"
```
