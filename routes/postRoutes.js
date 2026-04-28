import express from "express";
import { createPost, getPosts, deletePost } from "../controllers/postController.js";
import authMiddleware from "../middleware/authMiddleware.js"; // Import your JWT verifier

const router = express.Router();

router.post("/", authMiddleware, createPost);       // [cite: 56]
router.get("/", getPosts);                          // [cite: 57]
router.delete("/:id", authMiddleware, deletePost);  // [cite: 59]

export default router;