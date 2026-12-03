export interface HighlightRecord {
  id: string;
  listingId: string;
  pageId: string;
  userId: string;
  text: string;
  color: string;
  annotationType: string;
  style: string;
  startOffset: number;
  endOffset: number;
  selectedRange: any;
  note?: string;
  createdAt: string;
  updatedAt: string;
  [key: string]: any;
}

export interface IHighlightRepository {
  findAll(): Promise<HighlightRecord[]>;
  findByPage(pageId: string): Promise<HighlightRecord[]>;
  /** `data.id`, if present, is used as the Firestore doc ID (so the client can link a
   *  DOM highlight span to its record via a matching `data-highlight-id`) instead of
   *  an auto-generated one. */
  create(data: Omit<HighlightRecord, 'id'> & { id?: string }): Promise<HighlightRecord>;
  update(id: string, data: Partial<HighlightRecord>): Promise<HighlightRecord>;
  delete(id: string): Promise<void>;
}
