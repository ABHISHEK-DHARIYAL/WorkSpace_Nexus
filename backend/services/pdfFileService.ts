import { db, collection, addDoc, getDocs, query, where, deleteDoc } from "../config/firebase";

const COLLECTION = "pdf_files";
// Firestore documents are limited to 1 MiB, so the file is split into chunks.
const CHUNK = 700 * 1024;

export class PdfFileService {
  static async save(fileId: string, projectId: string, owner: string, file: Buffer) {
    for (let i = 0; i * CHUNK < file.length; i++) {
      await addDoc(collection(db, COLLECTION), {
        fileId,
        projectId,
        owner,
        index: i,
        data: file.subarray(i * CHUNK, (i + 1) * CHUNK).toString("base64"),
      });
    }
  }

  private static async chunks(field: "fileId" | "projectId", id: string) {
    const snap = await getDocs(query(collection(db, COLLECTION), where(field, "==", id)));
    return snap.docs;
  }

  static async get(id: string, owner: string): Promise<Buffer | null> {
    // Files saved before fileId existed are addressed by their projectId.
    let docs = await this.chunks("fileId", id);
    if (!docs.length) docs = (await this.chunks("projectId", id)).filter((d: any) => !d.data().fileId);
    const parts = docs
      .map((d: any) => d.data())
      .filter((d: any) => d.owner === owner)
      .sort((a: any, b: any) => a.index - b.index);
    if (!parts.length) return null;
    return Buffer.concat(parts.map((p: any) => Buffer.from(p.data, "base64")));
  }

  static async delete(projectId: string) {
    await Promise.all((await this.chunks("projectId", projectId)).map((d: any) => deleteDoc(d.ref)));
  }
}
