import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import {
  Package,
  Users,
  ShoppingBag,
  Plus,
  Trash2,
  Edit,
  Upload,
  Calendar,
  Gift,
  Phone,
  LogOut,
  QrCode,
  CheckCircle,
  Clock,
  Sparkles,
  Printer,
  Download,
  AlertCircle,
  ShieldCheck,
  Crown,
  UserPlus,
  UserCheck,
  ShieldAlert,
  ArrowUpCircle,
  ArrowDownCircle,
  Key,
  Tag,
  Video,
  Ticket,
  Star,
  Award,
  Zap,
  BookOpen,
  Copy,
  ExternalLink,
  CreditCard,
  Search,
  FileText,
  Check
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { parseResponse } from '../utils/api';
import { StudyBooksAdminSection } from '../components/StudyBooksAdminSection';
import { DrawingBooksAdminSection } from '../components/DrawingBooksAdminSection';

// Client-side image compressor for faster uploads and saving server bandwidth
const compressImage = (file, maxWidth = 1200, maxHeight = 1200, quality = 0.82) => {
  return new Promise((resolve) => {
    if (!file || !file.type || !file.type.startsWith('image/') || file.type === 'image/gif' || file.type === 'image/svg+xml') {
      return resolve(file);
    }
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (e) => {
      const img = new Image();
      img.src = e.target.result;
      img.onload = () => {
        let { width, height } = img;
        if (width <= maxWidth && height <= maxHeight && file.size <= 400 * 1024) {
          return resolve(file);
        }
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        if (height > maxHeight) {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (!blob) return resolve(file);
            const fileName = (file.name || 'image').replace(/\.[^.]+$/, '') + '.jpg';
            const compressedFile = new File([blob], fileName, {
              type: 'image/jpeg',
              lastModified: Date.now()
            });
            resolve(compressedFile);
          },
          'image/jpeg',
          quality
        );
      };
      img.onerror = () => resolve(file);
    };
    reader.onerror = () => resolve(file);
  });
};

