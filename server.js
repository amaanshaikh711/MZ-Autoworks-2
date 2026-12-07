import express from 'express';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// In-memory store for quote and contact submissions during server lifetime
const quoteSubmissions = [];
const contactSubmissions = [];

app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

const BLOCKED_PATHS = new Set([
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/metadata.json',
]);

app.use((req, res, next) => {
  const normalizedPath = req.path.toLowerCase();
  if (
    BLOCKED_PATHS.has(normalizedPath) ||
    normalizedPath.startsWith('/node_modules') ||
    normalizedPath.startsWith('/.')
  ) {
    return res.status(404).send('Not Found');
  }
  next();
});

// Serve user-supplied public assets and generated workshop imagery with cache headers
app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: '7d',
  setHeaders(res, filePath) {
    if (/\.(png|jpe?g|webp|avif|svg)$/i.test(filePath)) {
      res.setHeader('Cache-Control', 'public, max-age=604800');
    }
  },
}));

// Explicit crawlability endpoints
app.get('/robots.txt', (_req, res) => {
  res.type('text/plain; charset=utf-8').sendFile(path.join(__dirname, 'robots.txt'));
});
app.get('/sitemap.xml', (_req, res) => {
  res.type('application/xml; charset=utf-8').sendFile(path.join(__dirname, 'sitemap.xml'));
});
app.get('/llms.txt', (_req, res) => {
  res.type('text/plain; charset=utf-8').sendFile(path.join(__dirname, 'llms.txt'));
});

// Serve site HTML, CSS, JS, and repository images
app.use(express.static(__dirname, {
  extensions: ['html'],
  setHeaders(res, filePath) {
    if (/\.(png|jpe?g|webp|avif|svg)$/i.test(filePath)) {
      res.setHeader('Cache-Control', 'public, max-age=604800');
    }
  },
}));

// Helper: basic Indian/international phone validation (10-15 digits)
function isValidPhone(phone) {
  if (typeof phone !== 'string') return false;
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

function isValidEmail(email) {
  if (!email) return true; // optional where not required
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());
}

// POST /api/quote — Real validated quote enquiry endpoint
app.post('/api/quote', (req, res) => {
  const {
    name,
    phone,
    email,
    brand,
    model,
    year,
    service,
    damageDescription,
    preferredContact,
    photos,
  } = req.body || {};

  const errors = {};
  if (!name || String(name).trim().length < 2) {
    errors.name = 'Please enter your full name (at least 2 characters).';
  }
  if (!isValidPhone(phone)) {
    errors.phone = 'Please enter a valid 10-digit phone number.';
  }
  if (email && !isValidEmail(email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!brand || String(brand).trim().length < 2) {
    errors.brand = 'Please select or enter your vehicle brand.';
  }
  if (!model || String(model).trim().length < 1) {
    errors.model = 'Please enter your vehicle model.';
  }
  if (!service || String(service).trim().length < 2) {
    errors.service = 'Please select the service required.';
  }
  if (!damageDescription || String(damageDescription).trim().length < 8) {
    errors.damageDescription = 'Please describe the damage or repair needed (at least 8 characters).';
  }

  const safePhotos = Array.isArray(photos) ? photos.slice(0, 5) : [];
  for (const photo of safePhotos) {
    if (!photo || typeof photo.name !== 'string' || typeof photo.size !== 'number') {
      errors.photos = 'Invalid photo attachment metadata.';
      break;
    }
    if (photo.size > 10 * 1024 * 1024) {
      errors.photos = `Photo "${photo.name}" exceeds the 10MB limit.`;
      break;
    }
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      ok: false,
      message: 'Please review the highlighted fields and try again.',
      errors,
    });
  }

  const referenceId = `MZA-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const record = {
    referenceId,
    name: String(name).trim().slice(0, 120),
    phone: String(phone).trim().slice(0, 30),
    email: email ? String(email).trim().slice(0, 160) : '',
    brand: String(brand).trim().slice(0, 80),
    model: String(model).trim().slice(0, 80),
    year: year ? String(year).trim().slice(0, 10) : '',
    service: String(service).trim().slice(0, 120),
    damageDescription: String(damageDescription).trim().slice(0, 2000),
    preferredContact: ['WhatsApp', 'Phone Call', 'Email'].includes(preferredContact)
      ? preferredContact
      : 'WhatsApp',
    photoCount: safePhotos.length,
    photoNames: safePhotos.map((p) => String(p.name).slice(0, 120)),
    createdAt: new Date().toISOString(),
  };

  quoteSubmissions.push(record);
  if (quoteSubmissions.length > 200) quoteSubmissions.shift();

  const summaryLines = [
    `Hello MZ AutoWorks, I just submitted Quote Request ${referenceId}.`,
    `Name: ${record.name}`,
    `Phone: ${record.phone}`,
    `Vehicle: ${record.brand} ${record.model}${record.year ? ` (${record.year})` : ''}`,
    `Service: ${record.service}`,
    `Details: ${record.damageDescription}`,
    record.photoCount > 0 ? `Attached Photos: ${record.photoCount} file(s)` : null,
  ].filter(Boolean);

  return res.status(200).json({
    ok: true,
    referenceId,
    message: 'Your quote request has been received. Our Juhu workshop advisor will review your details and get back to you shortly.',
    whatsappUrl: `https://wa.me/917718071864?text=${encodeURIComponent(summaryLines.join('\n'))}`,
    record,
  });
});

// POST /api/contact — Real validated contact enquiry endpoint
app.post('/api/contact', (req, res) => {
  const { name, phone, email, service, message } = req.body || {};

  const errors = {};
  if (!name || String(name).trim().length < 2) {
    errors.name = 'Please enter your name.';
  }
  if (!isValidPhone(phone)) {
    errors.phone = 'Please enter a valid 10-digit phone number.';
  }
  if (email && !isValidEmail(email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!message || String(message).trim().length < 8) {
    errors.message = 'Please enter a brief message (at least 8 characters).';
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      ok: false,
      message: 'Please fix the highlighted fields and try again.',
      errors,
    });
  }

  const referenceId = `MZC-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const record = {
    referenceId,
    name: String(name).trim().slice(0, 120),
    phone: String(phone).trim().slice(0, 30),
    email: email ? String(email).trim().slice(0, 160) : '',
    service: service ? String(service).trim().slice(0, 120) : 'General Enquiry',
    message: String(message).trim().slice(0, 2000),
    createdAt: new Date().toISOString(),
  };

  contactSubmissions.push(record);
  if (contactSubmissions.length > 200) contactSubmissions.shift();

  const waText = `Hello MZ AutoWorks (${referenceId})\nName: ${record.name}\nPhone: ${record.phone}\nTopic: ${record.service}\nMessage: ${record.message}`;

  return res.status(200).json({
    ok: true,
    referenceId,
    message: 'Thank you for reaching out. Our Juhu, Mumbai workshop team has logged your enquiry.',
    whatsappUrl: `https://wa.me/917718071864?text=${encodeURIComponent(waText)}`,
    record,
  });
});

app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Custom 404 Page for unmatched routes (Technical SEO)
app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ ok: false, message: 'API endpoint not found.' });
  }
  res.status(404).sendFile(path.join(__dirname, '404.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`MZ AutoWorks server listening on http://0.0.0.0:${PORT}`);
});
