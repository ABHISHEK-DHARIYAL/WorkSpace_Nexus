import { collection, getDocs, addDoc, setDoc, updateDoc, deleteDoc, doc, query, where, db } from '../config/firebase';
import { IHighlightRepository, HighlightRecord } from './IHighlightRepository';

const COLLECTION = 'highlights';

export class HighlightRepository implements IHighlightRepository {
  async findAll(): Promise<HighlightRecord[]> {
    const snapshot = await getDocs(collection(db, COLLECTION));
    return snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as any) })) as HighlightRecord[];
  }

  async findByPage(pageId: string): Promise<HighlightRecord[]> {
    const snapshot = await getDocs(query(collection(db, COLLECTION), where('pageId', '==', pageId)));
    return snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as any) })) as HighlightRecord[];
  }

  async create(data: Omit<HighlightRecord, 'id'> & { id?: string }): Promise<HighlightRecord> {
    const { id: clientId, ...rest } = data;
    if (clientId) {
      await setDoc(doc(db, COLLECTION, clientId), rest);
      return { id: clientId, ...rest } as HighlightRecord;
    }
    const docRef = await addDoc(collection(db, COLLECTION), rest);
    return { id: docRef.id, ...rest } as HighlightRecord;
  }

  async update(id: string, data: Partial<HighlightRecord>): Promise<HighlightRecord> {
    const docRef = doc(db, COLLECTION, id);
    const updateData = { ...data, updatedAt: new Date().toISOString() };
    await updateDoc(docRef, updateData);
    return { id, ...updateData } as HighlightRecord;
  }

  async delete(id: string): Promise<void> {
    await deleteDoc(doc(db, COLLECTION, id));
  }
}
