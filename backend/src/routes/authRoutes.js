import { Router } from "express";
import {
  getDemoCredentials,
  getCurrentUser,
  login,
  logout,
  signup
} from "../controllers/authController.js";
import authMiddleware from "../middleware/auth.js";

const router = Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", logout);
router.get("/demo", getDemoCredentials);
router.get("/me", authMiddleware, getCurrentUser);

export default router;
