import React, { useState, useEffect, useRef } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { BookOpen, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Maximize2, ArrowLeft, Sparkles } from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export function StudyReaderSection() {
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState(['Nursery / KG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5']);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeBook, setActiveBook] = useState(null);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState('');
  const [flipDir, setFlipDir] = useState('');
  const [loading, setLoading] = useState(true);

  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const readerWrapperRef = useRef(null);
  const renderTaskRef = useRef(null);

  const toggleFullscreen = () => {
    const el = readerWrapperRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (el.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    }
  };

  useEffect(() => {
    fetch('/api/study-books')
      .then((r) => (r.ok ? r.json() : { books: [], categories: [] }))
      .then((data) => {
        setBooks(Array.isArray(data.books) ? data.books : []);
        if (Array.isArray(data.categories) && data.categories.length > 0) {
          setCategories(data.categories);
        }
      })
      .catch((err) => console.warn('Failed to load study books:', err))
      .finally(() => setLoading(false));
  }, []);

  const getPdfSourceUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return `/api/study-books/proxy?url=${encodeURIComponent(url)}`;
    }
    return url;
  };

  // Load PDF document via pdfjs-dist when activeBook changes
  useEffect(() => {
    if (!activeBook || !activeBook.pdf_url) {
      setPdfDoc(null);
      setNumPages(0);
      return;
    }

    let cancelled = false;
    setPdfLoading(true);
    setPdfError('');
    setPdfDoc(null);
    setNumPages(0);

    const srcUrl = getPdfSourceUrl(activeBook.pdf_url);
    if (!srcUrl) {
      setPdfLoading(false);
      setPdfError('No PDF URL found for this book.');
      return;
    }

    const loadingTask = pdfjsLib.getDocument({ url: srcUrl });
    loadingTask.promise
      .then((doc) => {
        if (cancelled) return;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setPageNum(1);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('PDF load error:', err);
        setPdfError('Could not load this PDF directly. You can open it in a new tab using Fullscreen.');
      })
      .finally(() => {
        if (!cancelled) setPdfLoading(false);
      });

    return () => {
      cancelled = true;
      loadingTask.destroy().catch(() => {});
    };
  }, [activeBook]);

  // Render current page onto canvas
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;

    let cancelled = false;

    pdfDoc.getPage(pageNum).then((page) => {
      if (cancelled || !canvasRef.current) return;

      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      const containerWidth = containerRef.current ? containerRef.current.clientWidth - 24 : 600;
      const availableHeight = Math.max(360, window.innerHeight * 0.72);
      const unscaledViewport = page.getViewport({ scale: 1 });
      const fitWidthScale = containerWidth / unscaledViewport.width;
      const fitHeightScale = availableHeight / unscaledViewport.height;
      const baseScale = Math.min(1.5, fitWidthScale, fitHeightScale);
      const viewport = page.getViewport({ scale: baseScale * zoom });

      const outputScale = window.devicePixelRatio || 1;
      canvas.width = Math.floor(viewport.width * outputScale);
      canvas.height = Math.floor(viewport.height * outputScale);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      const transform = outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : null;

      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
      }

      const renderTask = page.render({
        canvasContext: context,
        transform,
        viewport
      });
      renderTaskRef.current = renderTask;

      renderTask.promise.catch((err) => {
        if (err?.name !== 'RenderingCancelledException') {
          console.error('Page render error:', err);
        }
      });
    });

    return () => {
      cancelled = true;
    };
  }, [pdfDoc, pageNum, zoom]);

  const filteredBooks = selectedCategory === 'All'
    ? books
    : books.filter((b) => b.category === selectedCategory);

  const openBook = (book) => {
    setActiveBook(book);
    setPageNum(1);
    setZoom(1);
  };

  const handlePrevBook = () => {
    if (!activeBook || filteredBooks.length < 2) return;
    const idx = filteredBooks.findIndex((b) => b.id === activeBook.id);
    const prevIdx = idx <= 0 ? filteredBooks.length - 1 : idx - 1;
    openBook(filteredBooks[prevIdx]);
  };

  const handleNextBook = () => {
    if (!activeBook || filteredBooks.length < 2) return;
    const idx = filteredBooks.findIndex((b) => b.id === activeBook.id);
    const nextIdx = idx >= filteredBooks.length - 1 ? 0 : idx + 1;
    openBook(filteredBooks[nextIdx]);
  };

  const getDrivePreviewUrl = (rawUrl) => {
    const driveMatch = rawUrl?.match(/drive\.google\.com\/file\/d\/([^/]+)/);
    return driveMatch ? `https://drive.google.com/file/d/${driveMatch[1]}/preview` : rawUrl;
  };

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#64748b', fontWeight: 700 }}>
        Loading Study Library...
      </div>
    );
  }

  // Interactive Page-by-Page Book Reader View
  if (activeBook) {
    return (
      <div ref={readerWrapperRef} style={{ background: '#ffffff', borderRadius: '20px', border: '1.5px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.06)' }}>
        {/* Top Reader Toolbar */}
        <div style={{ padding: '10px 14px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
            <button
              type="button"
              onClick={() => setActiveBook(null)}
              style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '6px 10px', fontWeight: 700, fontSize: '0.8rem', color: '#0f172a', display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}
            >
              <ArrowLeft size={14} /> Books
            </button>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#059669', textTransform: 'uppercase' }}>{activeBook.category}</div>
              <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '220px' }}>
                {activeBook.title}
              </div>
            </div>
          </div>

          {/* Page, Zoom & Fullscreen Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => {
                setFlipDir('prev');
                setPageNum((p) => Math.max(1, p - 1));
              }}
              disabled={pageNum <= 1}
              style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '6px 10px', fontWeight: 700, fontSize: '0.78rem', cursor: pageNum <= 1 ? 'not-allowed' : 'pointer', opacity: pageNum <= 1 ? 0.5 : 1, display: 'inline-flex', alignItems: 'center', gap: '3px' }}
            >
              <ChevronLeft size={14} /> Prev
            </button>
            <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#334155', padding: '0 4px', whiteSpace: 'nowrap' }}>
              {numPages ? `Page ${pageNum} / ${numPages}` : `Page ${pageNum}`}
            </span>
            <button
              type="button"
              onClick={() => {
                setFlipDir('next');
                setPageNum((p) => (numPages ? Math.min(numPages, p + 1) : p + 1));
              }}
              disabled={numPages > 0 && pageNum >= numPages}
              style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '6px 10px', fontWeight: 700, fontSize: '0.78rem', cursor: numPages > 0 && pageNum >= numPages ? 'not-allowed' : 'pointer', opacity: numPages > 0 && pageNum >= numPages ? 0.5 : 1, display: 'inline-flex', alignItems: 'center', gap: '3px' }}
            >
              Next <ChevronRight size={14} />
            </button>

            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(1)))}
              title="Zoom Out"
              style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '6px 8px', cursor: 'pointer' }}
            >
              <ZoomOut size={14} />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.2, +(z + 0.2).toFixed(1)))}
              title="Zoom In"
              style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '6px 8px', cursor: 'pointer' }}
            >
              <ZoomIn size={14} />
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              title="Toggle Fullscreen"
              style={{ background: '#059669', color: '#ffffff', border: 'none', borderRadius: '8px', padding: '6px 10px', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              <Maximize2 size={14} /> Fullscreen
            </button>
          </div>
        </div>

        {/* Real Book Desk & Page Canvas Area */}
        <div
          ref={containerRef}
          style={{
            position: 'relative',
            width: '100%',
            minHeight: '460px',
            maxHeight: '78vh',
            overflow: 'auto',
            background: 'linear-gradient(180deg, #f3efe6 0%, #e7e0d2 100%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: pdfLoading || pdfError ? 'center' : 'flex-start',
            padding: '18px 12px'
          }}
        >
          {pdfLoading ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#57534e', fontWeight: 700 }}>
              📖 Opening Book Pages...
            </div>
          ) : pdfError ? (
            <div style={{ padding: '32px', textAlign: 'center', color: '#334155' }}>
              <p style={{ marginBottom: '14px', fontSize: '0.92rem', fontWeight: 600 }}>{pdfError}</p>
              <a
                href={activeBook.pdf_url}
                target="_blank"
                rel="noopener noreferrer"
                style={{ background: '#059669', color: '#ffffff', padding: '10px 20px', borderRadius: '10px', fontWeight: 800, textDecoration: 'none' }}
              >
                Open PDF Book
              </a>
            </div>
          ) : (
            <div
              key={pageNum}
              className={flipDir === 'next' ? 'book-flip-next' : flipDir === 'prev' ? 'book-flip-prev' : ''}
              style={{
                position: 'relative',
                display: 'inline-block',
                borderRadius: '6px 12px 12px 6px',
                boxShadow: 'inset 14px 0 24px -14px rgba(0,0,0,0.28), 0 14px 34px rgba(28, 25, 23, 0.22)',
                background: '#ffffff',
                border: '1px solid #d6d3cd',
                overflow: 'hidden'
              }}
            >
              <canvas
                ref={canvasRef}
                style={{
                  display: 'block',
                  maxWidth: '100%'
                }}
              />
            </div>
          )}
        </div>

        {/* Bottom Prev / Next Page & Book Switcher */}
        <div style={{ padding: '10px 14px', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          {filteredBooks.length > 1 ? (
            <>
              <button
                type="button"
                onClick={handlePrevBook}
                style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '7px 12px', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
              >
                <ChevronLeft size={15} /> Prev Book
              </button>
              <button
                type="button"
                onClick={handleNextBook}
                style={{ background: '#059669', color: '#ffffff', border: 'none', borderRadius: '10px', padding: '7px 12px', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
              >
                Next Book <ChevronRight size={15} />
              </button>
            </>
          ) : (
            <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
              Use Prev / Next above to flip pages
            </span>
          )}
        </div>
      </div>
    );
  }

  // Category Pills + Study Books Grid
  return (
    <div>
      {/* Class-wise Category Pills */}
      <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '12px', marginBottom: '18px' }}>
        {['All', ...categories].map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              style={{
                padding: '7px 14px',
                borderRadius: '9999px',
                border: active ? '1.5px solid #10b981' : '1.5px solid #e2e8f0',
                background: active ? '#ecfdf5' : '#ffffff',
                color: active ? '#047857' : '#475569',
                fontWeight: 800,
                fontSize: '0.82rem',
                whiteSpace: 'nowrap',
                cursor: 'pointer'
              }}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {filteredBooks.length === 0 ? (
        <div style={{ background: '#ffffff', borderRadius: '16px', padding: '32px', textAlign: 'center', border: '1px solid #e2e8f0', color: '#64748b' }}>
          No study books found in <strong>{selectedCategory}</strong> yet.
        </div>
      ) : (
        <div className="catalog-grid">
          {filteredBooks.map((book) => (
            <div
              key={book.id}
              className="card-hover-lift"
              onClick={() => openBook(book)}
              style={{
                background: '#ffffff',
                borderRadius: '22px',
                border: '1.5px solid #eef2f6',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                cursor: 'pointer',
                boxShadow: '0 4px 16px -2px rgba(15, 23, 42, 0.05)'
              }}
            >
              <div className="toy-card-img-container" style={{ position: 'relative', overflow: 'hidden', backgroundColor: '#f8fafc' }}>
                <img
                  src={book.cover_url || '/drawing-book/page-001.jpg'}
                  alt={book.title}
                  style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                  onError={(e) => { e.currentTarget.src = '/drawing-book/page-001.jpg'; }}
                />
                <span style={{ position: 'absolute', top: '10px', left: '10px', background: '#059669', color: '#ffffff', fontSize: '0.68rem', fontWeight: 800, padding: '3px 8px', borderRadius: '8px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Sparkles size={11} /> Free Study
                </span>
              </div>

              <div style={{ padding: '14px 14px 12px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                <span style={{ fontSize: '0.62rem', fontWeight: 800, textTransform: 'uppercase', color: '#059669', background: '#ecfdf5', padding: '2px 7px', borderRadius: '6px', alignSelf: 'flex-start', marginBottom: '6px' }}>
                  {book.category}
                </span>
                <h3 className="toy-card-title" style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0f172a', margin: '0 0 10px', lineHeight: 1.3 }}>
                  {book.title}
                </h3>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ marginTop: 'auto', width: '100%', padding: '8px 12px', borderRadius: '12px', fontWeight: 800, fontSize: '0.82rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                >
                  <BookOpen size={14} /> Read Book
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default StudyReaderSection;
