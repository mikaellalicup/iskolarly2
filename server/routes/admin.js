const express = require('express');
const router  = express.Router();
const { supabase, requireAdmin } = require('../middleware/auth');

// GET /api/admin/applications — list all applications
router.get('/applications', requireAdmin, async (req, res) => {
  const { data, error } = await supabase
    .from('applications')
    .select('*, students(first_name, last_name, email), scholarship_programs(name)')
    .order('created_at', { ascending: false });

  if (error) return res.status(500).json({ error: 'Failed to fetch applications.' });
  res.json(data);
});

// PATCH /api/admin/applications/:id — update application status
router.patch('/applications/:id', requireAdmin, async (req, res) => {
  const { status, remarks } = req.body;
  const allowed = ['under_review', 'approved', 'rejected', 'waitlisted'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid status value.' });
  }

  const { error } = await supabase
    .from('applications')
    .update({ status, remarks, reviewed_by: req.user.id, reviewed_at: new Date() })
    .eq('id', req.params.id);

  if (error) return res.status(500).json({ error: 'Failed to update application.' });
  res.json({ message: 'Application updated.' });
});

// GET /api/admin/students — list all students
router.get('/students', requireAdmin, async (req, res) => {
  const { data, error } = await supabase
    .from('students')
    .select('id, username, first_name, last_name, email, college, degree_program, created_at')
    .order('created_at', { ascending: false });

  if (error) return res.status(500).json({ error: 'Failed to fetch students.' });
  res.json(data);
});

module.exports = router;
