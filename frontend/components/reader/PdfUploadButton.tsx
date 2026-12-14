import React, { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import api from '../../services/api/client';

/** Adds a PDF to the open project as one new page. */
const PdfUploadButton: React.FC<{ projectId: string; nexus?: boolean; onAdded: (result: any) => void }> = ({ projectId, nexus, onAdded }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const upload = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('projectId', projectId);
      form.append('addedToNexus', String(!!nexus));
      const { data } = await api.post('/docs/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } });
      Object.keys(localStorage).filter((k) => k.startsWith('api_cache:')).forEach((k) => localStorage.removeItem(k));
      onAdded(data);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to upload the PDF');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <>
      <input ref={inputRef} type="file" accept="application/pdf" hidden onChange={(e) => upload(e.target.files?.[0])} />
      <button type="button" disabled={busy} onClick={() => inputRef.current?.click()}
        className="self-end mb-3 px-4 py-2 bg-black text-white rounded-xl text-xs font-black inline-flex items-center gap-1.5 disabled:opacity-50">
        <Upload size={14} /> {busy ? 'Uploading…' : 'Upload PDF here'}
      </button>
    </>
  );
};

export default PdfUploadButton;
