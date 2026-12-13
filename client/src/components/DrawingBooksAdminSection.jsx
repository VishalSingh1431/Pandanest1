import React, { useState, useEffect } from 'react';
import { Palette, Plus, Trash2, Upload, Image as ImageIcon } from 'lucide-react';
import { parseResponse } from '../utils/api';

export function DrawingBooksAdminSection() {
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [newCat, setNewCat] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Animals');
  const [files, setFiles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const token = localStorage.getItem('pandanest_admin_token');

  const loadData = async () => {
    try {
      const res = await fetch('/api/drawing-books');
      if (res.ok) {
        const data = await res.json();
        setBooks(Array.isArray(data.books) ? data.books : []);
        const cats = Array.isArray(data.categories) ? data.categories : [];
        setCategories(cats);
        if (cats.length > 0 && !cats.includes(category)) setCategory(cats[0]);
      }
    } catch (e) {
      console.warn('Failed to load drawing books:', e);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddBook = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    if (!title.trim() || files.length === 0) {
      setErr('Book Title and at least one coloring page image are required.');
      return;
    }
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('category', category);
      for (const f of files) {
        formData.append('pages', f);
      }

      const res = await fetch('/api/drawing-books', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      await parseResponse(res, 'Failed to save drawing book.');
      setTitle('');
      setFiles([]);
      setMsg('✓ Drawing book added!');
      loadData();
    } catch (error) {
      setErr(error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBook = async (id) => {
    if (!window.confirm('Delete this drawing book?')) return;
    try {
      const res = await fetch(`/api/drawing-books/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      await parseResponse(res, 'Failed to delete drawing book.');
      loadData();
    } catch (error) {
      setErr(error.message);
    }
  };

  const handleAddCategory = async () => {
    if (!newCat.trim()) return;
    try {
      const res = await fetch('/api/drawing-books/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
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
      const res = await fetch(`/api/drawing-books/categories/${encodeURIComponent(catName)}`, {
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
      <h3 style={{ margin: '0 0 16px', fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Palette size={20} color="#ec4899" />
        <span>Drawing Studio — Books &amp; Categories</span>
      </h3>

      {err && <div style={{ background: '#fee2e2', color: '#991b1b', padding: '10px 14px', borderRadius: '10px', marginBottom: '12px', fontSize: '0.85rem' }}>{err}</div>}
      {msg && <div style={{ background: '#ecfdf5', color: '#065f46', padding: '10px 14px', borderRadius: '10px', marginBottom: '12px', fontSize: '0.85rem', fontWeight: 700 }}>{msg}</div>}

      {/* Drawing Categories */}
      <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '18px' }}>
        <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#334155', marginBottom: '8px' }}>Drawing Categories:</div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
          {categories.map((c) => (
            <span key={c} style={{ background: '#fdf2f8', color: '#be185d', border: '1px solid #fbcfe8', padding: '4px 10px', borderRadius: '9999px', fontSize: '0.78rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              {c}
              <button type="button" onClick={() => handleDeleteCategory(c)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontWeight: 900, padding: 0 }}>×</button>
            </span>
          ))}
        </div>
        <div style={{ display: 'flex', gap: '8px', maxWidth: '360px' }}>
          <input
            type="text"
            className="form-input"
            placeholder="Add category (e.g. Space)"
            value={newCat}
            onChange={(e) => setNewCat(e.target.value)}
            style={{ padding: '6px 10px', fontSize: '0.84rem' }}
          />
          <button type="button" onClick={handleAddCategory} className="btn btn-primary btn-sm" style={{ whiteSpace: 'nowrap' }}>
            + Add Category
          </button>
        </div>
      </div>

      {/* Add Drawing Book Form */}
      <form onSubmit={handleAddBook} style={{ background: '#fdf2f8', padding: '14px', borderRadius: '12px', border: '1px solid #fbcfe8', marginBottom: '18px' }}>
        <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#9d174d', marginBottom: '10px' }}>+ Add New Drawing Book</div>
        <div className="admin-form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
          <input
            type="text"
            required
            className="form-input"
            placeholder="Drawing Book Title *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <select className="form-input" value={category} onChange={(e) => setCategory(e.target.value)}>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <input
            id="drawingPagesInput"
            type="file"
            accept="image/*"
            multiple
            style={{ display: 'none' }}
            onChange={(e) => setFiles(Array.from(e.target.files || []))}
          />
          <button
            type="button"
            onClick={() => document.getElementById('drawingPagesInput').click()}
            className="btn btn-secondary btn-sm"
            style={{ whiteSpace: 'nowrap' }}
          >
            <Upload size={14} /> {files.length > 0 ? `${files.length} Page(s) Selected` : 'Select Coloring Pages (Multi)'}
          </button>
          <button type="submit" disabled={saving} className="btn btn-primary btn-sm" style={{ whiteSpace: 'nowrap' }}>
            <Plus size={14} /> {saving ? 'Uploading...' : 'Save Drawing Book'}
          </button>
        </div>
      </form>

      {/* Drawing Books List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {books.map((b) => (
          <div key={b.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', border: '1px solid #e2e8f0', borderRadius: '10px', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
              <ImageIcon size={18} color="#ec4899" />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 800, fontSize: '0.88rem', color: '#0f172a' }}>{b.title}</div>
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{b.category} • {(b.pages || []).length} Pages</div>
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

export default DrawingBooksAdminSection;
