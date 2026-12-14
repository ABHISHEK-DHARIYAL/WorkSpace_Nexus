import { Request, Response } from "express";
import { DocParserService } from "../services/docParserService";
import { PdfFileService } from "../services/pdfFileService";
import { sendSuccess, sendError } from "../utils/response";
import { AuthRequest } from "../middleware/auth";

export class DocUploadController {
  static async getPdf(req: AuthRequest, res: Response) {
    try {
      const file = await PdfFileService.get(req.params.id, req.user.email);
      if (!file) return sendError(res, "PDF not found", 404);
      res.type("application/pdf").send(file);
    } catch (error: any) {
      console.error("PDF Fetch Error:", error);
      sendError(res, "Failed to load PDF");
    }
  }

  static async upload(req: AuthRequest, res: Response) {
    try {
      if (!req.file) {
        return sendError(res, "No file uploaded", 400);
      }

      const { buffer, originalname, mimetype } = req.file;
      const workspaceId = req.body.workspaceId;
      const projectId = req.body.projectId;
      if (projectId && mimetype !== "application/pdf") {
        return sendError(res, "Only PDF files can be added to a project", 400);
      }
      const addedToNexus = req.body.addedToNexus === "true" || req.body.addedToNexus === true;

      console.log(`[Upload Controller] Received file upload: ${originalname}, workspaceId: ${workspaceId}, addedToNexus: ${addedToNexus}`);

      const result = await DocParserService.parse(buffer, originalname, mimetype, req.user.email, {
        workspaceId,
        addedToNexus,
        projectId
      });

      sendSuccess(res, result, 201);
    } catch (error: any) {
      console.error("Upload Error:", error);
      sendError(res, error.message || "Failed to process document");
    }
  }
}