export function AdminDashboard({ onLogout }) {
  const { token, admin, logout, isSuperAdmin } = useAuth();
  const effectiveIsSuperAdmin = isSuperAdmin || admin?.role === 'super_admin' || ['acubebeauty@gmail.com', 'vishalsingh05072003@gmail.com'].includes((admin?.email || '').toLowerCase().trim());

  const [activeTab, setActiveTab] = useState('inventory'); // 'inventory', 'leads', 'orders', 'users', 'qr'
  const [toys, setToys] = useState([]);
  const [leads, setLeads] = useState([]);
  const [orders, setOrders] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [userStats, setUserStats] = useState({ totalSuperAdmins: 1, totalAdmins: 0, totalDemotedUsers: 0, totalCustomers: 0 });
  const [stats, setStats] = useState({ totalOrders: 0, totalRevenue: 0, totalToys: 0, totalLeads: 0, pendingOrders: 0 });
  const [loading, setLoading] = useState(false);
  const [upcomingBdaysCount, setUpcomingBdaysCount] = useState(0);

  // Orders & Payment Audit state
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [orderPaymentFilter, setOrderPaymentFilter] = useState('all'); // 'all', 'paid', 'pending'
  const [selectedOrderForAudit, setSelectedOrderForAudit] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const handleCopy = (text, idKey) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedId(idKey);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Toy Modal state
  const [isToyModalOpen, setIsToyModalOpen] = useState(false);
  const [editingToy, setEditingToy] = useState(null);
  const [toyForm, setToyForm] = useState({
    name: '',
    category: 'RC & Vehicles',
    price: '',
    original_price: '',
    age_group: '3-5 yrs',
    description: '',
    stock: 15,
    featured: false,
    is_todays_sale: false,
    todays_sale_price: '',
    image_url_manual: '',
    video_url: '',
    existing_images: []
  });
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');

  // Promote User Modal state
  const [isPromoteModalOpen, setIsPromoteModalOpen] = useState(false);
  const [promoteForm, setPromoteForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'admin'
  });
  const [promoteLoading, setPromoteLoading] = useState(false);
  const [promoteError, setPromoteError] = useState('');
  const [promoteSuccess, setPromoteSuccess] = useState('');

  // Categories state
  const [categories, setCategories] = useState([]);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '' });
  const [categoryLoading, setCategoryLoading] = useState(false);
  const [categoryError, setCategoryError] = useState('');

  // Videos state
  const [videos, setVideos] = useState([]);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [editingVideo, setEditingVideo] = useState(null);
  const [videoForm, setVideoForm] = useState({
    youtube_url: '',
    title: '',
    channel: 'Panda Nest Kids Club',
    duration_sec: 40,
    points_reward: 10,
    description: ''
  });
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoError, setVideoError] = useState('');

  // Panda Club Main Showcase Intro Video state
  const [introVideoForm, setIntroVideoForm] = useState({
    youtube_url: 'https://www.youtube.com/watch?v=3vTfq_724jM',
    youtube_id: '3vTfq_724jM',
    title: 'Panda Nest Adventures & Storytime',
    enabled: true
  });
  const [introSaving, setIntroSaving] = useState(false);
  const [introMsg, setIntroMsg] = useState('');

  // Admin Drawing Book Extra Pages state
  const [drawingPages, setDrawingPages] = useState([]);
  const [newDrawingTitle, setNewDrawingTitle] = useState('');
  const [newDrawingFile, setNewDrawingFile] = useState(null);
  const [newDrawingUrl, setNewDrawingUrl] = useState('');
  const [drawingSaving, setDrawingSaving] = useState(false);
  const [drawingMsg, setDrawingMsg] = useState('');

  // Coupons state
  const [coupons, setCoupons] = useState([]);
  const [isCouponModalOpen, setIsCouponModalOpen] = useState(false);
  const [couponForm, setCouponForm] = useState({
    code: '',
    discount_type: 'flat',
    discount_value: '',
    min_order_amount: '',
    max_discount: '',
    usage_limit: 100
  });
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState('');

  // Reviews moderation state
  const [reviews, setReviews] = useState([]);
  const [reviewFilter, setReviewFilter] = useState('all'); // 'all' | 'approved' | 'hidden' | 'rejected'
  const [isAddReviewModalOpen, setIsAddReviewModalOpen] = useState(false);
  const [newReviewForm, setNewReviewForm] = useState({
    toy_id: '',
    user_name: '',
    user_email: '',
    rating: 5,
    comment: '',
    status: 'approved'
  });
  const [newReviewLoading, setNewReviewLoading] = useState(false);
  const [newReviewError, setNewReviewError] = useState('');

  // Admin In-Store QR code
  const [adminQrUrl, setAdminQrUrl] = useState('');

  // Truth or Dare CMS state (Item 5 Requirement)
  const [truthList, setTruthList] = useState(() => {
    try {
      const saved = localStorage.getItem('pandanest_custom_truths');
      return saved ? JSON.parse(saved) : [
        "If your favorite toy could speak for 1 hour, what would it say to you?",
        "What is your secret superhero power and what is your superhero name?",
        "If you could invent any toy in the whole universe, what would it do?",
        "What is the funniest face or silliest sound you can make right now?",
        "Which toy in the room is your secret favorite bedtime guardian?"
      ];
    } catch { return []; }
  });
  const [dareList, setDareList] = useState(() => {
    try {
      const saved = localStorage.getItem('pandanest_custom_dares');
      return saved ? JSON.parse(saved) : [
        "Walk across the room like a waddling baby penguin without laughing! 🐧",
        "Do your silliest robot dance for 15 seconds with robot beeps! 🤖",
        "Roar like a friendly baby dinosaur 3 times as loud as you can! 🦖",
        "Give the person closest to you your biggest, warmest panda bear hug! 🐼"
      ];
    } catch { return []; }
  });
  const [newPromptText, setNewPromptText] = useState('');
  const [newPromptType, setNewPromptType] = useState('truth');

  // Games & Activities Switchboard state (Item 16 Requirement)
  const [enabledGames, setEnabledGames] = useState(() => {
    try {
      const saved = localStorage.getItem('pandanest_enabled_games');
      return saved ? JSON.parse(saved) : {
        balloon: true,
        bamboo: true,
        spin: true,
        memory: true,
        trivia: true,
        truthDare: true,
        drawing: true
      };
    } catch {
      return { balloon: true, bamboo: true, spin: true, memory: true, trivia: true, truthDare: true, drawing: true };
    }
  });

  const toggleGameEnabled = (key) => {
    const updated = { ...enabledGames, [key]: !enabledGames[key] };
    setEnabledGames(updated);
    localStorage.setItem('pandanest_enabled_games', JSON.stringify(updated));
  };

  // Game Activity Books Manager state
  const [gameBooks, setGameBooks] = useState({});
  const [savingGameBookKey, setSavingGameBookKey] = useState(null);
  const [gameBookMsg, setGameBookMsg] = useState('');
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [bookForm, setBookForm] = useState({
    game_key: '',
    title: '',
    category: 'Activity & Coloring',
    age_group: '3-8 yrs',
    price: 9,
    original_price: 99,
    pages_count: '100+ Pages',
    description: '',
    pdf_url: '',
    image_url_manual: '',
    existing_images: [],
    enabled: true
  });
  const [bookSelectedFiles, setBookSelectedFiles] = useState([]);
  const [bookImagePreviews, setBookImagePreviews] = useState([]);
  const [bookFormLoading, setBookFormLoading] = useState(false);
  const [bookFormError, setBookFormError] = useState('');
  const [isPdfUploading, setIsPdfUploading] = useState(false);
  const [pdfUploadStatus, setPdfUploadStatus] = useState('');

  // Certificates state
  const [certificates, setCertificates] = useState([]);
  const [certForm, setCertForm] = useState({
    title: '',
    issuer: '',
    cert_number: '',
    category: 'Safety & Compliance',
    valid_till: '2028-12-31',
    image_url: '',
    description: '',
    display_order: 1
  });
  const [certLoading, setCertLoading] = useState(false);
  const [certMsg, setCertMsg] = useState('');
  const [editingCertId, setEditingCertId] = useState(null);

  const toggleTodaysSale = async (toy) => {
    try {
      const newStatus = !toy.is_todays_sale;
      const res = await fetch(`/api/toys/${toy.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ is_todays_sale: newStatus })
      });
      if (res.ok) {
        setToys((prev) => prev.map((t) => (t.id === toy.id ? { ...t, is_todays_sale: newStatus } : t)));
      }
    } catch (e) {
      console.error('Failed toggling sale status', e);
    }
  };

  const handleSaveGameBook = async (key, bookData) => {
    setSavingGameBookKey(key);
    setGameBookMsg('');
    try {
      const res = await fetch(`/api/game-books/${key}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(bookData)
      });
      if (res.ok) {
        const saved = await res.json();
        setGameBooks((prev) => ({ ...prev, [key]: saved }));
        setGameBookMsg(`Saved book for ${key} successfully!`);
        setTimeout(() => setGameBookMsg(''), 4000);
      }
    } catch (err) {
      console.error('Failed saving game book:', err);
    } finally {
      setSavingGameBookKey(null);
    }
  };

  const handleOpenBookModal = (book = null) => {
    setBookFormError('');
    if (book) {
      setEditingBook(book);
      let parsedImages = [];
      if (book.images) {
        try {
          parsedImages = Array.isArray(book.images) ? book.images : JSON.parse(book.images);
        } catch {
          parsedImages = [];
        }
      }
      if (parsedImages.length === 0 && book.image_url) {
        parsedImages = [book.image_url];
      }

      setBookForm({
        game_key: book.game_key || '',
        title: book.title || '',
        category: book.category || 'Activity & Coloring',
        age_group: book.age_group || '3-8 yrs',
        price: book.price !== undefined ? book.price : 9,
        original_price: book.original_price !== undefined ? book.original_price : 99,
        pages_count: book.pages_count || '100+ Pages',
        description: book.description || '',
        pdf_url: book.pdf_url || '',
        image_url_manual: '',
        existing_images: parsedImages,
        enabled: book.enabled !== false
      });
      setBookImagePreviews([...parsedImages]);
    } else {
      setEditingBook(null);
      setBookForm({
        game_key: '',
        title: '',
        category: 'Activity & Coloring',
        age_group: '3-8 yrs',
        price: 9,
        original_price: 99,
        pages_count: '100+ Pages',
        description: '',
        pdf_url: '',
        image_url_manual: '',
        existing_images: [],
        enabled: true
      });
      setBookImagePreviews([]);
    }
    setBookSelectedFiles([]);
    setIsBookModalOpen(true);
  };

  const handleBookFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      try {
        const compressed = await Promise.all(files.map((f) => compressImage(f)));
        setBookSelectedFiles((prev) => [...prev, ...compressed]);
        const newUrls = compressed.map((f) => URL.createObjectURL(f));
        setBookImagePreviews((prev) => [...prev, ...newUrls]);
      } catch (err) {
        console.error('Book image compression error:', err);
        setBookSelectedFiles((prev) => [...prev, ...files]);
        const newUrls = files.map((f) => URL.createObjectURL(f));
        setBookImagePreviews((prev) => [...prev, ...newUrls]);
      }
    }
  };

  const handleRemoveBookPreview = (index) => {
    setBookImagePreviews((prev) => prev.filter((_, i) => i !== index));
    setBookForm((prev) => ({
      ...prev,
      existing_images: prev.existing_images ? prev.existing_images.filter((_, i) => i !== index) : []
    }));
    setBookSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handlePdfUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setBookFormError('Please select a valid PDF file (.pdf).');
      return;
    }

    try {
      setIsPdfUploading(true);
      setPdfUploadStatus(`Uploading ${file.name} to Cloudinary...`);
      setBookFormError('');

      const formData = new FormData();
      formData.append('pdf', file);

      const token = localStorage.getItem('pandanest_admin_token');
      const res = await fetch('/api/game-books/upload-pdf', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });

      const data = await parseResponse(res, 'Failed to upload PDF file.');

      setBookForm((prev) => ({
        ...prev,
        pdf_url: data.url
      }));
      setPdfUploadStatus(`✓ Uploaded "${file.name}" to Cloudinary!`);
    } catch (err) {
      console.error('PDF upload error:', err);
      setBookFormError(err.message || 'Could not upload PDF document.');
      setPdfUploadStatus('');
    } finally {
      setIsPdfUploading(false);
      e.target.value = '';
    }
  };

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    setBookFormError('');

    if (!bookForm.title || !bookForm.price || !bookForm.pdf_url) {
      setBookFormError('Book Title, Price, and Secure PDF File URL are required.');
      return;
    }

    setBookFormLoading(true);

    try {
      const formData = new FormData();
      if (editingBook) {
        formData.append('game_key', editingBook.game_key);
      } else if (bookForm.game_key) {
        formData.append('game_key', bookForm.game_key);
      }
      formData.append('title', bookForm.title);
      formData.append('category', bookForm.category);
      formData.append('age_group', bookForm.age_group);
      formData.append('price', bookForm.price);
      formData.append('original_price', bookForm.original_price || 99);
      formData.append('pages_count', bookForm.pages_count || '100+ Pages');
      formData.append('description', bookForm.description || '');
      formData.append('pdf_url', bookForm.pdf_url);
      formData.append('enabled', bookForm.enabled ? 'true' : 'false');
      formData.append('image_url_manual', bookForm.image_url_manual || '');

      if (bookForm.existing_images && bookForm.existing_images.length > 0) {
        formData.append('existing_images', JSON.stringify(bookForm.existing_images));
      }

      for (const file of bookSelectedFiles) {
        formData.append('images', file);
      }

      const url = editingBook ? `/api/game-books/${editingBook.game_key}` : '/api/game-books';
      const method = editingBook ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });

      const savedData = await parseResponse(res, 'Failed to save digital book.');
      const savedKey = savedData.game_key || editingBook?.game_key;
      setGameBooks((prev) => ({ ...prev, [savedKey]: savedData }));
      setIsBookModalOpen(false);
      setGameBookMsg(editingBook ? 'Digital book updated successfully!' : 'New digital book added to catalog!');
      setTimeout(() => setGameBookMsg(''), 4000);
      fetchData();
    } catch (err) {
      setBookFormError(err.message);
    } finally {
      setBookFormLoading(false);
    }
  };

  const handleDeleteDigitalBook = async (key, title) => {
    if (!window.confirm(`Are you sure you want to delete digital product "${title || key}"?`)) return;
    try {
      const res = await fetch(`/api/game-books/${key}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setGameBooks((prev) => {
          const updated = { ...prev };
          delete updated[key];
          return updated;
        });
        setGameBookMsg('Digital book deleted successfully.');
        setTimeout(() => setGameBookMsg(''), 3000);
      }
    } catch (err) {
      alert('Failed to delete digital book: ' + err.message);
    }
  };

  const handleSaveCert = async (e) => {
    e.preventDefault();
    if (!certForm.title || !certForm.issuer) return;
    setCertLoading(true);
    setCertMsg('');
    try {
      const url = editingCertId ? `/api/certificates/${editingCertId}` : '/api/certificates';
      const method = editingCertId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(certForm)
      });
      if (res.ok) {
        const data = await res.json();
        if (editingCertId) {
          setCertificates((prev) => prev.map((c) => (c.id === editingCertId ? data : c)));
          setCertMsg('Certificate updated successfully!');
        } else {
          setCertificates((prev) => [...prev, data]);
          setCertMsg('Certificate added successfully!');
        }
        setCertForm({
          title: '',
          issuer: '',
          cert_number: '',
          category: 'Safety & Compliance',
          valid_till: '2028-12-31',
          image_url: '',
          description: '',
          display_order: 1
        });
        setEditingCertId(null);
        setTimeout(() => setCertMsg(''), 4000);
      }
    } catch (err) {
      console.error('Failed saving certificate:', err);
    } finally {
      setCertLoading(false);
    }
  };

  const handleDeleteCert = async (id) => {
    if (!window.confirm('Are you sure you want to delete this certificate?')) return;
    try {
      const res = await fetch(`/api/certificates/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setCertificates((prev) => prev.filter((c) => c.id !== id));
      }
    } catch (err) {
      console.error('Failed deleting certificate:', err);
    }
  };

  useEffect(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://pandanest.in';
    QRCode.toDataURL(`${origin}?page=welcome`, { width: 300, margin: 2 })
      .then(url => setAdminQrUrl(url))
      .catch(console.error);
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch toys
      const resToys = await fetch('/api/toys');
      if (resToys.ok) {
        const dataToys = await resToys.json();
        setToys(dataToys);
      }

      // Fetch leads
      const resLeads = await fetch('/api/leads', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (resLeads.ok) {
        const dataLeads = await resLeads.json();
        setLeads(dataLeads.leads || []);
        setUpcomingBdaysCount(dataLeads.upcomingBirthdaysCount || 0);
      }

      // Fetch orders
      const resOrders = await fetch('/api/orders', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (resOrders.ok) {
        const dataOrders = await resOrders.json();
        setOrders(dataOrders);
      }

      // Fetch stats
      const resStats = await fetch('/api/orders/stats', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (resStats.ok) {
        const dataStats = await resStats.json();
        setStats(dataStats);
      }

      // Fetch categories
      const resCategories = await fetch('/api/categories');
      if (resCategories.ok) {
        const dataCats = await resCategories.json();
        setCategories(Array.isArray(dataCats) ? dataCats : []);
      }

      // Fetch videos
      const resVideos = await fetch('/api/videos');
      if (resVideos.ok) {
        const dataVids = await resVideos.json();
        setVideos(Array.isArray(dataVids) ? dataVids : []);
      }

      // Fetch Panda Club Main Showcase Intro Video
      const resIntro = await fetch('/api/videos/intro');
      if (resIntro.ok) {
        const dataIntro = await resIntro.json();
        if (dataIntro) setIntroVideoForm(dataIntro);
      }

      // Fetch Admin Drawing Book Extra Pages
      const resDrawing = await fetch('/api/videos/drawing-pages');
      if (resDrawing.ok) {
        const dataDrawing = await resDrawing.json();
        setDrawingPages(Array.isArray(dataDrawing) ? dataDrawing : []);
      }

      // Fetch coupons
      const resCoupons = await fetch('/api/coupons', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (resCoupons.ok) {
        const dataCoupons = await resCoupons.json();
        setCoupons(Array.isArray(dataCoupons) ? dataCoupons : []);
      }

      // Fetch reviews
      const resReviews = await fetch('/api/reviews/admin', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (resReviews.ok) {
        const dataReviews = await resReviews.json();
        setReviews(Array.isArray(dataReviews) ? dataReviews : []);
      }

      // Fetch Game Books
      try {
        const resBooks = await fetch('/api/game-books');
        if (resBooks.ok) {
          const dataBooks = await resBooks.json();
          if (dataBooks) setGameBooks(dataBooks);
        }
      } catch (e) {}

      // Fetch Certificates
      try {
        const resCerts = await fetch('/api/certificates');
        if (resCerts.ok) {
          const dataCerts = await resCerts.json();
          if (Array.isArray(dataCerts)) setCertificates(dataCerts);
        }
      } catch (e) {}

      // Fetch users (if super_admin)
      if (effectiveIsSuperAdmin) {
        const resUsers = await fetch('/api/users', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (resUsers.ok) {
          const dataUsers = await resUsers.json();
          setTeamMembers(dataUsers.team || []);
          setUserStats(dataUsers.stats || {});
        }
      }
    } catch (err) {
      console.error('Error fetching admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token, admin?.role]);

  // Toy Modal Handlers
  const handleOpenToyModal = (toy = null) => {
    setFormError('');
    if (toy) {
      setEditingToy(toy);
      const existingImgs = Array.isArray(toy.images) && toy.images.length > 0
        ? toy.images
        : (toy.image_url ? [toy.image_url] : []);

      setToyForm({
        name: toy.name,
        category: toy.category,
        price: toy.price,
        original_price: toy.original_price || '',
        age_group: toy.age_group,
        description: toy.description || '',
        stock: toy.stock !== undefined ? toy.stock : 15,
        featured: toy.featured || false,
        is_todays_sale: toy.is_todays_sale || false,
        todays_sale_price: toy.todays_sale_price || '',
        image_url_manual: '',
        video_url: toy.video_url || '',
        existing_images: existingImgs
      });
      setImagePreviews(existingImgs);
    } else {
      setEditingToy(null);
      setToyForm({
        name: '',
        category: 'RC & Vehicles',
        price: '',
        original_price: '',
        age_group: '3-5 yrs',
        description: '',
        stock: 15,
        featured: false,
        is_todays_sale: false,
        todays_sale_price: '',
        image_url_manual: '',
        video_url: '',
        existing_images: []
      });
      setImagePreviews([]);
    }
    setSelectedFiles([]);
    setIsToyModalOpen(true);
  };

  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      try {
        const compressed = await Promise.all(files.map((f) => compressImage(f)));
        setSelectedFiles((prev) => [...prev, ...compressed]);
        const newUrls = compressed.map((f) => URL.createObjectURL(f));
        setImagePreviews((prev) => [...prev, ...newUrls]);
      } catch (err) {
        console.error('Image compression error:', err);
        setSelectedFiles((prev) => [...prev, ...files]);
        const newUrls = files.map((f) => URL.createObjectURL(f));
        setImagePreviews((prev) => [...prev, ...newUrls]);
      }
    }
  };

  const handleRemovePreview = (index) => {
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
    setToyForm((prev) => ({
      ...prev,
      existing_images: prev.existing_images ? prev.existing_images.filter((_, i) => i !== index) : []
    }));
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleToySubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!toyForm.name || !toyForm.category || !toyForm.price || !toyForm.age_group) {
      setFormError('Name, Category, Price, and Age Group are required.');
      return;
    }

    setFormLoading(true);

    try {
      const formData = new FormData();
      formData.append('name', toyForm.name);
      formData.append('category', toyForm.category);
      formData.append('price', toyForm.price);
      if (toyForm.original_price) formData.append('original_price', toyForm.original_price);
      formData.append('age_group', toyForm.age_group);
      formData.append('description', toyForm.description);
      formData.append('stock', toyForm.stock);
      formData.append('featured', toyForm.featured);
      formData.append('is_todays_sale', toyForm.is_todays_sale ? 'true' : 'false');
      if (toyForm.todays_sale_price) formData.append('todays_sale_price', toyForm.todays_sale_price);
      formData.append('video_url', toyForm.video_url || '');

      // Append existing preserved images
      if (toyForm.existing_images && toyForm.existing_images.length > 0) {
        formData.append('existing_images', JSON.stringify(toyForm.existing_images));
      }

      // Append multiple new file uploads
      if (selectedFiles && selectedFiles.length > 0) {
        selectedFiles.forEach((file) => {
          formData.append('images', file);
        });
      }

      // Append manual comma-separated URLs
      if (toyForm.image_url_manual) {
        formData.append('images_manual', toyForm.image_url_manual);
      }

      const url = editingToy ? `/api/toys/${editingToy.id}` : '/api/toys';
      const method = editingToy ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });

      await parseResponse(res, 'Failed to save toy.');

      setIsToyModalOpen(false);
      fetchData();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteToy = async (id) => {
    if (!window.confirm('Are you sure you want to delete this toy from catalog?')) return;
    try {
      const res = await fetch(`/api/toys/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      await parseResponse(res, 'Failed to delete toy');
      fetchData();
    } catch (err) {
      alert(err.message);
      console.error('Delete toy error:', err);
    }
  };

  const handleDeleteLead = async (id) => {
    if (!window.confirm('Delete this customer lead?')) return;
    try {
      const res = await fetch(`/api/leads/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      await parseResponse(res, 'Failed to delete lead');
      fetchData();
    } catch (err) {
      alert(err.message);
      console.error('Delete lead error:', err);
    }
  };

  const handleUpdateOrderStatus = async (orderId, status) => {
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      await parseResponse(res, 'Failed to update order status');
      fetchData();
    } catch (err) {
      alert(err.message);
      console.error('Order status update error:', err);
    }
  };

  const handleDeleteOrder = async (orderId, orderNum) => {
    if (!window.confirm(`Are you sure you want to delete order ${orderNum}? If active, inventory will be restocked.`)) {
      return;
    }
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      await parseResponse(res, 'Failed to delete order');
      if (selectedOrderForAudit?.id === orderId) {
        setSelectedOrderForAudit(null);
      }
      fetchData();
    } catch (err) {
      alert(err.message);
      console.error('Delete order error:', err);
    }
  };

  // User & Promotion Handlers (Super Admin Only)
  const handleOpenPromoteModal = (prefill = null) => {
    setPromoteError('');
    setPromoteSuccess('');
    if (prefill) {
      setPromoteForm({
        name: prefill.child_name ? `Parent of ${prefill.child_name}` : (prefill.name || ''),
        email: prefill.email || '',
        phone: prefill.phone || '',
        role: 'admin'
      });
    } else {
      setPromoteForm({
        name: '',
        email: '',
        phone: '',
        role: 'admin'
      });
    }
    setIsPromoteModalOpen(true);
  };

  const handlePromoteSubmit = async (e) => {
    e.preventDefault();
    setPromoteError('');
    setPromoteSuccess('');

    if (!promoteForm.name || !promoteForm.email) {
      setPromoteError('Name and email are required.');
      return;
    }

    setPromoteLoading(true);

    try {
      const res = await fetch('/api/users/promote', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(promoteForm)
      });

      const data = await parseResponse(res, 'Failed to promote user.');

      setPromoteSuccess(data.message);
      fetchData();
      setTimeout(() => {
        setIsPromoteModalOpen(false);
      }, 1400);
    } catch (err) {
      setPromoteError(err.message);
    } finally {
      setPromoteLoading(false);
    }
  };

  const handleChangeRole = async (userId, targetRole) => {
    const roleName = targetRole === 'super_admin' ? 'Super Admin' : targetRole === 'admin' ? 'Admin' : 'User';
    if (!window.confirm(`Are you sure you want to change this account's role to ${roleName}?`)) return;

    try {
      const res = await fetch(`/api/users/${userId}/role`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ role: targetRole })
      });

      await parseResponse(res, 'Failed to update role');
      fetchData();
    } catch (err) {
      alert(err.message);
      console.error('Role update error:', err);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to remove this admin account?')) return;
    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      await parseResponse(res, 'Failed to delete user');
      fetchData();
    } catch (err) {
      alert(err.message);
      console.error('Delete user error:', err);
    }
  };

  // Category Handlers
  const handleOpenCategoryModal = (cat = null) => {
    setCategoryError('');
    if (cat) {
      setEditingCategory(cat);
      setCategoryForm({ name: cat.name, description: cat.description || '' });
    } else {
      setEditingCategory(null);
      setCategoryForm({ name: '', description: '' });
    }
    setIsCategoryModalOpen(true);
  };

  const handleCategorySubmit = async (e) => {
    e.preventDefault();
    setCategoryError('');
    if (!categoryForm.name.trim()) {
      setCategoryError('Category name is required.');
      return;
    }
    setCategoryLoading(true);
    try {
      const url = editingCategory ? `/api/categories/${editingCategory.id}` : '/api/categories';
      const method = editingCategory ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(categoryForm)
      });
      await parseResponse(res, 'Failed to save category');
      setIsCategoryModalOpen(false);
      fetchData();
    } catch (err) {
      setCategoryError(err.message);
    } finally {
      setCategoryLoading(false);
    }
  };

  const handleDeleteCategory = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete category "${name}"?`)) return;
    try {
      const res = await fetch(`/api/categories/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      await parseResponse(res, 'Failed to delete category');
      fetchData();
    } catch (err) {
      alert(err.message);
      console.error('Delete category error:', err);
    }
  };

  // Video Handlers
  const handleOpenVideoModal = (vid = null) => {
    setVideoError('');
    if (vid) {
      setEditingVideo(vid);
      setVideoForm({
        youtube_url: vid.youtube_id ? `https://www.youtube.com/watch?v=${vid.youtube_id}` : '',
        title: vid.title || '',
        channel: vid.channel || 'Panda Nest Kids Club',
        duration_sec: vid.duration_sec || 40,
        points_reward: vid.points_reward || 10,
        description: vid.description || ''
      });
    } else {
      setEditingVideo(null);
      setVideoForm({
        youtube_url: '',
        title: '',
        channel: 'Panda Nest Kids Club',
        duration_sec: 40,
        points_reward: 10,
        description: ''
      });
    }
    setIsVideoModalOpen(true);
  };

  const handleVideoSubmit = async (e) => {
    e.preventDefault();
    setVideoError('');
    if (!videoForm.youtube_url.trim()) {
      setVideoError('YouTube URL or Video ID is required.');
      return;
    }
    if (!videoForm.title.trim()) {
      setVideoError('Video title is required.');
      return;
    }
    setVideoLoading(true);
    try {
      const url = editingVideo ? `/api/videos/${editingVideo.id}` : '/api/videos';
      const method = editingVideo ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(videoForm)
      });
      await parseResponse(res, 'Failed to save video');
      setIsVideoModalOpen(false);
      fetchData();
    } catch (err) {
      setVideoError(err.message);
    } finally {
      setVideoLoading(false);
    }
  };

  const handleDeleteVideo = async (id, title) => {
    if (!window.confirm(`Are you sure you want to delete video "${title}"?`)) return;
    try {
      const res = await fetch(`/api/videos/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      await parseResponse(res, 'Failed to delete video');
      fetchData();
    } catch (err) {
      alert(err.message);
      console.error('Delete video error:', err);
    }
  };

  // Coupon Handlers
  const handleOpenCouponModal = () => {
    setCouponError('');
    setCouponForm({
      code: '',
      discount_type: 'flat',
      discount_value: '',
      min_order_amount: '',
      max_discount: '',
      usage_limit: 100
    });
    setIsCouponModalOpen(true);
  };

  const handleCouponSubmit = async (e) => {
    e.preventDefault();
    setCouponError('');
    if (!couponForm.code.trim()) {
      setCouponError('Coupon code is required.');
      return;
    }
    if (!couponForm.discount_value || Number(couponForm.discount_value) <= 0) {
      setCouponError('Please enter a valid positive discount amount.');
      return;
    }
    setCouponLoading(true);
    try {
      const res = await fetch('/api/coupons', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(couponForm)
      });
      await parseResponse(res, 'Failed to create coupon.');
      setIsCouponModalOpen(false);
      fetchData();
    } catch (err) {
      setCouponError(err.message);
    } finally {
      setCouponLoading(false);
    }
  };

  const handleToggleCoupon = async (id) => {
    try {
      const res = await fetch(`/api/coupons/${id}/toggle`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) fetchData();
    } catch (err) {
      console.error('Toggle coupon error:', err);
    }
  };

  const handleDeleteCoupon = async (id, code) => {
    if (!window.confirm(`Are you sure you want to delete coupon "${code}"?`)) return;
    try {
      const res = await fetch(`/api/coupons/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      await parseResponse(res, 'Failed to delete coupon');
      fetchData();
    } catch (err) {
      alert(err.message);
      console.error('Delete coupon error:', err);
    }
  };

  // Review Moderation Handlers
  const handleModerateReview = async (id, newStatus) => {
    try {
      const res = await fetch(`/api/reviews/${id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      await parseResponse(res, 'Failed to update review status');
      fetchData();
    } catch (err) {
      alert(err.message);
      console.error('Moderate review error:', err);
    }
  };

  const handleDeleteReview = async (id) => {
    if (!window.confirm('Are you sure you want to delete this customer review?')) return;
    try {
      const res = await fetch(`/api/reviews/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      await parseResponse(res, 'Failed to delete review');
      fetchData();
    } catch (err) {
      alert(err.message);
      console.error('Delete review error:', err);
    }
  };

  const handleOpenAddReviewModal = () => {
    setNewReviewError('');
    setNewReviewForm({
      toy_id: toys[0]?.id || '',
      user_name: '',
      user_email: '',
      rating: 5,
      comment: '',
      status: 'approved'
    });
    setIsAddReviewModalOpen(true);
  };

  const handleCreateCustomReview = async (e) => {
    e.preventDefault();
    setNewReviewError('');
    if (!newReviewForm.toy_id) {
      setNewReviewError('Please select a toy.');
      return;
    }
    setNewReviewLoading(true);
    try {
      const res = await fetch('/api/reviews/admin-create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(newReviewForm)
      });
      await parseResponse(res, 'Failed to create review.');
      setIsAddReviewModalOpen(false);
      fetchData();
    } catch (err) {
      setNewReviewError(err.message);
    } finally {
      setNewReviewLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '90vh', background: '#f8fafc', paddingBottom: '60px' }}>
      {/* Top Admin Header Bar */}
      <div style={{ background: 'white', borderBottom: '1px solid #e2e8f0', padding: '16px 0' }}>
        <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
              <span className="badge badge-green">Pandanest HQ</span>
              {effectiveIsSuperAdmin ? (
                <span className="badge badge-amber" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Crown size={12} color="#b45309" /> Super Admin
                </span>
              ) : (
                <span className="badge badge-blue" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <ShieldCheck size={12} color="#0284c7" /> Store Admin
                </span>
              )}
            </div>
            <h1 style={{ fontSize: '1.6rem', color: '#0f172a' }}>Admin Dashboard</h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.9rem', fontWeight: '800', color: '#0f172a' }}>
                {admin?.name || 'Administrator'}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{admin?.email}</div>
            </div>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => {
                logout();
                if (onLogout) onLogout();
              }}
            >
              <LogOut size={15} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      <div className="container" style={{ marginTop: '24px' }}>
        {/* Metric Cards Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '28px' }}>
          <div style={{ background: 'white', padding: '20px', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#10b981', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: '600', color: '#64748b' }}>Total Toys</span>
              <Package size={20} />
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: '800', color: '#0f172a' }}>{toys.length}</div>
          </div>

          <div style={{ background: 'white', padding: '20px', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#8b5cf6', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: '600', color: '#64748b' }}>QR Customer Leads</span>
              <Users size={20} />
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: '800', color: '#0f172a' }}>{leads.length}</div>
          </div>

          <div style={{ background: 'white', padding: '20px', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#f59e0b', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: '600', color: '#64748b' }}>Upcoming Birthdays</span>
              <Gift size={20} />
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: '800', color: '#d97706' }}>{upcomingBdaysCount}</div>
          </div>

          <div style={{ background: 'white', padding: '20px', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#059669', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: '600', color: '#64748b' }}>Total Orders</span>
              <ShoppingBag size={20} />
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: '800', color: '#0f172a' }}>{orders.length}</div>
          </div>

          {/* Today's Sales Card (Item 18 Requirement) */}
          <div style={{ background: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)', padding: '20px', borderRadius: '16px', border: '1.5px solid #a7f3d0', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#047857', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: '700', color: '#065f46' }}>Today's Sales Revenue</span>
              <Sparkles size={20} color="#059669" />
            </div>
            {(() => {
              const todayStr = new Date().toISOString().split('T')[0];
              const todayPaidOrders = orders.filter(o => {
                const isPaid = o.payment_status === 'paid' || ['Confirmed', 'Dispatched', 'Delivered'].includes(o.status);
                if (!isPaid) return false;
                const dateStr = o.created_at ? new Date(o.created_at).toISOString().split('T')[0] : '';
                return dateStr === todayStr;
              });
              const todayRev = todayPaidOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
              return (
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                  <div style={{ fontSize: '1.8rem', fontWeight: '900', color: '#065f46' }}>
                    ₹{todayRev.toLocaleString('en-IN')}
                  </div>
                  <span style={{ fontSize: '0.8rem', fontWeight: '700', color: '#047857' }}>
                    ({todayPaidOrders.length} paid order{todayPaidOrders.length === 1 ? '' : 's'})
                  </span>
                </div>
              );
            })()}
          </div>
        </div>

        {/* Tab Navigation — Clean Wrapping Pill Bar */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px',
            background: '#ffffff',
            padding: '12px',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            marginBottom: '24px',
            boxShadow: 'var(--shadow-sm)'
          }}
        >
          {[
            { id: 'inventory', label: `Products (${toys.length})`, icon: <Package size={16} /> },
            { id: 'orders', label: `Orders (${orders.length})`, icon: <ShoppingBag size={16} /> },
            {
              id: 'leads',
              label: `Customers (${leads.length})`,
              icon: <Users size={16} />,
              badge: upcomingBdaysCount > 0 ? `${upcomingBdaysCount} B-Days 🎉` : null
            },
            { id: 'truth-dare', label: '📚 Digital Books & Club', icon: <BookOpen size={16} /> },
            { id: 'certificates', label: `Certificates (${certificates.length})`, icon: <Award size={16} /> },
            { id: 'videos', label: `Videos & Intro (${videos.length})`, icon: <Video size={16} /> },
            { id: 'categories', label: `Categories (${categories.length})`, icon: <Tag size={16} /> },
            { id: 'coupons', label: `Coupons (${coupons.length})`, icon: <Ticket size={16} /> },
            { id: 'reviews', label: `Reviews (${reviews.length})`, icon: <Star size={16} /> },
            { id: 'qr', label: 'Store QR', icon: <QrCode size={16} /> },
            ...(effectiveIsSuperAdmin
              ? [{ id: 'users', label: `Staff & Roles (${teamMembers.length})`, icon: <Crown size={16} color={activeTab === 'users' ? '#ffffff' : '#d97706'} /> }]
              : [])
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '9px 14px',
                  borderRadius: '10px',
                  fontWeight: '700',
                  fontSize: '0.86rem',
                  border: isActive ? '1.5px solid #059669' : '1.5px solid #e2e8f0',
                  background: isActive ? '#10b981' : '#f8fafc',
                  color: isActive ? '#ffffff' : '#475569',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.15s ease'
                }}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge && (
                  <span className="badge badge-pink" style={{ fontSize: '0.68rem', marginLeft: '2px' }}>
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Toy Inventory Manager */}
        {activeTab === 'inventory' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '1.3rem', color: '#0f172a' }}>Toy Catalog Inventory</h2>
              <button className="btn btn-primary btn-sm" onClick={() => handleOpenToyModal()}>
                <Plus size={16} />
                <span>Add New Toy (Upload to Cloudinary)</span>
              </button>
            </div>

            <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontWeight: '700' }}>
                      <th style={{ padding: '12px 16px' }}>Toy Preview</th>
                      <th style={{ padding: '12px 16px' }}>Name</th>
                      <th style={{ padding: '12px 16px' }}>Category</th>
                      <th style={{ padding: '12px 16px' }}>Age Group</th>
                      <th style={{ padding: '12px 16px' }}>Price</th>
                      <th style={{ padding: '12px 16px' }}>Stock</th>
                      <th style={{ padding: '12px 16px' }}>Today's Sale ⚡</th>
                      <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {toys.map((toy) => (
                      <tr key={toy.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '12px 16px' }}>
                          <img
                            src={toy.image_url}
                            alt={toy.name}
                            style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '10px' }}
                            onError={(e) => {
                              e.currentTarget.src = 'https://images.unsplash.com/photo-1559454403-b8fb88521f11?w=800&auto=format&fit=crop&q=80';
                            }}
                          />
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <div style={{ fontWeight: '700', color: '#0f172a' }}>{toy.name}</div>
                          {toy.featured && <span className="badge badge-amber" style={{ fontSize: '0.65rem' }}>Featured</span>}
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <span className="badge badge-green">{toy.category}</span>
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <span
                            style={{
                              background: '#eff6ff',
                              color: '#1d4ed8',
                              border: '1px solid #bfdbfe',
                              padding: '3px 8px',
                              borderRadius: '6px',
                              fontWeight: '700',
                              fontSize: '0.78rem',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            👶 {toy.age_group}
                          </span>
                        </td>
                        <td style={{ padding: '12px 16px', fontWeight: '700', color: '#047857' }}>
                          ₹{Number(toy.price).toLocaleString('en-IN')}
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <span style={{ fontWeight: '600', color: toy.stock > 5 ? '#10b981' : '#ef4444' }}>
                            {toy.stock} units
                          </span>
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <button
                            type="button"
                            onClick={() => toggleTodaysSale(toy)}
                            className="btn-press"
                            style={{
                              padding: '5px 12px',
                              borderRadius: '12px',
                              fontSize: '0.75rem',
                              fontWeight: '800',
                              border: toy.is_todays_sale ? '1.5px solid #f43f5e' : '1.5px solid #cbd5e1',
                              background: toy.is_todays_sale ? '#fff1f2' : '#f8fafc',
                              color: toy.is_todays_sale ? '#e11d48' : '#64748b',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}
                          >
                            <span>{toy.is_todays_sale ? '🔥 In Sale (Top)' : '+ Add to Sale'}</span>
                          </button>
                        </td>
                        <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                          <button
                            onClick={() => handleOpenToyModal(toy)}
                            style={{ color: '#0284c7', marginRight: '10px' }}
                            title="Edit"
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteToy(toy.id)}
                            style={{ color: '#ef4444' }}
                            title="Delete"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Customer Leads from QR */}
        {activeTab === 'leads' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h2 style={{ fontSize: '1.3rem', color: '#0f172a' }}>QR Scan Customer Registrations</h2>
                <p style={{ color: '#64748b', fontSize: '0.85rem' }}>
                  Parents and children who registered via the in-store QR code standee.
                </p>
              </div>
            </div>

            <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontWeight: '700' }}>
                      <th style={{ padding: '12px 16px' }}>Child Name</th>
                      <th style={{ padding: '12px 16px' }}>Mobile Number</th>
                      <th style={{ padding: '12px 16px' }}>Child DOB & Age</th>
                      <th style={{ padding: '12px 16px' }}>Panda Points</th>
                      <th style={{ padding: '12px 16px' }}>Birthday Alert</th>
                      <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leads.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                          No customer leads captured yet. Scan the store QR code to submit one!
                        </td>
                      </tr>
                    ) : (
                      leads.map((lead) => (
                        <tr key={lead.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '12px 16px', fontWeight: '700', color: '#ec4899' }}>
                            {lead.child_name}
                            {lead.parent_name && <span style={{ display: 'block', fontSize: '0.75rem', color: '#64748b', fontWeight: '400' }}>Parent: {lead.parent_name}</span>}
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            <a
                              href={`tel:${lead.phone}`}
                              style={{ color: '#0284c7', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                            >
                              <Phone size={13} /> {lead.phone}
                            </a>
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            <div>{lead.dob ? new Date(lead.dob).toLocaleDateString() : 'N/A'}</div>
                            {lead.child_age !== null && (
                              <span style={{ fontSize: '0.75rem', color: '#64748b' }}>({lead.child_age} years old)</span>
                            )}
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            <span className="badge badge-amber" style={{ fontWeight: '700' }}>
                              🪙 {lead.panda_points || 100} pts
                            </span>
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            {lead.is_upcoming_birthday ? (
                              <span className="badge badge-amber" style={{ animation: 'pulseGlow 2s infinite' }}>
                                🎉 Birthday in {lead.days_until_birthday} days!
                              </span>
                            ) : (
                              <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                                in {lead.days_until_birthday} days
                              </span>
                            )}
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                            <button
                              onClick={() => handleDeleteLead(lead.id)}
                              style={{ color: '#ef4444' }}
                              title="Delete Lead"
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Customer Orders & Live Razorpay Payments Management */}
        {activeTab === 'orders' && (
          <div>
            {/* Header & Metric Overview */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CreditCard size={22} color="#059669" />
                  <h2 style={{ fontSize: '1.4rem', color: '#0f172a', margin: 0 }}>Customer Orders &amp; Razorpay Payments</h2>
                </div>
                <p style={{ color: '#64748b', fontSize: '0.85rem', margin: '4px 0 0' }}>
                  Real-time transaction tracking, verified live revenue, payment audit trails, and delivery dispatch.
                </p>
              </div>

              {/* Quick Summary Pill Bar */}
              {(() => {
                const paidOrders = orders.filter(o => o.payment_status === 'paid' || ['Confirmed', 'Dispatched', 'Delivered'].includes(o.status));
                const totalPaidRevenue = paidOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
                const pendingOrders = orders.filter(o => o.payment_status !== 'paid' && o.status === 'Pending');

                return (
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <div style={{ background: '#ecfdf5', border: '1.5px solid #a7f3d0', padding: '6px 14px', borderRadius: '12px' }}>
                      <span style={{ fontSize: '0.72rem', color: '#065f46', fontWeight: '700', textTransform: 'uppercase', display: 'block' }}>Verified Paid Revenue</span>
                      <strong style={{ fontSize: '1.05rem', color: '#047857' }}>₹{totalPaidRevenue.toLocaleString('en-IN')}</strong>
                    </div>
                    <div style={{ background: '#f8fafc', border: '1.5px solid #e2e8f0', padding: '6px 14px', borderRadius: '12px' }}>
                      <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: '700', textTransform: 'uppercase', display: 'block' }}>Paid Orders</span>
                      <strong style={{ fontSize: '1.05rem', color: '#0f172a' }}>{paidOrders.length}</strong>
                    </div>
                    <div style={{ background: '#fffbeb', border: '1.5px solid #fde68a', padding: '6px 14px', borderRadius: '12px' }}>
                      <span style={{ fontSize: '0.72rem', color: '#92400e', fontWeight: '700', textTransform: 'uppercase', display: 'block' }}>Pending / Incomplete</span>
                      <strong style={{ fontSize: '1.05rem', color: '#b45309' }}>{pendingOrders.length}</strong>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Controls Bar: Search & Status Filters */}
            <div
              style={{
                background: 'white',
                padding: '14px 18px',
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
                boxShadow: 'var(--shadow-sm)'
              }}
            >
              {/* Search Bar */}
              <div style={{ position: 'relative', flex: '1', minWidth: '260px' }}>
                <Search size={16} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  placeholder="Search by Order #, Payment ID (pay_...), Customer, or Phone..."
                  value={orderSearchQuery}
                  onChange={(e) => setOrderSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px 8px 36px',
                    borderRadius: '10px',
                    border: '1.5px solid #cbd5e1',
                    fontSize: '0.85rem',
                    outline: 'none'
                  }}
                />
              </div>

              {/* Status Filter Buttons & Excel/CSV Export */}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await fetch('/api/orders/export/csv', {
                        headers: { Authorization: `Bearer ${token}` }
                      });
                      if (!res.ok) throw new Error('Failed to export orders');
                      const blob = await res.blob();
                      const url = window.URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `pandanest_orders_${new Date().toISOString().slice(0, 10)}.csv`;
                      document.body.appendChild(a);
                      a.click();
                      window.URL.revokeObjectURL(url);
                      document.body.removeChild(a);
                    } catch (err) {
                      alert('Failed to export orders: ' + err.message);
                    }
                  }}
                  title="Export orders to Excel / CSV file"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    borderRadius: '10px',
                    background: '#047857',
                    color: '#ffffff',
                    border: 'none',
                    fontWeight: '700',
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    boxShadow: '0 2px 8px rgba(4, 120, 87, 0.25)'
                  }}
                >
                  <Download size={14} />
                  <span>Export to Excel (CSV)</span>
                </button>
                {(() => {
                  const paidCount = orders.filter(o => o.payment_status === 'paid' || ['Confirmed', 'Dispatched', 'Delivered'].includes(o.status)).length;
                  const pendingCount = orders.filter(o => o.payment_status !== 'paid' && o.status === 'Pending').length;

                  return [
                    { id: 'all', label: `All Orders (${orders.length})` },
                    { id: 'paid', label: `💳 Paid Online (${paidCount})` },
                    { id: 'pending', label: `⏳ Pending / Abandoned (${pendingCount})` }
                  ].map(f => {
                    const isSelected = orderPaymentFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setOrderPaymentFilter(f.id)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '20px',
                          fontSize: '0.8rem',
                          fontWeight: '700',
                          border: isSelected ? '1.5px solid #10b981' : '1.5px solid #e2e8f0',
                          background: isSelected ? '#10b981' : '#f8fafc',
                          color: isSelected ? '#ffffff' : '#475569',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        {f.label}
                      </button>
                    );
                  });
                })()}
              </div>
            </div>

            {/* Orders Table */}
            <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontWeight: '700', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      <th style={{ padding: '12px 14px' }}>Order &amp; Date</th>
                      <th style={{ padding: '12px 14px' }}>Customer Info</th>
                      <th style={{ padding: '12px 14px' }}>Delivery Address</th>
                      <th style={{ padding: '12px 14px' }}>Items</th>
                      <th style={{ padding: '12px 14px' }}>Payment Audit (Razorpay)</th>
                      <th style={{ padding: '12px 14px' }}>Amount &amp; Discounts</th>
                      <th style={{ padding: '12px 14px' }}>Delivery Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      const query = orderSearchQuery.toLowerCase().trim();
                      const filteredOrders = orders.filter(order => {
                        // Payment filter
                        const isPaid = order.payment_status === 'paid' || ['Confirmed', 'Dispatched', 'Delivered'].includes(order.status);
                        if (orderPaymentFilter === 'paid' && !isPaid) return false;
                        if (orderPaymentFilter === 'pending' && isPaid) return false;

                        // Search query
                        if (query) {
                          const orderNum = (order.order_number || '').toLowerCase();
                          const custName = (order.customer_name || '').toLowerCase();
                          const custPhone = (order.phone || '').toLowerCase();
                          const payId = (order.razorpay_payment_id || '').toLowerCase();
                          const rzpOrderId = (order.razorpay_order_id || '').toLowerCase();
                          return orderNum.includes(query) || custName.includes(query) || custPhone.includes(query) || payId.includes(query) || rzpOrderId.includes(query);
                        }
                        return true;
                      });

                      if (filteredOrders.length === 0) {
                        return (
                          <tr>
                            <td colSpan={7} style={{ textAlign: 'center', padding: '48px 20px', color: '#94a3b8' }}>
                              <div style={{ fontSize: '36px', marginBottom: '8px' }}>📦</div>
                              <p style={{ margin: 0, fontWeight: '600' }}>No orders found matching the filter or search criteria.</p>
                            </td>
                          </tr>
                        );
                      }

                      return filteredOrders.map((order) => {
                        let parsedItems = [];
                        try {
                          parsedItems = typeof order.items === 'string' ? JSON.parse(order.items) : order.items;
                        } catch {
                          parsedItems = [];
                        }

                        const isPaid = order.payment_status === 'paid' || ['Confirmed', 'Dispatched', 'Delivered'].includes(order.status);
                        const orderDate = order.created_at ? new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
                        const verifiedDate = order.payment_verified_at ? new Date(order.payment_verified_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';

                        return (
                          <tr key={order.id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s ease' }}>
                            {/* Column 1: Order # & Date */}
                            <td style={{ padding: '12px 14px', verticalAlign: 'top' }}>
                              <div style={{ fontWeight: '800', color: '#0f172a', fontSize: '0.92rem' }}>
                                {order.order_number}
                              </div>
                              <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginTop: '2px' }}>
                                {orderDate}
                              </div>
                              <button
                                type="button"
                                onClick={() => setSelectedOrderForAudit(order)}
                                style={{
                                  background: '#f1f5f9',
                                  border: '1px solid #cbd5e1',
                                  borderRadius: '6px',
                                  padding: '2px 8px',
                                  fontSize: '0.72rem',
                                  fontWeight: '700',
                                  color: '#0284c7',
                                  cursor: 'pointer',
                                  marginTop: '6px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px'
                                }}
                              >
                                <FileText size={11} /> View Audit
                              </button>
                            </td>

                            {/* Column 2: Customer */}
                            <td style={{ padding: '12px 14px', verticalAlign: 'top' }}>
                              <div style={{ fontWeight: '700', color: '#0f172a' }}>{order.customer_name}</div>
                              <div style={{ fontSize: '0.78rem', color: '#059669', fontWeight: '600', marginTop: '2px' }}>
                                📞 {order.phone}
                              </div>
                              {order.user_email && (
                                <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '1px', wordBreak: 'break-all' }}>
                                  ✉️ {order.user_email}
                                </div>
                              )}
                            </td>

                            {/* Column 3: Delivery Address */}
                            <td style={{ padding: '12px 14px', verticalAlign: 'top', maxWidth: '200px' }}>
                              <div style={{ fontSize: '0.8rem', color: '#334155', lineHeight: '1.3' }}>
                                {order.address}
                              </div>
                              <div style={{ fontSize: '0.74rem', color: '#94a3b8', fontWeight: '600', marginTop: '3px' }}>
                                {order.city} - {order.pincode}
                              </div>
                            </td>

                            {/* Column 4: Items */}
                            <td style={{ padding: '12px 14px', verticalAlign: 'top', maxWidth: '220px' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                {parsedItems.map((i, idx) => (
                                  <div key={idx} style={{ fontSize: '0.78rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <span style={{ background: '#ecfdf5', color: '#065f46', padding: '1px 5px', borderRadius: '4px', fontSize: '0.68rem', fontWeight: '800' }}>
                                      {i.quantity}x
                                    </span>
                                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                      {i.name}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </td>

                            {/* Column 5: Payment Audit (Razorpay) */}
                            <td style={{ padding: '12px 14px', verticalAlign: 'top', minWidth: '180px' }}>
                              {isPaid ? (
                                <div>
                                  <span
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      background: '#ecfdf5',
                                      color: '#065f46',
                                      border: '1px solid #a7f3d0',
                                      padding: '2px 8px',
                                      borderRadius: '12px',
                                      fontSize: '0.72rem',
                                      fontWeight: '800'
                                    }}
                                  >
                                    <CheckCircle size={11} color="#059669" /> PAID ONLINE 💳
                                  </span>

                                  {order.razorpay_payment_id && (
                                    <div style={{ marginTop: '5px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                      <code style={{ fontSize: '0.72rem', background: '#f1f5f9', padding: '2px 5px', borderRadius: '4px', color: '#334155' }}>
                                        {order.razorpay_payment_id}
                                      </code>
                                      <button
                                        type="button"
                                        onClick={() => handleCopy(order.razorpay_payment_id, order.razorpay_payment_id)}
                                        title="Copy Payment ID"
                                        style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '2px', color: '#64748b' }}
                                      >
                                        {copiedId === order.razorpay_payment_id ? <Check size={12} color="#059669" /> : <Copy size={12} />}
                                      </button>
                                    </div>
                                  )}

                                  {verifiedDate && (
                                    <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '3px' }}>
                                      Verified: {verifiedDate}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <div>
                                  <span
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      background: '#fffbeb',
                                      color: '#92400e',
                                      border: '1px solid #fde68a',
                                      padding: '2px 8px',
                                      borderRadius: '12px',
                                      fontSize: '0.72rem',
                                      fontWeight: '800'
                                    }}
                                  >
                                    <Clock size={11} color="#d97706" /> PAYMENT PENDING ⏳
                                  </span>
                                  <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: '3px' }}>
                                    Checkout started, waiting for completion
                                  </div>
                                </div>
                              )}
                            </td>

                            {/* Column 6: Amount & Discounts */}
                            <td style={{ padding: '12px 14px', verticalAlign: 'top' }}>
                              <div style={{ fontWeight: '900', color: isPaid ? '#047857' : '#94a3b8', fontSize: '0.95rem' }}>
                                ₹{Number(order.total_amount).toLocaleString('en-IN')}
                              </div>

                              {/* Coupon badge if applied */}
                              {order.coupon_code && (
                                <div style={{ fontSize: '0.7rem', color: '#be123c', fontWeight: '700', marginTop: '2px' }}>
                                  🏷️ {order.coupon_code} (-₹{Number(order.coupon_discount || 0)})
                                </div>
                              )}

                              {/* Points badge if redeemed */}
                              {order.points_used > 0 && (
                                <div style={{ fontSize: '0.7rem', color: '#b45309', fontWeight: '700', marginTop: '1px' }}>
                                  🪙 {order.points_used} pts (-₹{Math.floor(order.points_used / 10)})
                                </div>
                              )}
                            </td>

                            {/* Column 7: Delivery Status Dropdown */}
                            <td style={{ padding: '12px 14px', verticalAlign: 'top' }}>
                              <select
                                value={order.status}
                                onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value)}
                                style={{
                                  padding: '5px 8px',
                                  borderRadius: '8px',
                                  fontSize: '0.78rem',
                                  fontWeight: '700',
                                  border: '1px solid #cbd5e1',
                                  background:
                                    order.status === 'Delivered' ? '#ecfdf5' :
                                    order.status === 'Confirmed' ? '#f0fdf4' :
                                    order.status === 'Dispatched' ? '#eff6ff' :
                                    order.status === 'Pending' ? '#fffbeb' : '#fef2f2',
                                  color:
                                    order.status === 'Delivered' ? '#059669' :
                                    order.status === 'Confirmed' ? '#15803d' :
                                    order.status === 'Dispatched' ? '#1d4ed8' :
                                    order.status === 'Pending' ? '#b45309' : '#b91c1c',
                                  cursor: 'pointer'
                                }}
                              >
                                <option value="Pending">Pending</option>
                                <option value="Confirmed">Confirmed</option>
                                <option value="Dispatched">Dispatched</option>
                                <option value="Delivered">Delivered</option>
                                <option value="Cancelled">Cancelled</option>
                              </select>
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Modal: Complete Payment & Order Audit Trail */}
            {selectedOrderForAudit && (
              <div
                className="modal-overlay"
                style={{
                  position: 'fixed',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background: 'rgba(15, 23, 42, 0.65)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  zIndex: 9999,
                  padding: '16px'
                }}
                onClick={() => setSelectedOrderForAudit(null)}
              >
                <div
                  style={{
                    background: 'white',
                    borderRadius: '20px',
                    maxWidth: '600px',
                    width: '100%',
                    padding: '24px',
                    maxHeight: '90vh',
                    overflowY: 'auto',
                    boxShadow: '0 20px 40px rgba(0, 0, 0, 0.25)',
                    position: 'relative'
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedOrderForAudit(null)}
                    style={{
                      position: 'absolute',
                      top: '16px',
                      right: '16px',
                      background: '#f1f5f9',
                      border: 'none',
                      borderRadius: '50%',
                      width: '32px',
                      height: '32px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    ✕
                  </button>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                    <ShieldCheck size={24} color="#059669" />
                    <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#0f172a' }}>
                      Payment &amp; Order Audit: {selectedOrderForAudit.order_number}
                    </h3>
                  </div>

                  <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '16px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '0.85rem' }}>
                      <div>
                        <span style={{ color: '#64748b', fontSize: '0.74rem', textTransform: 'uppercase', fontWeight: '700' }}>Customer</span>
                        <div style={{ fontWeight: '700', color: '#0f172a' }}>{selectedOrderForAudit.customer_name}</div>
                        <div style={{ color: '#059669' }}>{selectedOrderForAudit.phone}</div>
                        <div style={{ color: '#64748b', fontSize: '0.78rem' }}>{selectedOrderForAudit.user_email || 'No email provided'}</div>
                      </div>
                      <div>
                        <span style={{ color: '#64748b', fontSize: '0.74rem', textTransform: 'uppercase', fontWeight: '700' }}>Delivery Destination</span>
                        <div style={{ color: '#334155' }}>{selectedOrderForAudit.address}</div>
                        <div style={{ fontWeight: '700', color: '#0f172a' }}>{selectedOrderForAudit.city} - {selectedOrderForAudit.pincode}</div>
                      </div>
                    </div>
                  </div>

                  {/* Cryptographic Payment Audit Box */}
                  <div style={{ background: '#ecfdf5', border: '1.5px solid #a7f3d0', borderRadius: '14px', padding: '14px', marginBottom: '16px' }}>
                    <div style={{ fontWeight: '800', color: '#065f46', fontSize: '0.88rem', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <CreditCard size={16} /> Razorpay Cryptographic Audit Trail
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.8rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ color: '#047857' }}>Payment Status:</span>
                        <strong style={{ color: selectedOrderForAudit.payment_status === 'paid' ? '#047857' : '#b45309', textTransform: 'uppercase' }}>
                          {selectedOrderForAudit.payment_status || 'Pending'}
                        </strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ color: '#047857' }}>Razorpay Order ID:</span>
                        <code style={{ background: 'white', padding: '1px 6px', borderRadius: '4px' }}>
                          {selectedOrderForAudit.razorpay_order_id || 'N/A'}
                        </code>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ color: '#047857' }}>Razorpay Payment ID:</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <code style={{ background: 'white', padding: '1px 6px', borderRadius: '4px' }}>
                            {selectedOrderForAudit.razorpay_payment_id || 'Not Yet Paid'}
                          </code>
                          {selectedOrderForAudit.razorpay_payment_id && (
                            <button
                              type="button"
                              onClick={() => handleCopy(selectedOrderForAudit.razorpay_payment_id, 'modal-pay')}
                              style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#059669' }}
                            >
                              {copiedId === 'modal-pay' ? <Check size={12} /> : <Copy size={12} />}
                            </button>
                          )}
                        </div>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ color: '#047857' }}>Verified Timestamp:</span>
                        <span>{selectedOrderForAudit.payment_verified_at ? new Date(selectedOrderForAudit.payment_verified_at).toLocaleString('en-IN') : 'N/A'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Financial Breakdown */}
                  <div style={{ border: '1px solid #e2e8f0', borderRadius: '14px', padding: '14px', marginBottom: '16px' }}>
                    <div style={{ fontWeight: '800', color: '#0f172a', fontSize: '0.88rem', marginBottom: '8px' }}>
                      Financial Breakdown
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.84rem' }}>
                      {selectedOrderForAudit.coupon_code && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#be123c' }}>
                          <span>Coupon ({selectedOrderForAudit.coupon_code}):</span>
                          <span>-₹{Number(selectedOrderForAudit.coupon_discount || 0)}</span>
                        </div>
                      )}
                      {selectedOrderForAudit.points_used > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#b45309' }}>
                          <span>Panda Points ({selectedOrderForAudit.points_used} coins):</span>
                          <span>-₹{Math.floor(selectedOrderForAudit.points_used / 10)}</span>
                        </div>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '900', color: '#047857', borderTop: '1px dashed #cbd5e1', paddingTop: '6px', marginTop: '2px', fontSize: '1.05rem' }}>
                        <span>Total Paid:</span>
                        <span>₹{Number(selectedOrderForAudit.total_amount).toLocaleString('en-IN')}</span>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      type="button"
                      onClick={() => handleDeleteOrder(selectedOrderForAudit.id, selectedOrderForAudit.order_number)}
                      style={{
                        padding: '10px 16px',
                        background: '#fef2f2',
                        color: '#dc2626',
                        border: '1px solid #fecdd3',
                        borderRadius: '10px',
                        fontWeight: '700',
                        fontSize: '0.85rem',
                        cursor: 'pointer'
                      }}
                    >
                      Delete Order
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedOrderForAudit(null)}
                      className="btn btn-secondary"
                      style={{ flex: 1, padding: '10px' }}
                    >
                      Close Audit View
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 4: User & Role Handling (Super Admin Exclusive) */}
        {activeTab === 'users' && effectiveIsSuperAdmin && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Crown size={20} color="#d97706" />
                  <h2 style={{ fontSize: '1.4rem', color: '#0f172a' }}>User & Role Handling (Hierarchy)</h2>
                </div>
                <p style={{ color: '#64748b', fontSize: '0.85rem' }}>
                  Three hierarchy tiers: <strong>Super Admin</strong>, <strong>Admin</strong>, and <strong>User</strong>. Promote or demote team members as Super Admin.
                </p>
              </div>

              <button className="btn btn-primary btn-sm" onClick={() => handleOpenPromoteModal()}>
                <UserPlus size={16} />
                <span>Promote / Add New Admin</span>
              </button>
            </div>

            {/* Hierarchy Explainer Banner */}
            <div
              style={{
                background: 'linear-gradient(135deg, #fef3c7 0%, #ffffff 100%)',
                border: '1.5px solid #fde68a',
                borderRadius: '16px',
                padding: '16px 20px',
                marginBottom: '20px',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: '14px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                <span style={{ fontSize: '24px' }}>👑</span>
                <div>
                  <div style={{ fontWeight: '800', color: '#92400e', fontSize: '0.9rem' }}>Tier 1: Super Admin</div>
                  <p style={{ fontSize: '0.8rem', color: '#78350f' }}>Full control over system, inventory, orders, leads, and promotes/demotes admins.</p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                <span style={{ fontSize: '24px' }}>🛡️</span>
                <div>
                  <div style={{ fontWeight: '800', color: '#0369a1', fontSize: '0.9rem' }}>Tier 2: Admin</div>
                  <p style={{ fontSize: '0.8rem', color: '#0c4a6e' }}>Manages toy inventory, uploads photos via Cloudinary, and manages orders/leads.</p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                <span style={{ fontSize: '24px' }}>👤</span>
                <div>
                  <div style={{ fontWeight: '800', color: '#334155', fontSize: '0.9rem' }}>Tier 3: User</div>
                  <p style={{ fontSize: '0.8rem', color: '#475569' }}>Standard storefront customer/member. Can be promoted to Admin anytime by Super Admin.</p>
                </div>
              </div>
            </div>

            {/* Team Table */}
            <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontWeight: '700' }}>
                      <th style={{ padding: '12px 16px' }}>Team Member</th>
                      <th style={{ padding: '12px 16px' }}>Email & Phone</th>
                      <th style={{ padding: '12px 16px' }}>Current Role Hierarchy</th>
                      <th style={{ padding: '12px 16px' }}>Date Added</th>
                      <th style={{ padding: '12px 16px', textAlign: 'right' }}>Role Actions (Promote / Demote)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {teamMembers.map((member) => {
                      const isSelf = String(member.id) === String(admin?.id);
                      return (
                        <tr key={member.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '12px 16px' }}>
                            <div style={{ fontWeight: '700', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                              {member.name || 'Admin'}
                              {isSelf && (
                                <span className="badge badge-green" style={{ fontSize: '0.65rem' }}>You</span>
                              )}
                            </div>
                          </td>

                          <td style={{ padding: '12px 16px' }}>
                            <div style={{ color: '#0f172a', fontWeight: '500' }}>{member.email}</div>
                            {member.phone && <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{member.phone}</div>}
                          </td>

                          <td style={{ padding: '12px 16px' }}>
                            {member.role === 'super_admin' ? (
                              <span className="badge badge-amber" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem' }}>
                                <Crown size={13} color="#b45309" /> Super Admin
                              </span>
                            ) : member.role === 'admin' ? (
                              <span className="badge badge-blue" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem' }}>
                                <ShieldCheck size={13} color="#0284c7" /> Admin
                              </span>
                            ) : (
                              <span className="badge" style={{ background: '#f1f5f9', color: '#64748b', fontSize: '0.8rem' }}>
                                👤 User (Revoked)
                              </span>
                            )}
                          </td>

                          <td style={{ padding: '12px 16px', color: '#64748b', fontSize: '0.85rem' }}>
                            {member.created_at ? new Date(member.created_at).toLocaleDateString() : 'Active'}
                          </td>

                          <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                            <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                              {/* If Admin: can promote to Super Admin OR demote to User */}
                              {member.role === 'admin' && (
                                <>
                                  <button
                                    onClick={() => handleChangeRole(member.id, 'super_admin')}
                                    style={{
                                      background: '#fef3c7',
                                      color: '#b45309',
                                      border: '1px solid #fde68a',
                                      borderRadius: '8px',
                                      padding: '4px 8px',
                                      fontSize: '0.75rem',
                                      fontWeight: '700',
                                      cursor: 'pointer'
                                    }}
                                    title="Promote to Super Admin"
                                  >
                                    Promote to Super Admin 👑
                                  </button>

                                  <button
                                    onClick={() => handleChangeRole(member.id, 'user')}
                                    style={{
                                      background: '#f1f5f9',
                                      color: '#475569',
                                      border: '1px solid #cbd5e1',
                                      borderRadius: '8px',
                                      padding: '4px 8px',
                                      fontSize: '0.75rem',
                                      fontWeight: '700',
                                      cursor: 'pointer'
                                    }}
                                    title="Demote to User (Revokes admin access)"
                                  >
                                    Demote to User 👤
                                  </button>
                                </>
                              )}

                              {/* If Super Admin (not self): can demote to Admin */}
                              {member.role === 'super_admin' && !isSelf && (
                                <button
                                  onClick={() => handleChangeRole(member.id, 'admin')}
                                  style={{
                                    background: '#e0f2fe',
                                    color: '#0369a1',
                                    border: '1px solid #bae6fd',
                                    borderRadius: '8px',
                                    padding: '4px 8px',
                                    fontSize: '0.75rem',
                                    fontWeight: '700',
                                    cursor: 'pointer'
                                  }}
                                  title="Demote to Admin"
                                >
                                  Demote to Admin 🛡️
                                </button>
                              )}

                              {/* If User (demoted): can promote back to Admin */}
                              {member.role === 'user' && (
                                <button
                                  onClick={() => handleChangeRole(member.id, 'admin')}
                                  style={{
                                    background: '#ecfdf5',
                                    color: '#047857',
                                    border: '1px solid #a7f3d0',
                                    borderRadius: '8px',
                                    padding: '4px 8px',
                                    fontSize: '0.75rem',
                                    fontWeight: '700',
                                    cursor: 'pointer'
                                  }}
                                  title="Promote to Admin"
                                >
                                  Restore Admin 🛡️
                                </button>
                              )}

                              {!isSelf && (
                                <button
                                  onClick={() => handleDeleteUser(member.id)}
                                  style={{ color: '#ef4444', padding: '4px' }}
                                  title="Delete Account"
                                >
                                  <Trash2 size={15} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 5: In-Store QR Standee Generator */}
        {activeTab === 'qr' && (
          <div style={{ maxWidth: '600px', margin: '0 auto', textAlign: 'center' }}>
            <div style={{ marginBottom: '20px' }}>
              <h2 style={{ fontSize: '1.5rem', color: '#0f172a' }}>Printable In-Store Standee</h2>
              <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
                Download or print this high-resolution poster for your shop counter.
              </p>
            </div>

            <div
              style={{
                background: 'linear-gradient(180deg, #ecfdf5 0%, #ffffff 100%)',
                border: '2px solid #10b981',
                borderRadius: '24px',
                padding: '36px 24px',
                boxShadow: 'var(--shadow-xl)',
                marginBottom: '24px'
              }}
            >
              <img
                src="/logo.jpeg"
                alt="Panda Nest Logo"
                style={{
                  height: '84px',
                  width: 'auto',
                  marginBottom: '12px',
                  borderRadius: '14px',
                  background: 'white',
                  padding: '4px 10px',
                  boxShadow: '0 6px 16px rgba(0,0,0,0.06)'
                }}
              />
              <h3 style={{ fontSize: '1.8rem', color: '#047857', marginBottom: '6px' }}>Panda Nest Toy Haven</h3>
              <p style={{ fontSize: '1rem', color: '#64748b', marginBottom: '20px' }}>
                Scan with any phone camera to unlock 100 Panda Points, birthday rewards & browse all toys!
              </p>

              <div
                style={{
                  background: 'white',
                  padding: '16px',
                  borderRadius: '20px',
                  display: 'inline-block',
                  boxShadow: '0 8px 20px rgba(0,0,0,0.08)'
                }}
              >
                {adminQrUrl ? (
                  <img src={adminQrUrl} alt="Store QR" style={{ width: '240px', height: '240px', display: 'block' }} />
                ) : (
                  <div>Generating...</div>
                )}
              </div>

              <div style={{ marginTop: '16px', fontSize: '1rem', fontWeight: '800', color: '#10b981' }}>
                pandanest.in
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                className="btn btn-primary"
                onClick={() => {
                  const a = document.createElement('a');
                  a.href = adminQrUrl;
                  a.download = 'pandanest-store-qr.png';
                  a.click();
                }}
              >
                <Download size={16} /> Download Standee PNG
              </button>
              <button className="btn btn-secondary" onClick={() => window.print()}>
                <Printer size={16} /> Print Standee
              </button>
            </div>
          </div>
        )}

        {/* Tab 6: Product Categories Manager */}
        {activeTab === 'categories' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h2 style={{ fontSize: '1.3rem', color: '#0f172a', margin: '0 0 4px' }}>Product Categories</h2>
                <p style={{ fontSize: '0.85rem', color: '#64748b', margin: 0 }}>
                  Manage toy catalog categories visible to shoppers and in filters.
                </p>
              </div>
              <button className="btn btn-primary btn-sm" onClick={() => handleOpenCategoryModal()}>
                <Plus size={16} />
                <span>Add Category</span>
              </button>
            </div>

            <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontWeight: '700' }}>
                      <th style={{ padding: '12px 16px' }}>Category Name</th>
                      <th style={{ padding: '12px 16px' }}>Description</th>
                      <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.length === 0 ? (
                      <tr>
                        <td colSpan="3" style={{ padding: '24px', textAlign: 'center', color: '#94a3b8' }}>
                          No categories found. Click "Add Category" above to create one.
                        </td>
                      </tr>
                    ) : (
                      categories.map((cat) => (
                        <tr key={cat.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '12px 16px' }}>
                            <span className="badge badge-green" style={{ fontSize: '0.85rem' }}>{cat.name}</span>
                          </td>
                          <td style={{ padding: '12px 16px', color: '#64748b' }}>
                            {cat.description || '—'}
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                            <button
                              onClick={() => handleOpenCategoryModal(cat)}
                              style={{ color: '#0284c7', marginRight: '10px' }}
                              title="Edit"
                            >
                              <Edit size={16} />
                            </button>
                            <button
                              onClick={() => handleDeleteCategory(cat.id, cat.name)}
                              style={{ color: '#ef4444' }}
                              title="Delete"
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 7: Activity Videos Manager */}
        {activeTab === 'videos' && (
          <div>
            {/* Dedicated Section: Panda Club Main Showcase Video */}
            <div
              style={{
                background: 'linear-gradient(135deg, #ecfdf5 0%, #ffffff 100%)',
                border: '2px solid #10b981',
                borderRadius: '18px',
                padding: '22px',
                marginBottom: '28px',
                boxShadow: '0 8px 20px rgba(16, 185, 129, 0.08)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <span className="badge badge-green" style={{ fontSize: '0.75rem', fontWeight: '800', marginBottom: '4px' }}>
                    🎬 MAIN PANDA CLUB VIDEO
                  </span>
                  <h2 style={{ fontSize: '1.25rem', color: '#065f46', margin: '4px 0 2px', fontWeight: '800' }}>
                    Panda Club Main Showcase Video (Top Hero)
                  </h2>
                  <p style={{ fontSize: '0.84rem', color: '#475569', margin: 0 }}>
                    This is the main video shown immediately when anyone opens the Panda Club page.
                  </p>
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', background: '#ffffff', padding: '8px 14px', borderRadius: '10px', border: '1.5px solid #a7f3d0', fontWeight: '700', fontSize: '0.85rem', color: '#047857' }}>
                  <input
                    type="checkbox"
                    checked={!!introVideoForm.enabled}
                    onChange={(e) => setIntroVideoForm({ ...introVideoForm, enabled: e.target.checked })}
                    style={{ width: '17px', height: '17px', accentColor: '#10b981' }}
                  />
                  <span>Show on Panda Club</span>
                </label>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label className="form-label" style={{ fontSize: '0.8rem' }}>YouTube Video Link or ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="https://www.youtube.com/watch?v=..."
                    value={introVideoForm.youtube_url || ''}
                    onChange={(e) => setIntroVideoForm({ ...introVideoForm, youtube_url: e.target.value })}
                  />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '0.8rem' }}>Showcase Title *</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Panda Nest Adventures & Storytime"
                    value={introVideoForm.title || ''}
                    onChange={(e) => setIntroVideoForm({ ...introVideoForm, title: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  disabled={introSaving}
                  className="btn btn-primary btn-sm"
                  style={{ padding: '10px 20px', fontWeight: '800' }}
                  onClick={async () => {
                    setIntroSaving(true);
                    setIntroMsg('');
                    try {
                      const res = await fetch('/api/videos/intro', {
                        method: 'PUT',
                        headers: {
                          'Content-Type': 'application/json',
                          Authorization: `Bearer ${token}`
                        },
                        body: JSON.stringify(introVideoForm)
                      });
                      const data = await parseResponse(res, 'Failed to update main video.');
                      if (data.intro) setIntroVideoForm(data.intro);
                      setIntroMsg('✅ Main Showcase Video updated!');
                    } catch (err) {
                      setIntroMsg('❌ ' + err.message);
                    } finally {
                      setIntroSaving(false);
                    }
                  }}
                >
                  {introSaving ? 'Saving...' : 'Save Main Showcase Video'}
                </button>
                {introMsg && (
                  <span style={{ fontSize: '0.85rem', fontWeight: '700', color: introMsg.startsWith('✅') ? '#047857' : '#dc2626' }}>
                    {introMsg}
                  </span>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h2 style={{ fontSize: '1.3rem', color: '#0f172a', margin: '0 0 4px' }}>Activity Videos</h2>
                <p style={{ fontSize: '0.85rem', color: '#64748b', margin: 0 }}>
                  Add YouTube video links shown in the Panda Club page for children to watch and earn points.
                </p>
              </div>
              <button className="btn btn-primary btn-sm" onClick={() => handleOpenVideoModal()}>
                <Plus size={16} />
                <span>Add YouTube Video</span>
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
              {videos.length === 0 ? (
                <div style={{ background: 'white', padding: '36px', borderRadius: '16px', border: '1px solid #e2e8f0', textAlign: 'center', color: '#94a3b8', gridColumn: '1 / -1' }}>
                  No activity videos added yet. Click "Add YouTube Video" above.
                </div>
              ) : (
                videos.map((vid) => (
                  <div
                    key={vid.id}
                    style={{
                      background: 'white',
                      borderRadius: '16px',
                      border: '1px solid #e2e8f0',
                      overflow: 'hidden',
                      boxShadow: 'var(--shadow-sm)',
                      display: 'flex',
                      flexDirection: 'column'
                    }}
                  >
                    <div style={{ position: 'relative', paddingBottom: '56.25%', height: 0, background: '#000' }}>
                      <iframe
                        src={`https://www.youtube-nocookie.com/embed/${vid.youtube_id}?autoplay=0&rel=0`}
                        title={vid.title}
                        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 'none' }}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                    <div style={{ padding: '16px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                          <span className="badge badge-amber" style={{ fontSize: '0.75rem' }}>
                            +{vid.points_reward || 10} Points
                          </span>
                          <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                            ⏱️ {vid.duration_sec || 40}s
                          </span>
                        </div>
                        <h4 style={{ fontSize: '1rem', color: '#0f172a', margin: '0 0 6px', fontWeight: '700', lineHeight: 1.3 }}>
                          {vid.title}
                        </h4>
                        <div style={{ fontSize: '0.8rem', color: '#047857', fontWeight: '600', marginBottom: '8px' }}>
                          📺 {vid.channel || 'Panda Nest Kids Club'}
                        </div>
                        <p style={{ fontSize: '0.8rem', color: '#64748b', margin: '0 0 12px', lineHeight: 1.4 }}>
                          {vid.description || 'No description provided.'}
                        </p>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', borderTop: '1px solid #f1f5f9', paddingTop: '10px' }}>
                        <button
                          onClick={() => handleOpenVideoModal(vid)}
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '6px 12px' }}
                        >
                          <Edit size={14} /> Edit
                        </button>
                        <button
                          onClick={() => handleDeleteVideo(vid.id, vid.title)}
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '6px 12px', color: '#ef4444', borderColor: '#fecaca' }}
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Tab 8: Coupons & Promo Codes Manager */}
        {activeTab === 'coupons' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h2 style={{ fontSize: '1.3rem', color: '#0f172a', margin: '0 0 4px' }}>Discount Coupons & Promo Codes</h2>
                <p style={{ fontSize: '0.85rem', color: '#64748b', margin: 0 }}>
                  Create flat or percentage discount vouchers for marketing campaigns and storefront checkouts.
                </p>
              </div>
              <button className="btn btn-primary btn-sm" onClick={handleOpenCouponModal}>
                <Plus size={16} />
                <span>Create New Coupon</span>
              </button>
            </div>

            <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontWeight: '700' }}>
                      <th style={{ padding: '12px 16px' }}>Coupon Code</th>
                      <th style={{ padding: '12px 16px' }}>Discount</th>
                      <th style={{ padding: '12px 16px' }}>Min Order</th>
                      <th style={{ padding: '12px 16px' }}>Max Cap</th>
                      <th style={{ padding: '12px 16px' }}>Redeemed</th>
                      <th style={{ padding: '12px 16px' }}>Status</th>
                      <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {coupons.length === 0 ? (
                      <tr>
                        <td colSpan="7" style={{ padding: '24px', textAlign: 'center', color: '#94a3b8' }}>
                          No coupons created yet. Click "Create New Coupon" to set up your first promo code.
                        </td>
                      </tr>
                    ) : (
                      coupons.map((c) => (
                        <tr key={c.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '12px 16px' }}>
                            <span className="badge badge-green" style={{ fontSize: '0.85rem', fontWeight: '800', letterSpacing: '0.5px' }}>
                              {c.code}
                            </span>
                          </td>
                          <td style={{ padding: '12px 16px', fontWeight: '700', color: '#047857' }}>
                            {c.discount_type === 'percentage' ? `${c.discount_value}% OFF` : `₹${c.discount_value} FLAT`}
                          </td>
                          <td style={{ padding: '12px 16px', color: '#64748b' }}>
                            ₹{c.min_order_amount || 0}
                          </td>
                          <td style={{ padding: '12px 16px', color: '#64748b' }}>
                            {c.max_discount ? `₹${c.max_discount}` : 'No limit'}
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            <span style={{ fontWeight: '600' }}>{c.used_count || 0}</span> / {c.usage_limit || '∞'}
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            <span
                              style={{
                                background: c.is_active ? '#ecfdf5' : '#fee2e2',
                                color: c.is_active ? '#047857' : '#991b1b',
                                padding: '3px 10px',
                                borderRadius: '9999px',
                                fontSize: '0.75rem',
                                fontWeight: '700'
                              }}
                            >
                              {c.is_active ? 'Active' : 'Disabled'}
                            </span>
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                            <button
                              onClick={() => handleToggleCoupon(c.id)}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: c.is_active ? '#b45309' : '#047857',
                                fontSize: '0.8rem',
                                fontWeight: '700',
                                marginRight: '12px',
                                cursor: 'pointer'
                              }}
                            >
                              {c.is_active ? 'Disable' : 'Enable'}
                            </button>
                            <button
                              onClick={() => handleDeleteCoupon(c.id, c.code)}
                              style={{ color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer' }}
                              title="Delete"
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 9: Customer Reviews Moderation */}
        {activeTab === 'reviews' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h2 style={{ fontSize: '1.3rem', color: '#0f172a', margin: '0 0 4px' }}>Customer Reviews Moderation</h2>
                <p style={{ fontSize: '0.85rem', color: '#64748b', margin: 0 }}>
                  Manage ratings, hide inappropriate feedback, or generate custom promotional / verified reviews.
                </p>
              </div>

              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  onClick={handleOpenAddReviewModal}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    borderRadius: '8px',
                    background: '#10b981',
                    color: 'white',
                    border: 'none',
                    fontWeight: '700',
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    boxShadow: '0 1px 2px rgba(16, 185, 129, 0.2)'
                  }}
                >
                  <Plus size={16} /> Add Custom / Verified Review
                </button>

                {['all', 'approved', 'hidden', 'pending', 'rejected'].map((f) => (
                  <button
                    key={f}
                    onClick={() => setReviewFilter(f)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                      fontWeight: '700',
                      border: '1.5px solid #e2e8f0',
                      background: reviewFilter === f ? '#047857' : '#ffffff',
                      color: reviewFilter === f ? '#ffffff' : '#64748b',
                      textTransform: 'capitalize',
                      cursor: 'pointer'
                    }}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontWeight: '700' }}>
                      <th style={{ padding: '12px 16px' }}>Toy</th>
                      <th style={{ padding: '12px 16px' }}>Customer</th>
                      <th style={{ padding: '12px 16px' }}>Rating</th>
                      <th style={{ padding: '12px 16px' }}>Feedback</th>
                      <th style={{ padding: '12px 16px' }}>Date</th>
                      <th style={{ padding: '12px 16px' }}>Status</th>
                      <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reviews.filter(r => reviewFilter === 'all' || r.status === reviewFilter).length === 0 ? (
                      <tr>
                        <td colSpan="7" style={{ padding: '28px', textAlign: 'center', color: '#94a3b8' }}>
                          No customer reviews matching current filter.
                        </td>
                      </tr>
                    ) : (
                      reviews
                        .filter(r => reviewFilter === 'all' || r.status === reviewFilter)
                        .map((rev) => (
                          <tr key={rev.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '12px 16px' }}>
                              <strong style={{ color: '#0f172a', display: 'block', fontSize: '0.85rem' }}>
                                {rev.toy_name || `Toy #${rev.toy_id}`}
                              </strong>
                            </td>
                            <td style={{ padding: '12px 16px' }}>
                              <div style={{ fontWeight: '600', color: '#0f172a' }}>{rev.user_name}</div>
                              <span style={{ fontSize: '0.75rem', color: '#64748b' }}>{rev.user_email}</span>
                            </td>
                            <td style={{ padding: '12px 16px' }}>
                              <div style={{ display: 'flex', gap: '2px' }}>
                                {[1, 2, 3, 4, 5].map((s) => (
                                  <Star
                                    key={s}
                                    size={14}
                                    color={rev.rating >= s ? '#f59e0b' : '#cbd5e1'}
                                    fill={rev.rating >= s ? '#f59e0b' : 'none'}
                                  />
                                ))}
                              </div>
                            </td>
                            <td style={{ padding: '12px 16px', maxWidth: '240px', color: '#475569', fontSize: '0.85rem' }}>
                              {rev.comment || '—'}
                            </td>
                            <td style={{ padding: '12px 16px', fontSize: '0.8rem', color: '#64748b' }}>
                              {new Date(rev.created_at).toLocaleDateString()}
                            </td>
                            <td style={{ padding: '12px 16px' }}>
                              <span
                                style={{
                                  background: rev.status === 'approved' ? '#ecfdf5' : rev.status === 'hidden' ? '#f1f5f9' : rev.status === 'rejected' ? '#fee2e2' : '#fef3c7',
                                  color: rev.status === 'approved' ? '#047857' : rev.status === 'hidden' ? '#475569' : rev.status === 'rejected' ? '#991b1b' : '#b45309',
                                  padding: '3px 10px',
                                  borderRadius: '9999px',
                                  fontSize: '0.75rem',
                                  fontWeight: '700'
                                }}
                              >
                                {rev.status}
                              </span>
                            </td>
                            <td style={{ padding: '12px 16px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                              {rev.status !== 'approved' && (
                                <button
                                  onClick={() => handleModerateReview(rev.id, 'approved')}
                                  style={{ background: 'none', border: 'none', color: '#047857', fontWeight: '700', fontSize: '0.75rem', marginRight: '8px', cursor: 'pointer' }}
                                  title="Approve to make public in catalog"
                                >
                                  Approve
                                </button>
                              )}
                              {rev.status === 'hidden' ? (
                                <button
                                  onClick={() => handleModerateReview(rev.id, 'approved')}
                                  style={{ background: 'none', border: 'none', color: '#0284c7', fontWeight: '700', fontSize: '0.75rem', marginRight: '8px', cursor: 'pointer' }}
                                  title="Unhide from storefront"
                                >
                                  Unhide
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleModerateReview(rev.id, 'hidden')}
                                  style={{ background: 'none', border: 'none', color: '#64748b', fontWeight: '700', fontSize: '0.75rem', marginRight: '8px', cursor: 'pointer' }}
                                  title="Hide from public storefront catalog"
                                >
                                  Hide
                                </button>
                              )}
                              {rev.status !== 'rejected' && (
                                <button
                                  onClick={() => handleModerateReview(rev.id, 'rejected')}
                                  style={{ background: 'none', border: 'none', color: '#b45309', fontWeight: '700', fontSize: '0.75rem', marginRight: '8px', cursor: 'pointer' }}
                                  title="Reject review"
                                >
                                  Reject
                                </button>
                              )}
                              <button
                                onClick={() => handleDeleteReview(rev.id)}
                                style={{ color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', verticalAlign: 'middle' }}
                                title="Permanently delete review"
                              >
                                <Trash2 size={15} />
                              </button>
                            </td>
                          </tr>
                        ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 8: Panda Club, Games & Truth or Dare CMS (Items 5 & 16) */}
        {activeTab === 'truth-dare' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Games & Activities Switchboard (Item 16 Requirement) */}
            <div style={{ background: 'white', borderRadius: '16px', padding: '24px', border: '1px solid #e2e8f0' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#0f172a', margin: '0 0 4px' }}>
                Games &amp; Activities Manager 🎮
              </h3>
              <p style={{ color: '#64748b', fontSize: '0.85rem', margin: '0 0 16px' }}>
                Enable or disable games and creative activities in Panda Club.
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '12px' }}>
                {[
                  { key: 'balloon', label: '🎈 Balloon Popper' },
                  { key: 'bamboo', label: '🎍 Bamboo Catcher' },
                  { key: 'spin', label: '🎡 Lucky Spin Wheel' },
                  { key: 'memory', label: '🃏 Memory Card Match' },
                  { key: 'trivia', label: '🧠 Panda Trivia' },
                  { key: 'truthDare', label: '🎯 Truth or Dare' },
                  { key: 'drawing', label: '🎨 Drawing Studio' }
                ].map((g) => (
                  <label
                    key={g.key}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 14px',
                      borderRadius: '12px',
                      border: enabledGames[g.key] ? '1.5px solid #10b981' : '1.5px solid #e2e8f0',
                      background: enabledGames[g.key] ? '#ecfdf5' : '#f8fafc',
                      cursor: 'pointer'
                    }}
                  >
                    <span style={{ fontWeight: '700', fontSize: '0.88rem', color: '#0f172a' }}>{g.label}</span>
                    <input
                      type="checkbox"
                      checked={!!enabledGames[g.key]}
                      onChange={() => toggleGameEnabled(g.key)}
                      style={{ width: '18px', height: '18px', accentColor: '#10b981' }}
                    />
                  </label>
                ))}
              </div>
            </div>

            {/* Digital Books & Activity Catalog Manager (Table with Add/Edit/Delete + Multi-Image) */}
            <div style={{ background: 'white', borderRadius: '16px', padding: '24px', border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h3 style={{ fontSize: '1.3rem', fontWeight: '900', color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>📚 Digital Products & Activity Books Catalog</span>
                    <span style={{ fontSize: '0.8rem', background: '#ecfdf5', color: '#059669', padding: '3px 10px', borderRadius: '12px', fontWeight: 800 }}>
                      {Object.keys(gameBooks).length} Books Live
                    </span>
                  </h3>
                  <p style={{ color: '#64748b', fontSize: '0.85rem', margin: '4px 0 0' }}>
                    Manage downloadable PDF activity books, quizzes, and game cards. Customers can view Front, Back, TOC & Sample pages before buying!
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  {gameBookMsg && (
                    <span style={{ fontSize: '0.82rem', fontWeight: '800', color: '#059669', background: '#ecfdf5', padding: '6px 14px', borderRadius: '12px', border: '1px solid #a7f3d0' }}>
                      {gameBookMsg}
                    </span>
                  )}
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => handleOpenBookModal()}
                    style={{ background: '#10b981', borderColor: '#10b981', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  >
                    <Plus size={16} />
                    <span>+ Add New Digital Book</span>
                  </button>
                </div>
              </div>

              {/* Books Table */}
              <div style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden', marginTop: '16px' }}>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontWeight: '700' }}>
                        <th style={{ padding: '12px 16px' }}>Book Cover & Pages</th>
                        <th style={{ padding: '12px 16px' }}>Title & Description</th>
                        <th style={{ padding: '12px 16px' }}>Category</th>
                        <th style={{ padding: '12px 16px' }}>Age Group</th>
                        <th style={{ padding: '12px 16px' }}>Price</th>
                        <th style={{ padding: '12px 16px' }}>Secure PDF</th>
                        <th style={{ padding: '12px 16px' }}>Status</th>
                        <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.keys(gameBooks).length === 0 ? (
                        <tr>
                          <td colSpan={8} style={{ textAlign: 'center', padding: '36px', color: '#94a3b8' }}>
                            No digital products found. Click "+ Add New Digital Book" to create one!
                          </td>
                        </tr>
                      ) : (
                        Object.entries(gameBooks).map(([key, book]) => {
                          let imagesList = [];
                          if (book.images) {
                            try { imagesList = Array.isArray(book.images) ? book.images : JSON.parse(book.images); } catch {}
                          }
                          if (imagesList.length === 0 && book.image_url) {
                            imagesList = [book.image_url];
                          }

                          return (
                            <tr key={key} style={{ borderBottom: '1px solid #f1f5f9' }}>
                              <td style={{ padding: '12px 16px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <img
                                    src={book.image_url || '/drawing-book/page-001.jpg'}
                                    alt={book.title}
                                    style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#f8fafc' }}
                                    onError={(e) => { e.currentTarget.src = '/drawing-book/page-001.jpg'; }}
                                  />
                                  {imagesList.length > 1 && (
                                    <span style={{ fontSize: '0.72rem', background: '#e0f2fe', color: '#0369a1', fontWeight: 800, padding: '2px 6px', borderRadius: '6px' }}>
                                      +{imagesList.length - 1} photos
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td style={{ padding: '12px 16px', maxWidth: '280px' }}>
                                <div style={{ fontWeight: '800', color: '#0f172a', lineHeight: 1.3 }}>{book.title || 'Untitled Book'}</div>
                                <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '3px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {book.description || 'No description provided'}
                                </div>
                                <div style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 700, marginTop: '2px' }}>
                                  Key: {book.game_key || key} &bull; {book.pages_count || '100+ Pages'}
                                </div>
                              </td>
                              <td style={{ padding: '12px 16px' }}>
                                <span style={{ background: '#f1f5f9', color: '#334155', padding: '3px 8px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700 }}>
                                  {book.category || 'Activity & Coloring'}
                                </span>
                              </td>
                              <td style={{ padding: '12px 16px', fontSize: '0.8rem', color: '#475569', fontWeight: 600 }}>
                                {book.age_group || '3-8 yrs'}
                              </td>
                              <td style={{ padding: '12px 16px' }}>
                                <div style={{ fontWeight: '900', color: '#059669', fontSize: '0.95rem' }}>
                                  ₹{book.price !== undefined ? book.price : 9}
                                </div>
                                {book.original_price && (
                                  <div style={{ fontSize: '0.75rem', color: '#94a3b8', textDecoration: 'line-through' }}>
                                    ₹{book.original_price}
                                  </div>
                                )}
                              </td>
                              <td style={{ padding: '12px 16px' }}>
                                {book.pdf_url ? (
                                  <a
                                    href={book.pdf_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#0284c7', fontSize: '0.78rem', fontWeight: 700, textDecoration: 'none' }}
                                  >
                                    <FileText size={13} />
                                    <span>PDF Ready</span>
                                  </a>
                                ) : (
                                  <span style={{ color: '#ef4444', fontSize: '0.75rem', fontWeight: 700 }}>No PDF</span>
                                )}
                              </td>
                              <td style={{ padding: '12px 16px' }}>
                                <span
                                  style={{
                                    display: 'inline-block',
                                    padding: '2px 8px',
                                    borderRadius: '12px',
                                    fontSize: '0.72rem',
                                    fontWeight: 800,
                                    background: book.enabled !== false ? '#ecfdf5' : '#fef2f2',
                                    color: book.enabled !== false ? '#065f46' : '#991b1b'
                                  }}
                                >
                                  {book.enabled !== false ? 'Live In Store' : 'Disabled'}
                                </span>
                              </td>
                              <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                                <div style={{ display: 'inline-flex', gap: '6px' }}>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenBookModal({ ...book, game_key: book.game_key || key })}
                                    style={{ color: '#0284c7', background: 'transparent', border: 'none', cursor: 'pointer', padding: '4px' }}
                                    title="Edit Book Details & Photos"
                                  >
                                    <Edit size={16} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteDigitalBook(book.game_key || key, book.title)}
                                    style={{ color: '#ef4444', background: 'transparent', border: 'none', cursor: 'pointer', padding: '4px' }}
                                    title="Delete Digital Book"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Study Books & Class Categories Manager */}
            <StudyBooksAdminSection />

            {/* Drawing Studio Books & Categories Manager */}
            <DrawingBooksAdminSection />

            {/* Drawing Book Extra Pages Manager */}
            <div style={{ background: 'white', borderRadius: '16px', padding: '24px', border: '1px solid #e2e8f0' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#0f172a', margin: '0 0 4px' }}>
                Drawing Book Pages Manager 🎨📖
              </h3>
              <p style={{ color: '#64748b', fontSize: '0.85rem', margin: '0 0 16px' }}>
                118 built-in Drawing Book pages are already live. Upload extra coloring page images here to add them to Drawing Studio!
              </p>

              <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1.5px solid #e2e8f0', marginBottom: '18px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px', marginBottom: '10px' }}>
                  <input
                    type="text"
                    placeholder="Page Title (e.g. Cute Panda Coloring)"
                    value={newDrawingTitle}
                    onChange={(e) => setNewDrawingTitle(e.target.value)}
                    style={{ padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setNewDrawingFile(e.target.files?.[0] || null)}
                    style={{ padding: '6px 10px', borderRadius: '8px', border: '1.5px solid #cbd5e1', background: '#fff' }}
                  />
                  <input
                    type="text"
                    placeholder="Or paste Image URL (optional)"
                    value={newDrawingUrl}
                    onChange={(e) => setNewDrawingUrl(e.target.value)}
                    style={{ padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    disabled={drawingSaving}
                    className="btn btn-primary btn-sm"
                    style={{ fontWeight: '800' }}
                    onClick={async () => {
                      setDrawingSaving(true);
                      setDrawingMsg('');
                      try {
                        const fd = new FormData();
                        fd.append('title', newDrawingTitle || 'Custom Coloring Page');
                        if (newDrawingFile) fd.append('image', newDrawingFile);
                        else if (newDrawingUrl) fd.append('image_url', newDrawingUrl);
                        const res = await fetch('/api/videos/drawing-pages', {
                          method: 'POST',
                          headers: { Authorization: `Bearer ${token}` },
                          body: fd
                        });
                        const created = await parseResponse(res, 'Failed to upload drawing page.');
                        setDrawingPages(prev => [created, ...prev]);
                        setNewDrawingTitle('');
                        setNewDrawingFile(null);
                        setNewDrawingUrl('');
                        setDrawingMsg('✅ Drawing page added!');
                      } catch (err) {
                        setDrawingMsg('❌ ' + err.message);
                      } finally {
                        setDrawingSaving(false);
                      }
                    }}
                  >
                    {drawingSaving ? 'Uploading...' : '+ Upload Coloring Page'}
                  </button>
                  {drawingMsg && (
                    <span style={{ fontSize: '0.84rem', fontWeight: '700', color: drawingMsg.startsWith('✅') ? '#047857' : '#dc2626' }}>
                      {drawingMsg}
                    </span>
                  )}
                </div>
              </div>

              {drawingPages.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: '12px' }}>
                  {drawingPages.map((dp) => (
                    <div key={dp.id} style={{ border: '1.5px solid #e2e8f0', borderRadius: '12px', padding: '8px', textAlign: 'center', background: '#fff' }}>
                      <img src={dp.image_url} alt={dp.title} style={{ width: '100%', height: '90px', objectFit: 'contain', borderRadius: '8px', background: '#f8fafc', marginBottom: '6px' }} />
                      <div style={{ fontSize: '0.78rem', fontWeight: '700', color: '#0f172a', marginBottom: '6px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {dp.title}
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/videos/drawing-pages/${dp.id}`, {
                            method: 'DELETE',
                            headers: { Authorization: `Bearer ${token}` }
                          });
                          setDrawingPages(prev => prev.filter(p => p.id !== dp.id));
                        }}
                        style={{ color: '#ef4444', border: 'none', background: 'none', cursor: 'pointer', fontSize: '0.75rem', fontWeight: '700' }}
                      >
                        <Trash2 size={14} style={{ verticalAlign: 'middle' }} /> Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

          <div style={{ background: 'white', borderRadius: '16px', padding: '24px', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                  Truth or Dare Question Manager 🎯
                </h3>
                <p style={{ color: '#64748b', fontSize: '0.85rem', margin: '4px 0 0' }}>
                  Manage the questions and fun challenges played by children in the Panda Club.
                </p>
              </div>
            </div>

            {/* Add prompt form */}
            <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1.5px solid #e2e8f0', marginBottom: '24px' }}>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <select
                  value={newPromptType}
                  onChange={(e) => setNewPromptType(e.target.value)}
                  style={{ padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontWeight: '700' }}
                >
                  <option value="truth">Truth Question</option>
                  <option value="dare">Dare Challenge</option>
                </select>
                <input
                  type="text"
                  placeholder="Enter fun prompt / challenge for kids..."
                  value={newPromptText}
                  onChange={(e) => setNewPromptText(e.target.value)}
                  style={{ flex: 1, minWidth: '240px', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newPromptText.trim()) return;
                    if (newPromptType === 'truth') {
                      const updated = [...truthList, newPromptText.trim()];
                      setTruthList(updated);
                      localStorage.setItem('pandanest_custom_truths', JSON.stringify(updated));
                    } else {
                      const updated = [...dareList, newPromptText.trim()];
                      setDareList(updated);
                      localStorage.setItem('pandanest_custom_dares', JSON.stringify(updated));
                    }
                    setNewPromptText('');
                  }}
                  className="btn btn-primary btn-sm"
                  style={{ fontWeight: '800' }}
                >
                  + Add Challenge
                </button>
              </div>
            </div>

            {/* Two lists side by side */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
              <div>
                <h4 style={{ fontSize: '1rem', fontWeight: '800', color: '#0369a1', marginBottom: '12px' }}>
                  💡 Truth Questions ({truthList.length})
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {truthList.map((item, idx) => (
                    <div key={idx} style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: '10px', padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.85rem', color: '#0c4a6e', fontWeight: '600' }}>{item}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = truthList.filter((_, i) => i !== idx);
                          setTruthList(updated);
                          localStorage.setItem('pandanest_custom_truths', JSON.stringify(updated));
                        }}
                        style={{ color: '#ef4444', border: 'none', background: 'none', cursor: 'pointer' }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 style={{ fontSize: '1rem', fontWeight: '800', color: '#b45309', marginBottom: '12px' }}>
                  🔥 Dare Challenges ({dareList.length})
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {dareList.map((item, idx) => (
                    <div key={idx} style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '10px', padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.85rem', color: '#78350f', fontWeight: '600' }}>{item}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = dareList.filter((_, i) => i !== idx);
                          setDareList(updated);
                          localStorage.setItem('pandanest_custom_dares', JSON.stringify(updated));
                        }}
                        style={{ color: '#ef4444', border: 'none', background: 'none', cursor: 'pointer' }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
          </div>
        )}

        {/* Tab: Company Safety & Quality Certificates (Term & Policy Page) */}
        {activeTab === 'certificates' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ background: 'white', borderRadius: '16px', padding: '24px', border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                  Safety &amp; Compliance Certificates Manager 🛡️🏛️
                </h3>
                {certMsg && (
                  <span style={{ fontSize: '0.82rem', fontWeight: '800', color: '#059669', background: '#ecfdf5', padding: '4px 12px', borderRadius: '12px' }}>
                    {certMsg}
                  </span>
                )}
              </div>
              <p style={{ color: '#64748b', fontSize: '0.85rem', margin: '0 0 20px' }}>
                Manage trust badges and official certifications displayed on the storefront Terms &amp; Policies page (BIS Standard IS 9873, Child-Safe Non-Toxic SGS, ISO 9001, MSME / Startup India, CE Mark).
              </p>

              {/* Add / Edit Form */}
              <form onSubmit={handleSaveCert} style={{ background: '#f8fafc', padding: '20px', borderRadius: '14px', border: '1.5px solid #e2e8f0', marginBottom: '24px' }}>
                <h4 style={{ fontSize: '1rem', fontWeight: '800', color: '#0f172a', margin: '0 0 14px' }}>
                  {editingCertId ? '✏️ Edit Certificate' : '➕ Add Official Certificate'}
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', marginBottom: '12px' }}>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>
                      Certificate Title *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. BIS Standard IS 9873 Safety of Toys"
                      value={certForm.title}
                      onChange={(e) => setCertForm({ ...certForm, title: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>
                      Issuing Authority / Agency *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Bureau of Indian Standards (Govt. of India)"
                      value={certForm.issuer}
                      onChange={(e) => setCertForm({ ...certForm, issuer: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>
                      Certificate Number
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. BIS-IS9873-IN-2026-8841"
                      value={certForm.cert_number}
                      onChange={(e) => setCertForm({ ...certForm, cert_number: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>
                      Category / Tag
                    </label>
                    <select
                      value={certForm.category}
                      onChange={(e) => setCertForm({ ...certForm, category: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1', background: '#fff' }}
                    >
                      <option value="Safety & Compliance">Safety & Compliance</option>
                      <option value="Child Health & Safety">Child Health & Safety</option>
                      <option value="Quality Assurance">Quality Assurance</option>
                      <option value="Government Recognition">Government Recognition</option>
                      <option value="Global Standards">Global Standards</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>
                      Validity Date
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 2028-12-31 or Permanent"
                      value={certForm.valid_till}
                      onChange={(e) => setCertForm({ ...certForm, valid_till: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>
                      Image / Seal URL
                    </label>
                    <input
                      type="text"
                      placeholder="https://... or certificate image path"
                      value={certForm.image_url}
                      onChange={(e) => setCertForm({ ...certForm, image_url: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                    />
                  </div>
                </div>

                <div style={{ marginBottom: '14px' }}>
                  <label style={{ fontSize: '0.78rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>
                    Standard Description &amp; Testing Protocol
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Details about lab tests, EN 71 compliance, heavy element limits, etc."
                    value={certForm.description}
                    onChange={(e) => setCertForm({ ...certForm, description: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    type="submit"
                    disabled={certLoading}
                    className="btn btn-primary btn-sm"
                    style={{ fontWeight: '800' }}
                  >
                    {certLoading ? 'Saving...' : editingCertId ? 'Update Certificate' : '+ Save Certificate'}
                  </button>
                  {editingCertId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCertId(null);
                        setCertForm({ title: '', issuer: '', cert_number: '', category: 'Safety & Compliance', valid_till: '2028-12-31', image_url: '', description: '', display_order: 1 });
                      }}
                      className="btn btn-secondary btn-sm"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
              </form>

              {/* Table of Existing Certificates */}
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontWeight: '700' }}>
                      <th style={{ padding: '12px 14px' }}>Preview</th>
                      <th style={{ padding: '12px 14px' }}>Certificate &amp; Category</th>
                      <th style={{ padding: '12px 14px' }}>Issuer</th>
                      <th style={{ padding: '12px 14px' }}>Cert Number</th>
                      <th style={{ padding: '12px 14px' }}>Validity</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {certificates.map((c) => (
                      <tr key={c.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '12px 14px' }}>
                          <img
                            src={c.image_url || '/placeholder.jpg'}
                            alt={c.title}
                            style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                          />
                        </td>
                        <td style={{ padding: '12px 14px' }}>
                          <div style={{ fontWeight: '800', color: '#0f172a' }}>{c.title}</div>
                          <span style={{ fontSize: '0.72rem', background: '#ecfdf5', color: '#065f46', padding: '2px 8px', borderRadius: '10px', fontWeight: '700' }}>
                            {c.category}
                          </span>
                        </td>
                        <td style={{ padding: '12px 14px', fontWeight: '600', color: '#334155' }}>
                          {c.issuer}
                        </td>
                        <td style={{ padding: '12px 14px', fontFamily: 'monospace', fontSize: '0.8rem', color: '#64748b' }}>
                          {c.cert_number || '—'}
                        </td>
                        <td style={{ padding: '12px 14px', fontSize: '0.82rem', color: '#059669', fontWeight: '700' }}>
                          {c.valid_till || 'Active'}
                        </td>
                        <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCertId(c.id);
                              setCertForm({
                                title: c.title,
                                issuer: c.issuer,
                                cert_number: c.cert_number || '',
                                category: c.category || 'Safety & Compliance',
                                valid_till: c.valid_till || '',
                                image_url: c.image_url || '',
                                description: c.description || '',
                                display_order: c.display_order || 1
                              });
                            }}
                            style={{ color: '#0284c7', marginRight: '10px', background: 'none', border: 'none', cursor: 'pointer' }}
                            title="Edit Certificate"
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCert(c.id)}
                            style={{ color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer' }}
                            title="Delete Certificate"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Toy Modal */}
      {isToyModalOpen && (
        <div className="modal-overlay" onClick={() => setIsToyModalOpen(false)}>
          <div
            className="modal-card"
            style={{ maxWidth: '640px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '1.4rem', color: '#0f172a' }}>
                {editingToy ? 'Edit Toy Details' : 'Add New Toy to Catalog'}
              </h2>
              <button className="modal-close" onClick={() => setIsToyModalOpen(false)} style={{ position: 'static' }}>
                ✕
              </button>
            </div>

            {formError && (
              <div style={{ background: '#fee2e2', color: '#991b1b', padding: '10px 14px', borderRadius: '10px', fontSize: '0.85rem', marginBottom: '16px' }}>
                {formError}
              </div>
            )}

            <form onSubmit={handleToySubmit}>
              <div className="form-group">
                <label className="form-label">Toy Title *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  placeholder="e.g. Nitro Monster Drift Truck 4WD"
                  value={toyForm.name}
                  onChange={(e) => setToyForm({ ...toyForm, name: e.target.value })}
                />
              </div>

              <div className="admin-form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select
                    className="form-input"
                    value={toyForm.category}
                    onChange={(e) => setToyForm({ ...toyForm, category: e.target.value })}
                  >
                    {categories.length > 0 ? (
                      categories.map((c) => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))
                    ) : (
                      <>
                        <option value="RC & Vehicles">RC & Vehicles</option>
                        <option value="Plush & Soft Toys">Plush & Soft Toys</option>
                        <option value="Dolls & Playsets">Dolls & Playsets</option>
                        <option value="Building Blocks & Sets">Building Blocks & Sets</option>
                        <option value="Outdoor & Action">Outdoor & Action</option>
                        <option value="Board Games & Fun">Board Games & Fun</option>
                        <option value="Musical & Sensory Toys">Musical & Sensory Toys</option>
                      </>
                    )}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Age Group *</label>
                  <select
                    className="form-input"
                    value={toyForm.age_group}
                    onChange={(e) => setToyForm({ ...toyForm, age_group: e.target.value })}
                  >
                    <option value="0-3 yrs">0-3 yrs</option>
                    <option value="3-5 yrs">3-5 yrs</option>
                    <option value="5-8 yrs">5-8 yrs</option>
                    <option value="8-12 yrs">8-12 yrs</option>
                    <option value="12+ yrs">12+ yrs</option>
                  </select>
                </div>
              </div>

              <div className="admin-form-grid-3" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Price (₹) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    className="form-input"
                    placeholder="999"
                    value={toyForm.price}
                    onChange={(e) => setToyForm({ ...toyForm, price: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Original Price (₹)</label>
                  <input
                    type="number"
                    min="1"
                    className="form-input"
                    placeholder="1499"
                    value={toyForm.original_price}
                    onChange={(e) => setToyForm({ ...toyForm, original_price: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Stock Quantity</label>
                  <input
                    type="number"
                    min="0"
                    className="form-input"
                    value={toyForm.stock}
                    onChange={(e) => setToyForm({ ...toyForm, stock: e.target.value })}
                  />
                </div>
              </div>

              {/* Multiple Image Upload with Cloudinary & Live Previews */}
              <div className="form-group">
                <label className="form-label">
                  Toy Photos ({imagePreviews.length} selected - First photo is primary)
                </label>
                <div
                  style={{
                    border: '2px dashed #cbd5e1',
                    borderRadius: '14px',
                    padding: '16px',
                    textAlign: 'center',
                    background: '#f8fafc',
                    cursor: 'pointer'
                  }}
                  onClick={() => document.getElementById('toyFileInput').click()}
                >
                  <input
                    id="toyFileInput"
                    type="file"
                    accept="image/*"
                    multiple
                    style={{ display: 'none' }}
                    onChange={handleFileChange}
                  />
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                    <Upload size={26} color="#047857" />
                    <span style={{ fontSize: '0.9rem', fontWeight: '700', color: '#0f172a' }}>
                      Click to choose toy photos (Select multiple)
                    </span>
                    <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                      Auto-optimized and uploaded to Cloudinary CDN
                    </span>
                  </div>
                </div>

                {imagePreviews.length > 0 && (
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '12px' }}>
                    {imagePreviews.map((url, idx) => (
                      <div
                        key={idx}
                        style={{
                          position: 'relative',
                          width: '84px',
                          height: '84px',
                          borderRadius: '10px',
                          overflow: 'hidden',
                          border: idx === 0 ? '2px solid #10b981' : '1px solid #e2e8f0',
                          background: '#fff'
                        }}
                      >
                        <img
                          src={url}
                          alt={`Preview ${idx + 1}`}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        {idx === 0 && (
                          <span
                            style={{
                              position: 'absolute',
                              bottom: 0,
                              left: 0,
                              right: 0,
                              background: '#10b981',
                              color: '#fff',
                              fontSize: '0.65rem',
                              fontWeight: '700',
                              textAlign: 'center',
                              padding: '1px 0'
                            }}
                          >
                            Main
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemovePreview(idx);
                          }}
                          style={{
                            position: 'absolute',
                            top: '3px',
                            right: '3px',
                            background: 'rgba(239, 68, 68, 0.9)',
                            color: 'white',
                            border: 'none',
                            borderRadius: '50%',
                            width: '18px',
                            height: '18px',
                            fontSize: '11px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            lineHeight: 1
                          }}
                          title="Remove image"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div style={{ marginTop: '10px' }}>
                  <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Or paste image URLs (comma-separated):</span>
                  <input
                    type="text"
                    className="form-input"
                    style={{ marginTop: '4px', fontSize: '0.85rem' }}
                    placeholder="https://images.unsplash.com/..., https://..."
                    value={toyForm.image_url_manual}
                    onChange={(e) => {
                      setToyForm({ ...toyForm, image_url_manual: e.target.value });
                      const urls = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
                      if (urls.length > 0 && selectedFiles.length === 0) {
                        setImagePreviews(urls);
                      }
                    }}
                  />
                </div>
              </div>

              {/* YouTube Video URL Field */}
              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>YouTube Video Link (Demo / Unboxing / How-To-Play)</span>
                  <span style={{ fontSize: '0.75rem', color: '#ef4444', fontWeight: '600' }}>Optional</span>
                </label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. https://www.youtube.com/watch?v=dQw4w9WgXcQ or youtu.be/..."
                  value={toyForm.video_url}
                  onChange={(e) => setToyForm({ ...toyForm, video_url: e.target.value })}
                />
                <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', marginTop: '4px' }}>
                  Will show an interactive YouTube video player directly inside the catalog toy details view!
                </span>
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  rows={3}
                  className="form-input"
                  placeholder="Tell parents what makes this toy so much fun..."
                  value={toyForm.description}
                  onChange={(e) => setToyForm({ ...toyForm, description: e.target.value })}
                />
              </div>

              <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input
                  type="checkbox"
                  id="featuredCheck"
                  checked={toyForm.featured}
                  onChange={(e) => setToyForm({ ...toyForm, featured: e.target.checked })}
                />
                <label htmlFor="featuredCheck" style={{ fontSize: '0.9rem', fontWeight: '600', color: '#0f172a', cursor: 'pointer' }}>
                  Feature this toy on storefront highlights ⭐
                </label>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setIsToyModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="btn btn-primary"
                  style={{ flex: 2 }}
                >
                  {formLoading ? 'Saving Toy...' : editingToy ? 'Update Toy' : 'Add to Catalog'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Super Admin Promotion Modal (Promote User to Admin/Super Admin) */}
      {isPromoteModalOpen && (
        <div className="modal-overlay" onClick={() => setIsPromoteModalOpen(false)}>
          <div
            className="modal-card"
            style={{ maxWidth: '520px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{ background: '#fef3c7', color: '#b45309', padding: '6px', borderRadius: '10px' }}>
                  <Crown size={20} />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.35rem', color: '#0f172a' }}>
                    Promote User via Super Admin
                  </h2>
                  <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Grant Administrator or Super Admin privileges</span>
                </div>
              </div>
              <button className="modal-close" onClick={() => setIsPromoteModalOpen(false)} style={{ position: 'static' }}>
                ✕
              </button>
            </div>

            {promoteError && (
              <div style={{ background: '#fee2e2', color: '#991b1b', padding: '10px 14px', borderRadius: '10px', fontSize: '0.85rem', marginBottom: '16px' }}>
                {promoteError}
              </div>
            )}

            {promoteSuccess && (
              <div style={{ background: '#ecfdf5', color: '#047857', padding: '10px 14px', borderRadius: '10px', fontSize: '0.85rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <CheckCircle size={16} />
                <span>{promoteSuccess}</span>
              </div>
            )}

            <form onSubmit={handlePromoteSubmit}>
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  placeholder="e.g. Pooja Sharma / Rahul"
                  value={promoteForm.name}
                  onChange={(e) => setPromoteForm({ ...promoteForm, name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Login Email Address *</label>
                <input
                  type="email"
                  required
                  className="form-input"
                  placeholder="e.g. pooja@pandanest.in"
                  value={promoteForm.email}
                  onChange={(e) => setPromoteForm({ ...promoteForm, email: e.target.value })}
                />
                <span style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px', display: 'block' }}>
                  This Gmail will be used by the user to log in via Google or Gmail OTP.
                </span>
              </div>

              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '12px', padding: '12px 14px', marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#166534', fontWeight: '700', fontSize: '0.85rem', marginBottom: '4px' }}>
                  <ShieldCheck size={16} />
                  <span>Passwordless Access (Google &amp; Gmail OTP)</span>
                </div>
                <p style={{ margin: 0, fontSize: '0.78rem', color: '#15803d', lineHeight: '1.4' }}>
                  No password needed! The promoted user simply signs in using <strong>Continue with Google</strong> or <strong>Gmail OTP</strong> with this email.
                </p>
              </div>

              <div className="form-group">
                <label className="form-label">Mobile / WhatsApp Number</label>
                <input
                  type="tel"
                  className="form-input"
                  placeholder="e.g. 7380405227"
                  value={promoteForm.phone}
                  onChange={(e) => setPromoteForm({ ...promoteForm, phone: e.target.value })}
                />
              </div>

              {/* Target Role Hierarchy Selection */}
              <div className="form-group">
                <label className="form-label">Select Role Hierarchy</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <label
                    style={{
                      border: promoteForm.role === 'admin' ? '2px solid #0284c7' : '1.5px solid #e2e8f0',
                      background: promoteForm.role === 'admin' ? '#f0f9ff' : '#ffffff',
                      borderRadius: '12px',
                      padding: '12px',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <input
                        type="radio"
                        name="promote_role"
                        value="admin"
                        checked={promoteForm.role === 'admin'}
                        onChange={() => setPromoteForm({ ...promoteForm, role: 'admin' })}
                      />
                      <ShieldCheck size={16} color="#0284c7" />
                      <strong style={{ fontSize: '0.9rem', color: '#0f172a' }}>Admin</strong>
                    </div>
                    <span style={{ fontSize: '0.75rem', color: '#64748b', paddingLeft: '20px' }}>
                      Can manage toys, leads & orders
                    </span>
                  </label>

                  <label
                    style={{
                      border: promoteForm.role === 'super_admin' ? '2px solid #f59e0b' : '1.5px solid #e2e8f0',
                      background: promoteForm.role === 'super_admin' ? '#fefce8' : '#ffffff',
                      borderRadius: '12px',
                      padding: '12px',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <input
                        type="radio"
                        name="promote_role"
                        value="super_admin"
                        checked={promoteForm.role === 'super_admin'}
                        onChange={() => setPromoteForm({ ...promoteForm, role: 'super_admin' })}
                      />
                      <Crown size={16} color="#d97706" />
                      <strong style={{ fontSize: '0.9rem', color: '#0f172a' }}>Super Admin</strong>
                    </div>
                    <span style={{ fontSize: '0.75rem', color: '#64748b', paddingLeft: '20px' }}>
                      Full control + user handling
                    </span>
                  </label>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '22px' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setIsPromoteModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={promoteLoading}
                  className="btn btn-primary"
                  style={{ flex: 2 }}
                >
                  {promoteLoading ? 'Promoting...' : `Promote to ${promoteForm.role === 'super_admin' ? 'Super Admin 👑' : 'Admin 🛡️'}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Add / Edit Category Modal */}
      {isCategoryModalOpen && (
        <div className="modal-overlay" onClick={() => setIsCategoryModalOpen(false)}>
          <div className="modal-card" style={{ maxWidth: '500px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '1.3rem', color: '#0f172a' }}>
                {editingCategory ? 'Edit Category' : 'Add New Category'}
              </h2>
              <button className="modal-close" onClick={() => setIsCategoryModalOpen(false)} style={{ position: 'static' }}>
                ✕
              </button>
            </div>

            {categoryError && (
              <div style={{ background: '#fee2e2', color: '#991b1b', padding: '10px 14px', borderRadius: '10px', fontSize: '0.85rem', marginBottom: '16px' }}>
                {categoryError}
              </div>
            )}

            <form onSubmit={handleCategorySubmit}>
              <div className="form-group">
                <label className="form-label">Category Name *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  placeholder="e.g. Science & STEM Kits"
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description (Optional)</label>
                <textarea
                  rows={3}
                  className="form-input"
                  placeholder="Short description of this toy collection..."
                  value={categoryForm.description}
                  onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setIsCategoryModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={categoryLoading}
                  className="btn btn-primary"
                  style={{ flex: 2 }}
                >
                  {categoryLoading ? 'Saving...' : editingCategory ? 'Update Category' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Video Modal */}
      {isVideoModalOpen && (
        <div className="modal-overlay" onClick={() => setIsVideoModalOpen(false)}>
          <div className="modal-card" style={{ maxWidth: '580px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '1.3rem', color: '#0f172a' }}>
                {editingVideo ? 'Edit Activity Video' : 'Add YouTube Video to Activities'}
              </h2>
              <button className="modal-close" onClick={() => setIsVideoModalOpen(false)} style={{ position: 'static' }}>
                ✕
              </button>
            </div>

            {videoError && (
              <div style={{ background: '#fee2e2', color: '#991b1b', padding: '10px 14px', borderRadius: '10px', fontSize: '0.85rem', marginBottom: '16px' }}>
                {videoError}
              </div>
            )}

            <form onSubmit={handleVideoSubmit}>
              <div className="form-group">
                <label className="form-label">YouTube Link or Video ID *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  placeholder="https://www.youtube.com/watch?v=... or youtu.be/... or 11-char ID"
                  value={videoForm.youtube_url}
                  onChange={(e) => setVideoForm({ ...videoForm, youtube_url: e.target.value })}
                />
                <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', marginTop: '4px' }}>
                  Supports standard YouTube links, Shorts, or clean 11-digit video IDs.
                </span>
              </div>

              <div className="form-group">
                <label className="form-label">Video Title *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  placeholder="e.g. Unboxing Giant Panda RC Stunt Car 🏎️"
                  value={videoForm.title}
                  onChange={(e) => setVideoForm({ ...videoForm, title: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Channel Name</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Panda Nest Kids Club"
                    value={videoForm.channel}
                    onChange={(e) => setVideoForm({ ...videoForm, channel: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Watch Time (s)</label>
                  <input
                    type="number"
                    min="10"
                    max="600"
                    className="form-input"
                    value={videoForm.duration_sec}
                    onChange={(e) => setVideoForm({ ...videoForm, duration_sec: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Points Reward</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    className="form-input"
                    value={videoForm.points_reward}
                    onChange={(e) => setVideoForm({ ...videoForm, points_reward: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  rows={2}
                  className="form-input"
                  placeholder="Short engaging description for kids..."
                  value={videoForm.description}
                  onChange={(e) => setVideoForm({ ...videoForm, description: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setIsVideoModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={videoLoading}
                  className="btn btn-primary"
                  style={{ flex: 2 }}
                >
                  {videoLoading ? 'Saving...' : editingVideo ? 'Update Video' : 'Add to Activities'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Coupon Modal */}
      {isCouponModalOpen && (
        <div className="modal-overlay" onClick={() => setIsCouponModalOpen(false)}>
          <div className="modal-card" style={{ maxWidth: '500px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '1.3rem', color: '#0f172a' }}>
                Create New Coupon
              </h2>
              <button className="modal-close" onClick={() => setIsCouponModalOpen(false)} style={{ position: 'static' }}>
                ✕
              </button>
            </div>

            {couponError && (
              <div style={{ background: '#fee2e2', color: '#991b1b', padding: '10px 14px', borderRadius: '10px', fontSize: '0.85rem', marginBottom: '16px' }}>
                {couponError}
              </div>
            )}

            <form onSubmit={handleCouponSubmit}>
              <div className="form-group">
                <label className="form-label">Coupon Code *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. DIWALI20, PANDASALE"
                  className="form-input"
                  style={{ textTransform: 'uppercase' }}
                  value={couponForm.code}
                  onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Discount Type</label>
                  <select
                    className="form-input"
                    value={couponForm.discount_type}
                    onChange={(e) => setCouponForm({ ...couponForm, discount_type: e.target.value })}
                  >
                    <option value="flat">Flat Discount (₹)</option>
                    <option value="percentage">Percentage (%)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    {couponForm.discount_type === 'percentage' ? 'Discount (%) *' : 'Discount (₹) *'}
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    className="form-input"
                    placeholder={couponForm.discount_type === 'percentage' ? '15' : '100'}
                    value={couponForm.discount_value}
                    onChange={(e) => setCouponForm({ ...couponForm, discount_value: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Min Order (₹)</label>
                  <input
                    type="number"
                    min="0"
                    className="form-input"
                    placeholder="499"
                    value={couponForm.min_order_amount}
                    onChange={(e) => setCouponForm({ ...couponForm, min_order_amount: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Max Cap (₹, for %)</label>
                  <input
                    type="number"
                    min="0"
                    className="form-input"
                    placeholder="200"
                    value={couponForm.max_discount}
                    onChange={(e) => setCouponForm({ ...couponForm, max_discount: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Usage Limit (Total Times)</label>
                <input
                  type="number"
                  min="1"
                  className="form-input"
                  value={couponForm.usage_limit}
                  onChange={(e) => setCouponForm({ ...couponForm, usage_limit: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setIsCouponModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={couponLoading}
                  className="btn btn-primary"
                  style={{ flex: 2 }}
                >
                  {couponLoading ? 'Creating...' : 'Create Coupon'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Custom / Promotional Review Modal */}
      {isAddReviewModalOpen && (
        <div className="modal-overlay" onClick={() => setIsAddReviewModalOpen(false)}>
          <div
            className="modal-card"
            style={{ maxWidth: '520px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h2 style={{ fontSize: '1.3rem', color: '#0f172a', margin: '0 0 4px' }}>
                  Generate Custom / Verified Review
                </h2>
                <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0 }}>
                  Inject high-converting verified ratings and feedback for any toy in your catalog.
                </p>
              </div>
              <button
                className="modal-close"
                onClick={() => setIsAddReviewModalOpen(false)}
                style={{ position: 'static' }}
              >
                ✕
              </button>
            </div>

            {newReviewError && (
              <div style={{ background: '#fee2e2', color: '#991b1b', padding: '10px 14px', borderRadius: '10px', fontSize: '0.85rem', marginBottom: '16px' }}>
                {newReviewError}
              </div>
            )}

            <form onSubmit={handleCreateCustomReview}>
              <div className="form-group">
                <label className="form-label">Target Toy *</label>
                <select
                  required
                  className="form-input"
                  value={newReviewForm.toy_id}
                  onChange={(e) => setNewReviewForm({ ...newReviewForm, toy_id: e.target.value })}
                >
                  <option value="">-- Choose a Toy --</option>
                  {toys.map((toy) => (
                    <option key={toy.id} value={toy.id}>
                      {toy.name} (₹{toy.price})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Customer Name *</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    placeholder="e.g. Priya Sharma (Verified Mom)"
                    value={newReviewForm.user_name}
                    onChange={(e) => setNewReviewForm({ ...newReviewForm, user_name: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Star Rating *</label>
                  <select
                    className="form-input"
                    value={newReviewForm.rating}
                    onChange={(e) => setNewReviewForm({ ...newReviewForm, rating: Number(e.target.value) })}
                  >
                    <option value={5}>⭐⭐⭐⭐⭐ (5 Stars)</option>
                    <option value={4}>⭐⭐⭐⭐ (4 Stars)</option>
                    <option value={3}>⭐⭐⭐ (3 Stars)</option>
                    <option value={2}>⭐⭐ (2 Stars)</option>
                    <option value={1}>⭐ (1 Star)</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Email (Optional)</label>
                <input
                  type="email"
                  className="form-input"
                  placeholder="Leave empty for auto-generated verified address"
                  value={newReviewForm.user_email}
                  onChange={(e) => setNewReviewForm({ ...newReviewForm, user_email: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Customer Review / Experience *</label>
                <textarea
                  required
                  rows={4}
                  className="form-input"
                  placeholder="Share realistic review feedback on quality, safety, delivery, and kids enjoyment..."
                  value={newReviewForm.comment}
                  onChange={(e) => setNewReviewForm({ ...newReviewForm, comment: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Initial Status</label>
                <select
                  className="form-input"
                  value={newReviewForm.status}
                  onChange={(e) => setNewReviewForm({ ...newReviewForm, status: e.target.value })}
                >
                  <option value="approved">Approved (Live immediately in store & catalog)</option>
                  <option value="hidden">Hidden (Kept in admin, hidden from storefront)</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setIsAddReviewModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={newReviewLoading}
                  className="btn btn-primary"
                  style={{ flex: 2, background: '#10b981', borderColor: '#10b981' }}
                >
                  {newReviewLoading ? 'Publishing...' : 'Publish Custom Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Digital Book Modal with Multi-Photo Upload (Front cover, Back cover, TOC, Sample pages) */}
      {isBookModalOpen && (
        <div className="modal-overlay" onClick={() => setIsBookModalOpen(false)}>
          <div
            className="modal-card"
            style={{ maxWidth: '680px', maxHeight: '90vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#059669', textTransform: 'uppercase' }}>
                  {editingBook ? '✏️ Edit Digital Product' : '➕ Add Digital Book to Catalog'}
                </span>
                <h2 style={{ fontSize: '1.4rem', color: '#0f172a', margin: '4px 0 0' }}>
                  {editingBook ? bookForm.title || 'Edit Book' : 'New Digital Product / PDF'}
                </h2>
              </div>
              <button className="modal-close" onClick={() => setIsBookModalOpen(false)} style={{ position: 'static' }}>
                ✕
              </button>
            </div>

            {bookFormError && (
              <div style={{ background: '#fee2e2', color: '#991b1b', padding: '10px 14px', borderRadius: '10px', fontSize: '0.85rem', marginBottom: '16px' }}>
                {bookFormError}
              </div>
            )}

            <form onSubmit={handleBookSubmit}>
              <div className="form-group">
                <label className="form-label">Book Title *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  placeholder="e.g. 500 Fun Panda Kids Trivia & Quiz Book"
                  value={bookForm.title}
                  onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })}
                />
              </div>

              <div className="admin-form-grid-3" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select
                    className="form-input"
                    value={bookForm.category}
                    onChange={(e) => setBookForm({ ...bookForm, category: e.target.value })}
                  >
                    <option value="Nursery / KG">Nursery / KG</option>
                    <option value="Class 1">Class 1</option>
                    <option value="Class 2">Class 2</option>
                    <option value="Class 3">Class 3</option>
                    <option value="Class 4">Class 4</option>
                    <option value="Class 5">Class 5</option>
                    <option value="Class 6+">Class 6+</option>
                    <option value="Activity & Coloring">Activity & Coloring (All Ages)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Age Group</label>
                  <select
                    className="form-input"
                    value={bookForm.age_group}
                    onChange={(e) => setBookForm({ ...bookForm, age_group: e.target.value })}
                  >
                    <option value="All Ages">All Ages</option>
                    <option value="2-4 yrs">2-4 yrs</option>
                    <option value="3-6 yrs">3-6 yrs</option>
                    <option value="5-8 yrs">5-8 yrs</option>
                    <option value="8-12 yrs">8-12 yrs</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Pages / Sheets Count</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. 118 Pages"
                    value={bookForm.pages_count}
                    onChange={(e) => setBookForm({ ...bookForm, pages_count: e.target.value })}
                  />
                </div>
              </div>

              <div className="admin-form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Sale Price (₹) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    className="form-input"
                    placeholder="9"
                    value={bookForm.price}
                    onChange={(e) => setBookForm({ ...bookForm, price: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">MRP Original Price (₹)</label>
                  <input
                    type="number"
                    min="1"
                    className="form-input"
                    placeholder="99"
                    value={bookForm.original_price}
                    onChange={(e) => setBookForm({ ...bookForm, original_price: e.target.value })}
                  />
                </div>
              </div>

              {/* Secure PDF Download URL & Direct PDF Upload */}
              <div className="form-group" style={{ background: '#f8fafc', padding: '14px', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px', flexWrap: 'wrap', gap: '8px' }}>
                  <label className="form-label" style={{ color: '#047857', display: 'flex', alignItems: 'center', gap: '6px', margin: 0 }}>
                    <ShieldCheck size={16} />
                    <span>Secure PDF Document (Unlocked only upon purchase) *</span>
                  </label>

                  {/* Direct PDF File Upload Button */}
                  <div>
                    <input
                      id="directPdfInput"
                      type="file"
                      accept=".pdf,application/pdf"
                      style={{ display: 'none' }}
                      onChange={handlePdfUpload}
                    />
                    <button
                      type="button"
                      disabled={isPdfUploading}
                      onClick={() => document.getElementById('directPdfInput').click()}
                      style={{
                        background: '#ecfdf5',
                        border: '1.5px solid #10b981',
                        color: '#047857',
                        padding: '5px 12px',
                        borderRadius: '8px',
                        fontWeight: 700,
                        fontSize: '0.78rem',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <Upload size={13} />
                      <span>{isPdfUploading ? 'Uploading PDF...' : 'Upload PDF from Computer'}</span>
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  required
                  className="form-input"
                  style={{ background: '#ffffff', borderColor: '#a7f3d0' }}
                  placeholder="Paste Google Drive link, Cloudinary URL, or use Upload button above"
                  value={bookForm.pdf_url}
                  onChange={(e) => setBookForm({ ...bookForm, pdf_url: e.target.value })}
                />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px', flexWrap: 'wrap', gap: '4px' }}>
                  <span style={{ fontSize: '0.73rem', color: '#64748b' }}>
                    🔒 Customers can only view or download this full PDF after successful payment.
                  </span>
                  {pdfUploadStatus && (
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#059669' }}>
                      {pdfUploadStatus}
                    </span>
                  )}
                </div>
              </div>

              {/* Multiple Book Photos Upload (Front cover, Back cover, TOC, Sample preview pages) */}
              <div className="form-group">
                <label className="form-label">
                  Book Preview Images ({bookImagePreviews.length} selected - First photo is Front Cover)
                </label>
                <div
                  style={{
                    border: '2px dashed #10b981',
                    borderRadius: '14px',
                    padding: '16px',
                    textAlign: 'center',
                    background: '#f0fdf4',
                    cursor: 'pointer'
                  }}
                  onClick={() => document.getElementById('bookFileInput').click()}
                >
                  <input
                    id="bookFileInput"
                    type="file"
                    accept="image/*"
                    multiple
                    style={{ display: 'none' }}
                    onChange={handleBookFileChange}
                  />
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                    <Upload size={24} color="#059669" />
                    <span style={{ fontSize: '0.9rem', fontWeight: '700', color: '#065f46' }}>
                      Click to choose Book Photos (Front cover, Back cover, Table of Contents, Sample pages)
                    </span>
                    <span style={{ fontSize: '0.74rem', color: '#64748b' }}>
                      Multi-select files to upload all preview pages to Cloudinary CDN
                    </span>
                  </div>
                </div>

                {bookImagePreviews.length > 0 && (
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '12px' }}>
                    {bookImagePreviews.map((url, idx) => {
                      let tagLabel = 'Sample';
                      if (idx === 0) tagLabel = 'Front Cover';
                      else if (idx === 1) tagLabel = 'Back / TOC';

                      return (
                        <div
                          key={idx}
                          style={{
                            position: 'relative',
                            width: '90px',
                            height: '90px',
                            borderRadius: '10px',
                            overflow: 'hidden',
                            border: idx === 0 ? '2.5px solid #10b981' : '1px solid #e2e8f0',
                            background: '#fff'
                          }}
                        >
                          <img
                            src={url}
                            alt={`Page Preview ${idx + 1}`}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                          <span
                            style={{
                              position: 'absolute',
                              bottom: 0,
                              left: 0,
                              right: 0,
                              background: idx === 0 ? '#10b981' : 'rgba(15, 23, 42, 0.75)',
                              color: '#fff',
                              fontSize: '0.62rem',
                              textAlign: 'center',
                              padding: '2px 0',
                              fontWeight: 800
                            }}
                          >
                            {tagLabel}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveBookPreview(idx)}
                            style={{
                              position: 'absolute',
                              top: '3px',
                              right: '3px',
                              background: 'rgba(239, 68, 68, 0.9)',
                              color: '#fff',
                              border: 'none',
                              borderRadius: '50%',
                              width: '18px',
                              height: '18px',
                              fontSize: '11px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer'
                            }}
                          >
                            ✕
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Or manual images URL */}
              <div className="form-group">
                <label className="form-label">Or Image URL(s) (Optional manual links, comma separated)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="/drawing-book/page-001.jpg, /drawing-book/page-002.jpg"
                  value={bookForm.image_url_manual}
                  onChange={(e) => setBookForm({ ...bookForm, image_url_manual: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description &amp; Highlights</label>
                <textarea
                  rows={3}
                  className="form-input"
                  placeholder="Detail what is inside this digital book (e.g. 500 questions, animal coloring, printable game rules, mazes)..."
                  value={bookForm.description}
                  onChange={(e) => setBookForm({ ...bookForm, description: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
                <input
                  type="checkbox"
                  id="bookEnabledCheck"
                  checked={bookForm.enabled}
                  onChange={(e) => setBookForm({ ...bookForm, enabled: e.target.checked })}
                  style={{ width: '18px', height: '18px', accentColor: '#10b981' }}
                />
                <label htmlFor="bookEnabledCheck" style={{ fontSize: '0.88rem', fontWeight: 700, color: '#334155', cursor: 'pointer' }}>
                  Enable this book for purchase immediately on storefront
                </label>
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setIsBookModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bookFormLoading}
                  className="btn btn-primary"
                  style={{ flex: 2, background: '#10b981', borderColor: '#10b981' }}
                >
                  {bookFormLoading ? 'Uploading & Saving...' : editingBook ? 'Save Digital Book Changes' : 'Create & Publish Digital Book'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
