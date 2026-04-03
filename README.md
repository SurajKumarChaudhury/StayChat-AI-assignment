# StayChat File Vault Assignment

Full-stack file upload app with a React frontend and an Express + MongoDB backend.

## Stack

- Frontend: React + Vite
- Backend: Node.js + Express
- Database: MongoDB Atlas
- File upload: `multer` with local disk storage
- Deployment targets: Vercel for frontend, Render for backend

## Project Structure

```text
frontend/   React app
backend/    Express API
```

## Backend API

- `POST /files` uploads a file using multipart form data with the field name `file`
- `GET /files` returns all files with metadata
- `DELETE /files/:id` deletes a file and its metadata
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
```

Frontend: create `frontend/.env`

```env
VITE_API_URL=http://localhost:5000
```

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

List files:

```powershell
curl http://localhost:5000/files
```

Upload a file:

```powershell
curl -X POST http://localhost:5000/files -F "file=@C:\path\to\image.png"
```

Delete a file:

```powershell
curl -X DELETE http://localhost:5000/files/<file-id>
```
