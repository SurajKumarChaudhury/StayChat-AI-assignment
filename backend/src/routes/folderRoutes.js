import { Router } from "express";
import { createFolder, getFolders } from "../controllers/folderController.js";
import authMiddleware from "../middleware/auth.js";

const router = Router();

router.use(authMiddleware);
router.get("/", getFolders);
router.post("/", createFolder);

export default router;

