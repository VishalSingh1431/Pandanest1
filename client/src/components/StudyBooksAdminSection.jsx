import React, { useState, useEffect } from 'react';
import { BookOpen, Plus, Trash2, Upload, FileText } from 'lucide-react';
import { parseResponse } from '../utils/api';

export function StudyBooksAdminSection() {
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [newCat, setNewCat] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Nursery / KG');
  const [pdfUrl, setPdfUrl] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const token = localStorage.getItem('pandanest_admin_token');

  const loadStudyData = async () => {
    try {
      const res = await fetch('/api/study-books');
      if (res.ok) {
        const data = await res.json();
        setBooks(Array.isArray(data.books) ? data.books : []);
        const cats = Array.isArray(data.categories) ? data.categories : [];
        setCategories(cats);
        if (cats.length > 0 && !cats.includes(category)) setCategory(cats[0]);
      }
    } catch (e) {
      console.warn('Failed to load study books:', e);
    }
  };

  useEffect(() => {
    loadStudyData();
  }, []);

  const handlePdfUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr('');
    setUploadingPdf(true);
    try {
      const formData = new FormData();
      formData.append('pdf', file);
      const res = await fetch('/api/study-books/upload-pdf', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      const data = await parseResponse(res, 'Failed to upload PDF.');
      setPdfUrl(data.url);
      setMsg(`✓ Uploaded ${file.name}`);
    } catch (error) {
      setErr(error.message);
    } finally {
      setUploadingPdf(false);
      e.target.value = '';
    }
  };

  const handleAddBook = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    if (!title.trim() || !pdfUrl.trim()) {
      setErr('Book Title and PDF URL are required.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/study-books', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title: title.trim(),
          category,
          pdf_url: pdfUrl.trim(),
          cover_url: coverUrl.trim() || '/drawing-book/page-001.jpg'
        })
      });
      await parseResponse(res, 'Failed to save study book.');
      setTitle('');
      setPdfUrl('');
      setCoverUrl('');
      setMsg('✓ Study book added!');
      loadStudyData();
    } catch (error) {
      setErr(error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBook = async (id) => {
    if (!window.confirm('Delete this study book?')) return;
    try {
      const res = await fetch(`/api/study-books/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      await parseResponse(res, 'Failed to delete study book.');
      loadStudyData();
    } catch (error) {
      setErr(error.message);
    }
  };

  const handleAddCategory = async () => {
    if (!newCat.trim()) return;
    try {
      const res = await fetch('/api/study-books/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name: newCat.trim() })
      });
      const data = await parseResponse(res, 'Failed to add category.');
      setCategories(data.categories || []);
      setNewCat('');
    } catch (error) {
      setErr(error.message);
    }
  };

  const handleDeleteCategory = async (catName) => {
    try {
      const res = await fetch(`/api/study-books/categories/${encodeURIComponent(catName)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await parseResponse(res, 'Failed to remove category.');
      setCategories(data.categories || []);
    } catch (error) {
      setErr(error.message);
    }
  };

  return (
    <div style={{ marginTop: '32px', background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
        <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <BookOpen size={20} color="#059669" />
          <span>Panda Club — Study Books &amp; Class Categories</span>
        </h3>
      </div>

      {err && <div style={{ background: '#fee2e2', color: '#991b1b', padding: '10px 14px', borderRadius: '10px', marginBottom: '12px', fontSize: '0.85rem' }}>{err}</div>}
      {msg && <div style={{ background: '#ecfdf5', color: '#065f46', padding: '10px 14px', borderRadius: '10px', marginBottom: '12px', fontSize: '0.85rem', fontWeight: 700 }}>{msg}</div>}

      {/* Study Class Categories */}
      <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '18px' }}>
        <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#334155', marginBottom: '8px' }}>Study Class Categories:</div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
          {categories.map((c) => (
            <span key={c} style={{ background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '4px 10px', borderRadius: '9999px', fontSize: '0.78rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              {c}
              <button type="button" onClick={() => handleDeleteCategory(c)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontWeight: 900, padding: 0 }}>×</button>
            </span>
          ))}
        </div>
        <div style={{ display: 'flex', gap: '8px', maxWidth: '360px' }}>
          <input
            type="text"
            className="form-input"
            placeholder="Add class (e.g. Class 6)"
            value={newCat}
            onChange={(e) => setNewCat(e.target.value)}
            style={{ padding: '6px 10px', fontSize: '0.84rem' }}
          />
          <button type="button" onClick={handleAddCategory} className="btn btn-primary btn-sm" style={{ whiteSpace: 'nowrap' }}>
            + Add Class
          </button>
        </div>
      </div>

      {/* Add Study Book Form */}
      <form onSubmit={handleAddBook} style={{ background: '#f0fdf4', padding: '14px', borderRadius: '12px', border: '1px solid #a7f3d0', marginBottom: '18px' }}>
        <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#065f46', marginBottom: '10px' }}>+ Add New Study Book (PDF)</div>
        <div className="admin-form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
          <input
            type="text"
            required
            className="form-input"
            placeholder="Book Title *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <select className="form-input" value={category} onChange={(e) => setCategory(e.target.value)}>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '10px' }}>
          <input
            type="text"
            required
            className="form-input"
            style={{ flex: 1, minWidth: '220px' }}
            placeholder="PDF URL (or click Upload PDF)"
            value={pdfUrl}
            onChange={(e) => setPdfUrl(e.target.value)}
          />
          <input id="studyPdfInput" type="file" accept=".pdf,application/pdf" style={{ display: 'none' }} onChange={handlePdfUpload} />
          <button
            type="button"
            disabled={uploadingPdf}
            onClick={() => document.getElementById('studyPdfInput').click()}
            className="btn btn-secondary btn-sm"
            style={{ whiteSpace: 'nowrap' }}
          >
            <Upload size={14} /> {uploadingPdf ? 'Uploading...' : 'Upload PDF'}
          </button>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <input
            type="text"
            className="form-input"
            style={{ flex: 1, minWidth: '220px' }}
            placeholder="Cover Image URL (optional)"
            value={coverUrl}
            onChange={(e) => setCoverUrl(e.target.value)}
          />
          <button type="submit" disabled={saving} className="btn btn-primary btn-sm" style={{ whiteSpace: 'nowrap' }}>
            <Plus size={14} /> {saving ? 'Saving...' : 'Save Study Book'}
          </button>
        </div>
      </form>

      {/* Study Books List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {books.map((b) => (
          <div key={b.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', border: '1px solid #e2e8f0', borderRadius: '10px', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
              <FileText size={18} color="#059669" />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 800, fontSize: '0.88rem', color: '#0f172a' }}>{b.title}</div>
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{b.category} • {b.pdf_url}</div>
              </div>
            </div>
            <button type="button" onClick={() => handleDeleteBook(b.id)} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: '8px', padding: '6px 10px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.78rem', fontWeight: 700 }}>
              <Trash2 size={14} /> Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default StudyBooksAdminSection;
