import { Router } from "express";
import { deleteFile, getFiles, uploadFile } from "../controllers/fileController.js";
import authMiddleware from "../middleware/auth.js";
import upload from "../middleware/upload.js";

const router = Router();

router.use(authMiddleware);
router.get("/", getFiles);
router.post("/", upload.single("file"), uploadFile);
router.delete("/:id", deleteFile);

export default router;

