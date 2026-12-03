import { Router } from "express";
import { getAllHighlights, getHighlightsByPage, createHighlight, updateHighlight, deleteHighlight } from "../controllers/highlightController";
import { authenticate } from "../middleware/auth";
import { checkDb } from "../middleware/checkDb";

const router = Router();

router.get("/", authenticate, checkDb, getAllHighlights);
router.get("/:pageId", authenticate, checkDb, getHighlightsByPage);
router.post("/", authenticate, checkDb, createHighlight);
router.put("/:id", authenticate, checkDb, updateHighlight);
router.delete("/:id", authenticate, checkDb, deleteHighlight);

export default router;
