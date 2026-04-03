import mongoose from "mongoose";

const fileRecordSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    size: {
      type: Number,
      required: true,
      min: 0
    },
    type: {
      type: String,
      required: true,
      trim: true
    },
    storageName: {
      type: String,
      required: true
    },
    relativePath: {
      type: String,
      required: true
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model("FileRecord", fileRecordSchema);

