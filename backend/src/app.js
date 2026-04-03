import cors from "cors";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import authRoutes from "./routes/authRoutes.js";
import fileRoutes from "./routes/fileRoutes.js";
import folderRoutes from "./routes/folderRoutes.js";

const app = express();
app.set("trust proxy", 1);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDirectory = path.resolve(__dirname, "../uploads");

const allowedOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origin not allowed by CORS"));
    }
  })
);

app.use(express.json({ limit: "2mb" }));
app.use("/uploads", express.static(uploadsDirectory));

app.get("/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.get("/", (_request, response) => {
  response.json({
    name: "File Vault API",
    endpoints: {
      auth: "POST /auth/signup, POST /auth/login, GET /auth/me",
      folders: "GET /folders, POST /folders",
      upload: "POST /files",
      list: "GET /files",
      delete: "DELETE /files/:id"
    }
  });
});

app.use("/auth", authRoutes);
app.use("/folders", folderRoutes);
app.use("/files", fileRoutes);

app.use((error, _request, response, _next) => {
  if (error.code === "LIMIT_FILE_SIZE") {
    return response.status(400).json({
      message: "File size exceeds the 10 MB limit."
    });
  }

  const statusCode = error.statusCode || 500;

  response.status(statusCode).json({
    message: error.message || "Unexpected server error"
  });
});

export default app;
