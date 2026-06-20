const express = require('express');
const router  = express.Router();
const multer  = require('multer');
const { supabase, requireAuth } = require('../middleware/auth');

const ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return cb(new Error('Only PDF, JPG, PNG, and WEBP files are allowed.'));
    }
    cb(null, true);
  }
});

// POST /api/documents/upload
router.post('/upload', requireAuth, upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });

  const { application_id, doc_type } = req.body;
  if (!application_id || !doc_type) {
    return res.status(400).json({ error: 'application_id and doc_type are required.' });
  }

  // Verify the application belongs to the student
  const { data: app } = await supabase
    .from('applications')
    .select('id')
    .eq('id', application_id)
    .eq('student_id', req.user.id)
    .single();

  if (!app) return res.status(403).json({ error: 'Application not found or access denied.' });

  // Upload to Supabase Storage
  const fileName  = `${req.user.id}/${application_id}/${Date.now()}_${req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const { error: storageError } = await supabase.storage
    .from('documents')
    .upload(fileName, req.file.buffer, { contentType: req.file.mimetype });

  if (storageError) return res.status(500).json({ error: 'Upload failed.' });

  // Record in database
  const { data: doc, error: dbError } = await supabase.from('documents').insert({
    application_id,
    doc_type,
    file_path:    fileName,
    file_name:    req.file.originalname,
    mime_type:    req.file.mimetype,
    file_size_kb: Math.ceil(req.file.size / 1024)
  }).select().single();

  if (dbError) return res.status(500).json({ error: 'Failed to save document record.' });

  res.json({ id: doc.id, message: 'Document uploaded successfully.' });
});

module.exports = router;