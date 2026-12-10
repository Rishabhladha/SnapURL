import express from "express";
import { deleteUrl, updateUrl } from "../controller/url.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = express.Router();

router.put("/:id", authMiddleware, updateUrl);
router.delete("/:id", authMiddleware, deleteUrl);

export default router;
