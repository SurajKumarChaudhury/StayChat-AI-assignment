import Folder from "../models/Folder.js";

export const getFolders = async (request, response) => {
  const folders = await Folder.find({ userId: request.user.id }).sort({ name: 1 }).lean();

  response.json(
    folders.map((folder) => ({
      id: folder._id.toString(),
      name: folder.name,
      createdAt: folder.createdAt
    }))
  );
};

export const createFolder = async (request, response) => {
  const name = (request.body.name || "").trim();

  if (!name) {
    return response.status(400).json({ message: "Folder name is required." });
  }

  try {
    const folder = await Folder.create({
      name,
      userId: request.user.id
    });

    return response.status(201).json({
      id: folder._id.toString(),
      name: folder.name,
      createdAt: folder.createdAt
    });
  } catch (error) {
    if (error.code === 11000) {
      return response.status(409).json({ message: "Folder name already exists." });
    }

    throw error;
  }
};

