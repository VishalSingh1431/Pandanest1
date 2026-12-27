import express from 'express';
import multer from 'multer';
import { readLocalStore, writeLocalStore } from '../db.js';
import { authenticateAdmin } from '../middleware/auth.js';
import { uploadToCloudinary } from '../cloudinary.js';

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }
});

const DEFAULT_DRAWING_CATEGORIES = [
  'Animals',
  'Vehicles',
  'Dinosaurs',
  'Alphabet',
  'Princess & Fantasy',
  'Nature'
];

// GET /api/drawing-books - Public list of drawing books & categories
router.get('/', (req, res) => {
  try {
    const store = readLocalStore();
    const categories = Array.isArray(store.drawing_categories) && store.drawing_categories.length > 0
      ? store.drawing_categories
      : DEFAULT_DRAWING_CATEGORIES;
    const books = Array.isArray(store.drawing_books) ? store.drawing_books.filter(b => b.enabled !== false) : [];
    return res.json({ books, categories });
  } catch (err) {
    console.error('Fetch drawing books error:', err);
    res.status(500).json({ error: 'Failed to fetch drawing books.' });
  }
});

// POST /api/drawing-books - Admin create/update drawing book with multi-image pages
router.post('/', authenticateAdmin, upload.array('pages', 300), async (req, res) => {
  try {
    const { id, title, category, page_urls } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Book Title is required.' });
    }

    const uploadedPages = [];
    if (req.files && req.files.length > 0) {
      const results = await Promise.all(req.files.map(f => uploadToCloudinary(f.buffer, f.mimetype)));
      for (const r of results) {
        if (r?.url) uploadedPages.push(r.url);
      }
    }

    const manualPages = page_urls
      ? String(page_urls).split(',').map(s => s.trim()).filter(Boolean)
      : [];

    const allPages = [...uploadedPages, ...manualPages];
    if (allPages.length === 0) {
      return res.status(400).json({ error: 'Please upload at least one coloring page image.' });
    }

    const store = readLocalStore();
    if (!Array.isArray(store.drawing_books)) store.drawing_books = [];

    const bookObj = {
      id: id || `draw-${Date.now()}`,
      title: title.trim(),
      category: (category || 'Animals').trim(),
      cover_url: allPages[0],
      pages: allPages,
      enabled: true,
      updated_at: new Date().toISOString()
    };

    const idx = store.drawing_books.findIndex(b => String(b.id) === String(bookObj.id));
    if (idx >= 0) store.drawing_books[idx] = bookObj;
    else store.drawing_books.unshift(bookObj);

    writeLocalStore(store);
    return res.status(201).json(bookObj);
  } catch (err) {
    console.error('Save drawing book error:', err);
    res.status(500).json({ error: 'Failed to save drawing book.' });
  }
});

// DELETE /api/drawing-books/:id - Admin delete drawing book
router.delete('/:id', authenticateAdmin, (req, res) => {
  try {
    const store = readLocalStore();
    store.drawing_books = (store.drawing_books || []).filter(b => String(b.id) !== String(req.params.id));
    writeLocalStore(store);
    return res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete drawing book.' });
  }
});

// POST /api/drawing-books/categories - Admin add drawing category
router.post('/categories', authenticateAdmin, (req, res) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ error: 'Category name is required.' });
    const store = readLocalStore();
    if (!Array.isArray(store.drawing_categories)) store.drawing_categories = [...DEFAULT_DRAWING_CATEGORIES];
    if (!store.drawing_categories.includes(name.trim())) {
      store.drawing_categories.push(name.trim());
      writeLocalStore(store);
    }
    return res.json({ categories: store.drawing_categories });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add drawing category.' });
  }
});

// DELETE /api/drawing-books/categories/:name - Admin remove drawing category
router.delete('/categories/:name', authenticateAdmin, (req, res) => {
  try {
    const target = decodeURIComponent(req.params.name);
    const store = readLocalStore();
    if (!Array.isArray(store.drawing_categories)) store.drawing_categories = [...DEFAULT_DRAWING_CATEGORIES];
    store.drawing_categories = store.drawing_categories.filter(c => c !== target);
    writeLocalStore(store);
    return res.json({ categories: store.drawing_categories });
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove drawing category.' });
  }
});

export default router;
