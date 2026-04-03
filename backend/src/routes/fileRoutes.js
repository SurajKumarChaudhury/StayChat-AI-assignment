import { Router } from "express";
import { deleteFile, getFiles, uploadFile } from "../controllers/fileController.js";
import upload from "../middleware/upload.js";

const router = Router();

router.get("/", getFiles);
router.post("/", upload.single("file"), uploadFile);
router.delete("/:id", deleteFile);

export default router;

