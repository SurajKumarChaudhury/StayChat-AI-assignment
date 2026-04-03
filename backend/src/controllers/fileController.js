import fs from "fs/promises";
import mongoose from "mongoose";
import path from "path";
import { fileURLToPath } from "url";
import FileRecord from "../models/FileRecord.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDirectory = path.resolve(__dirname, "../../uploads");

const buildFileUrl = (request, relativePath) => {
  const normalizedPath = relativePath.replace(/\\/g, "/");
  return `${request.protocol}://${request.get("host")}/${normalizedPath}`;
};

export const uploadFile = async (request, response) => {
  if (!request.file) {
    return response.status(400).json({ message: "A file upload is required." });
  }

  const createdFile = await FileRecord.create({
    name: request.file.originalname,
    size: request.file.size,
    type: request.file.mimetype || "application/octet-stream",
    storageName: request.file.filename,
    relativePath: `uploads/${request.file.filename}`
  });

  return response.status(201).json({
    id: createdFile.id,
    name: createdFile.name,
    size: createdFile.size,
    type: createdFile.type,
    createdAt: createdFile.createdAt,
    url: buildFileUrl(request, createdFile.relativePath)
  });
};

export const getFiles = async (request, response) => {
  const files = await FileRecord.find().sort({ createdAt: -1 }).lean();

  response.json(
    files.map((file) => ({
      id: file._id.toString(),
      name: file.name,
      size: file.size,
      type: file.type,
      createdAt: file.createdAt,
      url: buildFileUrl(request, file.relativePath)
    }))
  );
};

export const deleteFile = async (request, response) => {
  const { id } = request.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return response.status(400).json({ message: "Invalid file id." });
  }

  const file = await FileRecord.findById(id);

  if (!file) {
    return response.status(404).json({ message: "File not found." });
  }

  const targetPath = path.join(uploadsDirectory, file.storageName);

  await fs.unlink(targetPath).catch((error) => {
    if (error.code !== "ENOENT") {
      throw error;
    }
  });

  await file.deleteOne();

  response.json({
    message: "File deleted successfully.",
    id
  });
};
