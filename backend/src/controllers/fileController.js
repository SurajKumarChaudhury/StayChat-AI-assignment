import fs from "fs/promises";
import mongoose from "mongoose";
import path from "path";
import { fileURLToPath } from "url";
import { FILE_QUOTA_BYTES } from "../config/constants.js";
import Folder from "../models/Folder.js";
import FileRecord from "../models/FileRecord.js";
import User from "../models/User.js";
import { reconcileUserUsage } from "../utils/usage.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDirectory = path.resolve(__dirname, "../../uploads");

const buildFileUrl = (request, relativePath) => {
  const normalizedPath = relativePath.replace(/\\/g, "/");
  return `${request.protocol}://${request.get("host")}/${normalizedPath}`;
};

const mapFile = (request, file) => ({
  id: file._id.toString(),
  name: file.name,
  size: file.size,
  type: file.type,
  createdAt: file.createdAt,
  url: buildFileUrl(request, file.relativePath),
  folder: file.folderId
    ? {
        id: file.folderId._id.toString(),
        name: file.folderId.name
      }
    : null
});

export const uploadFile = async (request, response) => {
  if (!request.file) {
    return response.status(400).json({ message: "A file upload is required." });
  }

  const selectedFolderId = request.body.folderId || "";
  let folder = null;

  if (selectedFolderId) {
    if (!mongoose.Types.ObjectId.isValid(selectedFolderId)) {
      await fs.unlink(request.file.path).catch(() => {});
      return response.status(400).json({ message: "Invalid folder id." });
    }

    folder = await Folder.findOne({
      _id: selectedFolderId,
      userId: request.user.id
    });

    if (!folder) {
      await fs.unlink(request.file.path).catch(() => {});
      return response.status(404).json({ message: "Folder not found." });
    }
  }

  const usedBytes = await reconcileUserUsage(request.user.id);
  const updatedUser = await User.findOneAndUpdate(
    {
      _id: request.user.id,
      usedBytes: { $lte: FILE_QUOTA_BYTES - request.file.size }
    },
    {
      $inc: { usedBytes: request.file.size }
    },
    {
      new: true
    }
  ).lean();

  if (!updatedUser) {
    await fs.unlink(request.file.path).catch(() => {});
    return response.status(400).json({
      message: "Storage limit exceeded for this account."
    });
  }

  let createdFile;

  try {
    createdFile = await FileRecord.create({
      name: request.file.originalname,
      size: request.file.size,
      type: request.file.mimetype || "application/octet-stream",
      userId: request.user.id,
      folderId: folder?._id || null,
      storageName: request.file.filename,
      relativePath: `uploads/${request.file.filename}`
    });
  } catch (error) {
    await User.findByIdAndUpdate(request.user.id, {
      $inc: { usedBytes: -request.file.size }
    });
    throw error;
  }

  const populatedFile = await FileRecord.findById(createdFile._id).populate("folderId", "name").lean();

  return response.status(201).json({
    file: mapFile(request, populatedFile),
    usage: {
      usedBytes: updatedUser.usedBytes,
      limitBytes: FILE_QUOTA_BYTES
    }
  });
};

export const getFiles = async (request, response) => {
  const { folderId } = request.query;
  const query = {
    userId: request.user.id
  };

  if (folderId) {
    if (!mongoose.Types.ObjectId.isValid(folderId)) {
      return response.status(400).json({ message: "Invalid folder filter." });
    }

    query.folderId = folderId;
  }

  const files = await FileRecord.find(query)
    .populate("folderId", "name")
    .sort({ createdAt: -1 })
    .lean();
  const usedBytes = await reconcileUserUsage(request.user.id);

  response.json({
    files: files.map((file) => mapFile(request, file)),
    usage: {
      usedBytes,
      limitBytes: FILE_QUOTA_BYTES
    }
  });
};

export const deleteFile = async (request, response) => {
  const { id } = request.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return response.status(400).json({ message: "Invalid file id." });
  }

  const file = await FileRecord.findOne({
    _id: id,
    userId: request.user.id
  });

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
  const usedBytes = await reconcileUserUsage(request.user.id);

  response.json({
    message: "File deleted successfully.",
    id,
    usage: {
      usedBytes,
      limitBytes: FILE_QUOTA_BYTES
    }
  });
};
