const express = require('express');
const router  = express.Router();
const { supabase, requireAuth } = require('../middleware/auth');
const { validate, schemas } = require('../middleware/validate');

// GET /api/profile — get current student's profile
router.get('/', requireAuth, async (req, res) => {
  const { data, error } = await supabase
    .from('students')
    .select('*')
    .eq('id', req.user.id)
    .single();

  if (error) return res.status(404).json({ error: 'Profile not found.' });
  res.json(data);
});

// PATCH /api/profile — update current student's profile
router.patch('/', requireAuth, validate(schemas.updateProfileSchema), async (req, res) => {
  const { error } = await supabase
    .from('students')
    .update(req.validatedBody)
    .eq('id', req.user.id);

  if (error) return res.status(500).json({ error: 'Failed to update profile.' });
  res.json({ message: 'Profile updated successfully.' });
});

module.exports = router;
