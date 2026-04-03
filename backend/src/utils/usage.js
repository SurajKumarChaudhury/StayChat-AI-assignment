import mongoose from "mongoose";
import FileRecord from "../models/FileRecord.js";
import User from "../models/User.js";

export const calculateUserUsage = async (userId) => {
  const [usage] = await FileRecord.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId) } },
    { $group: { _id: null, totalBytes: { $sum: "$size" } } }
  ]);

  return usage?.totalBytes || 0;
};

export const reconcileUserUsage = async (userId) => {
  const usedBytes = await calculateUserUsage(userId);

  await User.findByIdAndUpdate(userId, {
    $set: { usedBytes }
  });

  return usedBytes;
};

