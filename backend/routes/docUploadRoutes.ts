import { Router } from "express";
import multer from "multer";
import { DocUploadController } from "../controllers/docUploadController";
import { authenticate } from "../middleware/auth";
import { checkDb } from "../middleware/checkDb";

const router = Router();

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/msword",
      "application/pdf",
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Invalid file type. Only .doc and .docx are allowed."));
    }
  },
});

router.post("/upload", authenticate, checkDb, upload.single("file"), DocUploadController.upload);

router.get("/pdf/:id", authenticate, checkDb, DocUploadController.getPdf);

export default router;
