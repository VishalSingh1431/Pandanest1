import express from 'express';
import multer from 'multer';
import { Readable } from 'stream';
import { getDB, readLocalStore, writeLocalStore } from '../db.js';
import { authenticateAdmin } from '../middleware/auth.js';
import { uploadToCloudinary, uploadRawToCloudinary } from '../cloudinary.js';

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 }
});

const DEFAULT_STUDY_CATEGORIES = [
  'Nursery / KG',
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5'
];

const DEFAULT_STUDY_BOOKS = [
  {
    id: 'study-1',
    title: 'Panda Alphabet & Phonics Workbook',
    category: 'Nursery / KG',
    description: 'Fun A-Z tracing, phonics sounds, and picture matching for early learners.',
    cover_url: '/drawing-book/page-001.jpg',
    pdf_url: '/drawing-book/sample-coloring-book.pdf',
    pages_count: '24 Pages',
    enabled: true
  }
];

// GET /api/study-books/proxy?url=... - Stream Google Drive / external PDF bytes so pdfjs-dist renders it like a real book
router.get('/proxy', async (req, res) => {
  try {
    const rawUrl = req.query.url;
    if (!rawUrl) return res.status(400).json({ error: 'Missing url' });
    let fetchUrl = rawUrl;
    const driveMatch = rawUrl.match(/drive\.google\.com\/file\/d\/([^/]+)/);
    if (driveMatch) {
      fetchUrl = `https://drive.usercontent.google.com/download?id=${driveMatch[1]}&export=download&confirm=t`;
    }
    const upstream = await fetch(fetchUrl, { redirect: 'follow' });
    if (!upstream.ok) {
      return res.status(upstream.status).json({ error: 'Failed to fetch PDF' });
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    if (upstream.body) {
      return Readable.fromWeb(upstream.body).pipe(res);
    }
    const arrayBuffer = await upstream.arrayBuffer();
    return res.send(Buffer.from(arrayBuffer));
  } catch (err) {
    console.error('Study PDF proxy error:', err);
    return res.status(500).json({ error: 'Failed to proxy PDF' });
  }
});

// GET /api/study-books - Public list of study books & categories
router.get('/', async (req, res) => {
  try {
    const store = readLocalStore();
    const books = Array.isArray(store.study_books) && store.study_books.length > 0
      ? store.study_books.filter(b => b.enabled !== false)
      : DEFAULT_STUDY_BOOKS;
    const categories = Array.isArray(store.study_categories) && store.study_categories.length > 0
      ? store.study_categories
      : DEFAULT_STUDY_CATEGORIES;

    return res.json({ books, categories });
  } catch (err) {
    console.error('Fetch study books error:', err);
    res.status(500).json({ error: 'Failed to fetch study books.' });
  }
});

// POST /api/study-books/upload-pdf - Admin upload PDF to Cloudinary
router.post('/upload-pdf', authenticateAdmin, upload.single('pdf'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No PDF file uploaded.' });
    const result = await uploadRawToCloudinary(req.file.buffer, req.file.originalname);
    return res.json({ success: true, url: result.url, filename: req.file.originalname });
  } catch (err) {
    console.error('Study PDF upload error:', err);
    return res.status(500).json({ error: err.message || 'Failed to upload PDF.' });
  }
});

// POST /api/study-books - Admin create/update study book
router.post('/', authenticateAdmin, upload.single('cover'), async (req, res) => {
  try {
    const { id, title, category, description, pdf_url, cover_url, pages_count } = req.body;
    if (!title || !pdf_url) {
      return res.status(400).json({ error: 'Title and PDF URL are required.' });
    }

    let finalCover = cover_url || '/drawing-book/page-001.jpg';
    if (req.file) {
      const uploaded = await uploadToCloudinary(req.file.buffer, req.file.mimetype);
      if (uploaded?.url) finalCover = uploaded.url;
    }

    const store = readLocalStore();
    if (!Array.isArray(store.study_books)) store.study_books = [...DEFAULT_STUDY_BOOKS];

    const bookObj = {
      id: id || `study-${Date.now()}`,
      title: title.trim(),
      category: (category || 'Class 1').trim(),
      description: (description || '').trim(),
      cover_url: finalCover,
      pdf_url: pdf_url.trim(),
      pages_count: (pages_count || '20+ Pages').trim(),
      enabled: true,
      updated_at: new Date().toISOString()
    };

    const existingIdx = store.study_books.findIndex(b => String(b.id) === String(bookObj.id));
    if (existingIdx >= 0) {
      store.study_books[existingIdx] = bookObj;
    } else {
      store.study_books.unshift(bookObj);
    }

    writeLocalStore(store);
    return res.status(201).json(bookObj);
  } catch (err) {
    console.error('Save study book error:', err);
    res.status(500).json({ error: 'Failed to save study book.' });
  }
});

// DELETE /api/study-books/:id - Admin delete study book
router.delete('/:id', authenticateAdmin, async (req, res) => {
  try {
    const store = readLocalStore();
    store.study_books = (store.study_books || []).filter(b => String(b.id) !== String(req.params.id));
    writeLocalStore(store);
    return res.json({ success: true });
  } catch (err) {
    console.error('Delete study book error:', err);
    res.status(500).json({ error: 'Failed to delete study book.' });
  }
});

// POST /api/study-books/categories - Admin add study category
router.post('/categories', authenticateAdmin, async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ error: 'Category name is required.' });
    const store = readLocalStore();
    if (!Array.isArray(store.study_categories)) store.study_categories = [...DEFAULT_STUDY_CATEGORIES];
    if (!store.study_categories.includes(name.trim())) {
      store.study_categories.push(name.trim());
      writeLocalStore(store);
    }
    return res.json({ categories: store.study_categories });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add study category.' });
  }
});

// DELETE /api/study-books/categories/:name - Admin remove study category
router.delete('/categories/:name', authenticateAdmin, async (req, res) => {
  try {
    const target = decodeURIComponent(req.params.name);
    const store = readLocalStore();
    if (!Array.isArray(store.study_categories)) store.study_categories = [...DEFAULT_STUDY_CATEGORIES];
    store.study_categories = store.study_categories.filter(c => c !== target);
    writeLocalStore(store);
    return res.json({ categories: store.study_categories });
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove study category.' });
  }
});

export default router;
