import React, { useEffect, useRef, useState } from 'react';
import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

/** Returns the PDF reference if this page was imported from a PDF. */
export const getPdfRef = (content?: string) => {
  const m = content?.match(/<div data-pdf="([^"]+)" data-page="(\d+|all)"><\/div>/);
  return m ? { id: m[1], page: m[2] === 'all' ? ('all' as const) : Number(m[2]) } : null;
};

// One download per file, shared by all of its pages.
const files = new Map<string, Promise<pdfjs.PDFDocumentProxy>>();

const loadPdf = (id: string) => {
  const token = localStorage.getItem('token');
  const key = `${id}:${token}`;
  let doc = files.get(key);
  if (!doc) {
    doc = fetch(`${import.meta.env.VITE_API_URL || '/api'}/docs/pdf/${encodeURIComponent(id)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`Request failed (${res.status})`);
        return pdfjs.getDocument({ data: await res.arrayBuffer() }).promise;
      });
    files.set(key, doc);
    doc.catch(() => files.delete(key));
  }
  return doc;
};

const PdfSheet: React.FC<{ id: string; page: number }> = ({ id, page }) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(boxRef.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!width) return;
    let cancelled = false;
    let task: pdfjs.RenderTask | undefined;
    setError('');
    loadPdf(id)
      .then(async (doc) => {
        const pdfPage = await doc.getPage(page);
        const canvas = canvasRef.current;
        if (cancelled || !canvas) return;
        const scale = (width / pdfPage.getViewport({ scale: 1 }).width) * (window.devicePixelRatio || 1);
        const viewport = pdfPage.getViewport({ scale });
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        task = pdfPage.render({ canvas, viewport });
        await task.promise;
      })
      .catch((e) => {
        if (!cancelled && e?.name !== 'RenderingCancelledException') setError(e.message);
      });
    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [id, page, width]);

  return (
    <div ref={boxRef} className="w-full">
      {error && <p role="alert">Could not show this PDF page: {error}. Reload to try again.</p>}
      <canvas ref={canvasRef} className="w-full h-auto bg-white shadow-sm" aria-label={`PDF page ${page}`} />
    </div>
  );
};

/** Shows one sheet, or the whole file as one continuous scrolling page. */
const PdfPage: React.FC<{ id: string; page: number | 'all' }> = ({ id, page }) => {
  const [count, setCount] = useState(1);
  useEffect(() => {
    if (page === 'all') loadPdf(id).then((doc) => setCount(doc.numPages)).catch(() => {});
  }, [id, page]);
  if (page !== 'all') return <PdfSheet id={id} page={page} />;
  return (
    <div className="w-full flex flex-col gap-4">
      {Array.from({ length: count }, (_, i) => <PdfSheet key={`${id}-${i}`} id={id} page={i + 1} />)}
    </div>
  );
};

export default PdfPage;
