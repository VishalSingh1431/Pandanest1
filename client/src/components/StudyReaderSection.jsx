import React, { useState, useEffect } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Maximize2, ArrowLeft, Sparkles } from 'lucide-react';

export function StudyReaderSection() {
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState(['Nursery / KG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5']);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeBook, setActiveBook] = useState(null);
  const [pageNum, setPageNum] = useState(1);
  const [zoom, setZoom] = useState(100);
  const [loading, setLoading] = useState(true);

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

  const filteredBooks = selectedCategory === 'All'
    ? books
    : books.filter((b) => b.category === selectedCategory);

  const openBook = (book) => {
    setActiveBook(book);
    setPageNum(1);
    setZoom(100);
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

  const getViewerUrl = (rawUrl) => {
    if (!rawUrl) return '';
    // Convert Google Drive /view link to embeddable /preview link
    const driveMatch = rawUrl.match(/drive\.google\.com\/file\/d\/([^/]+)/);
    if (driveMatch) {
      return `https://drive.google.com/file/d/${driveMatch[1]}/preview`;
    }
    return `${rawUrl}#page=${pageNum}&zoom=${zoom}`;
  };

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#64748b', fontWeight: 700 }}>
        Loading Study Library...
      </div>
    );
  }

  // Interactive PDF Reader View
  if (activeBook) {
    return (
      <div style={{ background: '#ffffff', borderRadius: '20px', border: '1.5px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.06)' }}>
        {/* Top Reader Toolbar */}
        <div style={{ padding: '12px 16px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <button
              type="button"
              onClick={() => setActiveBook(null)}
              style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '6px 12px', fontWeight: 700, fontSize: '0.82rem', color: '#0f172a', display: 'inline-flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}
            >
              <ArrowLeft size={15} /> Books
            </button>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#059669', textTransform: 'uppercase' }}>{activeBook.category}</div>
              <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '280px' }}>
                {activeBook.title}
              </div>
            </div>
          </div>

          {/* Page, Zoom & Book Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setPageNum((p) => Math.max(1, p - 1))}
              disabled={pageNum <= 1}
              style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '6px 10px', fontWeight: 700, fontSize: '0.8rem', cursor: pageNum <= 1 ? 'not-allowed' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              <ChevronLeft size={15} /> Prev Page
            </button>
            <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#334155', padding: '0 6px' }}>
              Page {pageNum}
            </span>
            <button
              type="button"
              onClick={() => setPageNum((p) => p + 1)}
              style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '6px 10px', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              Next Page <ChevronRight size={15} />
            </button>

            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(50, z - 25))}
              title="Zoom Out"
              style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '6px 8px', cursor: 'pointer' }}
            >
              <ZoomOut size={15} />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(200, z + 25))}
              title="Zoom In"
              style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '6px 8px', cursor: 'pointer' }}
            >
              <ZoomIn size={15} />
            </button>

            <a
              href={activeBook.pdf_url}
              target="_blank"
              rel="noopener noreferrer"
              title="Open Fullscreen"
              style={{ background: '#059669', color: '#ffffff', borderRadius: '8px', padding: '6px 10px', fontWeight: 700, fontSize: '0.78rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              <Maximize2 size={14} /> Fullscreen
            </a>
          </div>
        </div>

        {/* Embedded PDF Reader */}
        <div style={{ width: '100%', height: '72vh', minHeight: '460px', background: '#1e293b', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {activeBook.pdf_url?.includes('drive.google.com') ? (
            <iframe
              key={activeBook.id}
              src={getViewerUrl(activeBook.pdf_url)}
              title={activeBook.title}
              style={{ width: '100%', height: '100%', border: 'none' }}
            />
          ) : (
            <object
              key={`${activeBook.id}-${pageNum}-${zoom}`}
              data={getViewerUrl(activeBook.pdf_url)}
              type="application/pdf"
              style={{ width: '100%', height: '100%' }}
            >
              <div style={{ padding: '32px', textAlign: 'center', color: '#ffffff' }}>
                <p style={{ marginBottom: '14px', fontSize: '0.95rem' }}>
                  PDF preview is ready to open in your device&apos;s reader.
                </p>
                <a
                  href={activeBook.pdf_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ background: '#10b981', color: '#ffffff', padding: '10px 20px', borderRadius: '10px', fontWeight: 800, textDecoration: 'none' }}
                >
                  Open PDF Book
                </a>
              </div>
            </object>
          )}
        </div>

        {/* Bottom Prev / Next Book Switcher */}
        {filteredBooks.length > 1 && (
          <div style={{ padding: '12px 16px', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button
              type="button"
              onClick={handlePrevBook}
              style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '8px 14px', fontWeight: 700, fontSize: '0.84rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <ChevronLeft size={16} /> Prev Book
            </button>
            <button
              type="button"
              onClick={handleNextBook}
              style={{ background: '#059669', color: '#ffffff', border: 'none', borderRadius: '10px', padding: '8px 14px', fontWeight: 700, fontSize: '0.84rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              Next Book <ChevronRight size={16} />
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
