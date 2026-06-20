const express = require('express');
const router  = express.Router();
const { supabase } = require('../middleware/auth');
 
router.get('/programs', async (req, res) => {
  const { data, error } = await supabase
    .from('scholarship_programs')
    .select('id, name, description, slots, gpa_requirement, application_start, application_end, academic_year, semester')
    .eq('is_active', true)
    .order('application_end', { ascending: true });
 
  if (error) return res.status(500).json({ error: 'Failed to fetch programs.' });
  res.json(data);
});
 
router.get('/programs/:id', async (req, res) => {
  const { data, error } = await supabase
    .from('scholarship_programs')
    .select('*')
    .eq('id', req.params.id)
    .eq('is_active', true)
    .single();
 
  if (error) return res.status(404).json({ error: 'Program not found.' });
  res.json(data);
});
 
module.exports = router;