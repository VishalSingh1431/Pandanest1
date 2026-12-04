import React, { useState, useEffect, useRef } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PageFlip } from 'page-flip';
import { BookOpen, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Maximize2, ArrowLeft, Sparkles, Volume2, VolumeX } from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export function StudyReaderSection() {
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState(['Nursery / KG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5']);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeBook, setActiveBook] = useState(null);
  const [pageImages, setPageImages] = useState([]);
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [pdfError, setPdfError] = useState('');

  const playFlipSound = () => {
    if (!soundEnabled) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const bufferSize = ctx.sampleRate * 0.08;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize) * 0.15;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1800;
      noise.connect(filter);
      filter.connect(ctx.destination);
      noise.start();
    } catch {}
  };
  const [zoom, setZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [loading, setLoading] = useState(true);

  const bookElRef = useRef(null);
  const pageFlipRef = useRef(null);
  const readerWrapperRef = useRef(null);

  const toggleFullscreen = () => {
    setIsFullscreen((prev) => !prev);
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

  // Load PDF & render pages to images for real PageFlip corner-peel book
  useEffect(() => {
    if (!activeBook || !activeBook.pdf_url) {
      setPageImages([]);
      setNumPages(0);
      return;
    }

    const srcUrl = getPdfSourceUrl(activeBook.pdf_url);
    if (!srcUrl) {
      setPdfError('No PDF URL found for this book.');
      return;
    }

    let cancelled = false;
    setPdfLoading(true);
    setLoadProgress(5);
    setPdfError('');
    setPageImages([]);
    setNumPages(0);
    setPageNum(1);

    const loadingTask = pdfjsLib.getDocument({ url: srcUrl });
    loadingTask.promise
      .then(async (doc) => {
        if (cancelled) return;
        setNumPages(doc.numPages);
        const imgs = [];
        const renderLimit = Math.min(doc.numPages, 12);

        for (let i = 1; i <= renderLimit; i++) {
          if (cancelled) return;
          const page = await doc.getPage(i);
          const viewport = page.getViewport({ scale: 1.2 });
          const canvas = document.createElement('canvas');
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          const ctx = canvas.getContext('2d');
          await page.render({ canvasContext: ctx, viewport }).promise;
          imgs.push(canvas.toDataURL('image/jpeg', 0.8));
          if (!cancelled) setLoadProgress(Math.round((i / renderLimit) * 100));
        }

        if (!cancelled) {
          setPageImages(imgs);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('PDF load error:', err);
        setPdfError('Could not load this PDF book. Please try again.');
      })
      .finally(() => {
        if (!cancelled) setPdfLoading(false);
      });

    return () => {
      cancelled = true;
      loadingTask.destroy().catch(() => {});
    };
  }, [activeBook]);

  // Initialize PageFlip once pageImages are ready
  useEffect(() => {
    if (!bookElRef.current || pageImages.length === 0) return;

    if (pageFlipRef.current) {
      pageFlipRef.current.destroy();
      pageFlipRef.current = null;
    }

    const pf = new PageFlip(bookElRef.current, {
      width: 360,
      height: 480,
      size: 'stretch',
      minWidth: 240,
      maxWidth: 420,
      minHeight: 320,
      maxHeight: 540,
      maxShadowOpacity: 0.45,
      showCover: true,
      mobileScrollSupport: false,
      flippingTime: 850,
      usePortrait: true
    });

    pf.loadFromHTML(bookElRef.current.querySelectorAll('.study-flip-page'));
    pf.on('flip', (e) => {
      setPageNum((e.data || 0) + 1);
      playFlipSound();
    });
    pageFlipRef.current = pf;

    return () => {
      pf.destroy();
      pageFlipRef.current = null;
    };
  }, [pageImages]);

  const filteredBooks = selectedCategory === 'All'
    ? books
    : books.filter((b) => b.category === selectedCategory);

  const openBook = (book) => {
    setActiveBook(book);
    setPageNum(1);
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

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#64748b', fontWeight: 700 }}>
        Loading Study Library...
      </div>
    );
  }

  // Interactive Real Page-Flip Book Reader
  if (activeBook) {
    return (
      <div
        ref={readerWrapperRef}
        style={
          isFullscreen
            ? {
                position: 'fixed',
                inset: 0,
                zIndex: 99999,
                background: '#f3efe6',
                display: 'flex',
                flexDirection: 'column',
                width: '100vw',
                height: '100dvh'
              }
            : {
                background: '#ffffff',
                borderRadius: '20px',
                border: '1.5px solid #e2e8f0',
                overflow: 'hidden',
                boxShadow: '0 10px 30px rgba(0,0,0,0.06)'
              }
        }
      >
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

          {/* Page & Fullscreen Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => pageFlipRef.current?.flipPrev()}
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
              onClick={() => pageFlipRef.current?.flipNext()}
              disabled={numPages > 0 && pageNum >= numPages}
              style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '6px 10px', fontWeight: 700, fontSize: '0.78rem', cursor: numPages > 0 && pageNum >= numPages ? 'not-allowed' : 'pointer', opacity: numPages > 0 && pageNum >= numPages ? 0.5 : 1, display: 'inline-flex', alignItems: 'center', gap: '3px' }}
            >
              Next <ChevronRight size={14} />
            </button>

            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))}
              title="Zoom Out"
              style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '6px 8px', cursor: 'pointer' }}
            >
              <ZoomOut size={14} />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.0, +(z + 0.15).toFixed(2)))}
              title="Zoom In"
              style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '6px 8px', cursor: 'pointer' }}
            >
              <ZoomIn size={14} />
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              title={soundEnabled ? 'Mute Page Flip Sound' : 'Enable Page Flip Sound'}
              style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '6px 8px', cursor: 'pointer' }}
            >
              {soundEnabled ? <Volume2 size={14} color="#059669" /> : <VolumeX size={14} color="#94a3b8" />}
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              title="Toggle Fullscreen"
              style={{ background: isFullscreen ? '#dc2626' : '#059669', color: '#ffffff', border: 'none', borderRadius: '8px', padding: '6px 10px', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              <Maximize2 size={14} /> {isFullscreen ? 'Exit' : 'Fullscreen'}
            </button>
          </div>
        </div>

        {/* Real Book Desk & PageFlip Canvas */}
        <div
          style={{
            width: '100%',
            flex: isFullscreen ? 1 : undefined,
            minHeight: isFullscreen ? 0 : '480px',
            background: 'linear-gradient(180deg, #f3efe6 0%, #e7e0d2 100%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '28px 16px',
            overflow: 'auto'
          }}
        >
          {pdfLoading ? (
            <div style={{ padding: '40px 20px', textAlign: 'center', color: '#57534e', fontWeight: 700, width: '100%', maxWidth: '320px' }}>
              <div style={{ marginBottom: '10px' }}>📖 Opening Book Pages... {loadProgress}%</div>
              <div style={{ width: '100%', height: '8px', background: '#d6d3cd', borderRadius: '9999px', overflow: 'hidden' }}>
                <div style={{ width: `${loadProgress}%`, height: '100%', background: '#059669', transition: 'width 0.2s ease' }} />
              </div>
            </div>
          ) : pdfError ? (
            <div style={{ padding: '32px', textAlign: 'center', color: '#991b1b', fontWeight: 700 }}>
              {pdfError}
            </div>
          ) : (
            <div
              ref={bookElRef}
              style={{
                margin: '0 auto',
                maxWidth: '100%',
                transform: `scale(${zoom})`,
                transformOrigin: 'center center',
                transition: 'transform 0.25s ease'
              }}
            >
              {pageImages.map((src, idx) => (
                <div
                  key={idx}
                  className="study-flip-page"
                  style={{
                    background: '#ffffff',
                    boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
                    overflow: 'hidden'
                  }}
                >
                  <img
                    src={src}
                    alt={`Page ${idx + 1}`}
                    style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', userSelect: 'none' }}
                    draggable={false}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Page Jump Slider */}
        {pageImages.length > 1 && (
          <div style={{ padding: '8px 16px', background: '#ffffff', borderTop: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', whiteSpace: 'nowrap' }}>Jump to Page:</span>
            <input
              type="range"
              min={1}
              max={pageImages.length}
              value={pageNum}
              onChange={(e) => {
                const target = Number(e.target.value) - 1;
                pageFlipRef.current?.flip(target);
              }}
              style={{ flex: 1, accentColor: '#059669', cursor: 'pointer' }}
            />
            <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#059669', minWidth: '38px', textAlign: 'right' }}>
              {pageNum}/{pageImages.length}
            </span>
          </div>
        )}

        {/* Bottom Prev / Next Book Switcher (only shown if multiple books exist) */}
        {filteredBooks.length > 1 && (
          <div style={{ padding: '10px 14px', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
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
          </div>
        )}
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
