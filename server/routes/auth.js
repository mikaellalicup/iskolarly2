const express  = require('express');
const router   = express.Router();
const { supabase }  = require('../middleware/auth');
const { validate, validateCollegeAge, schemas } = require('../middleware/validate');

// ── POST /api/auth/register ────────────────────────────────────────────────
router.post('/register', validate(schemas.registerSchema), async (req, res) => {
  const body = req.validatedBody;

  // ── Server-side age check (cannot be bypassed like frontend JS) ──────────
  if (!validateCollegeAge(body.date_of_birth)) {
    return res.status(400).json({
      error: 'Age not eligible',
      details: ['Applicants must be between 15 and 40 years old (college student range).']
    });
  }

  // ── Date of birth must not be in the future ───────────────────────────────
  if (new Date(body.date_of_birth) > new Date()) {
    return res.status(400).json({ error: 'Date of birth cannot be in the future.' });
  }

  // ── Check for duplicate username / email ──────────────────────────────────
  const { data: existing } = await supabase
    .from('students')
    .select('username')
    .eq('username', body.username)
    .single();

  if (existing) return res.status(409).json({ error: 'Username already taken.' });

  // ── Create Supabase Auth user ─────────────────────────────────────────────
  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email:    body.email,
    password: body.password,
    email_confirm: false,  // set to true in production
  });

  if (authError) return res.status(400).json({ error: authError.message });

  // ── Insert student profile ────────────────────────────────────────────────
  const { error: insertError } = await supabase.from('students').insert({
    id:                authData.user.id,
    username:          body.username,
    last_name:         body.last_name,
    first_name:        body.first_name,
    middle_name:       body.middle_name || null,
    suffix:            body.suffix || null,
    date_of_birth:     body.date_of_birth,
    sex:               body.sex,
    civil_status:      body.civil_status,
    nationality:       body.nationality,
    contact_number:    body.contact_number,
    email:             body.email,
    addr_street:       body.addr_street,
    addr_barangay:     body.addr_barangay,
    addr_municipality: body.addr_municipality,
    addr_province:     body.addr_province,
    addr_zip:          body.addr_zip,
    student_id:        body.student_id || null,
    year_level:        body.year_level || null,
    college:           body.college || null,
    degree_program:    body.degree_program || null,
    gpa:               body.gpa || null,
    enrolled_units:    body.enrolled_units || null,
    father_name:       body.father_name || null,
    father_occ:        body.father_occ || null,
    mother_name:       body.mother_name || null,
    mother_occ:        body.mother_occ || null,
  });

  if (insertError) {
    // Clean up orphaned auth user if profile insert fails
    await supabase.auth.admin.deleteUser(authData.user.id);
    return res.status(500).json({ error: 'Registration failed. Please try again.' });
  }

  res.status(201).json({ message: 'Account created successfully!' });
});

// ── POST /api/auth/login ───────────────────────────────────────────────────
router.post('/login', validate(schemas.loginSchema), async (req, res) => {
  const { username, password } = req.validatedBody;

  // Resolve username → email
  const { data: student } = await supabase
    .from('students')
    .select('email')
    .eq('username', username)
    .single();

  const emailToUse = student ? student.email : username; // allow email login too

  const { data, error } = await supabase.auth.signInWithPassword({
    email: emailToUse,
    password
  });

  if (error) return res.status(401).json({ error: 'Invalid username or password.' });

  res.json({
    token:   data.session.access_token,
    refresh: data.session.refresh_token,
    user: {
      id:         data.user.id,
      email:      data.user.email,
    }
  });
});

// ── POST /api/admin/login ──────────────────────────────────────────────────
router.post('/admin-login', validate(schemas.loginSchema), async (req, res) => {
  const { username, password } = req.validatedBody;

  const { data, error } = await supabase.auth.signInWithPassword({
    email: username,
    password
  });

  if (error) return res.status(401).json({ error: 'Invalid credentials.' });

  // Verify this user is actually an admin
  const { data: admin } = await supabase
    .from('admins')
    .select('role, is_active, display_name')
    .eq('id', data.user.id)
    .single();

  if (!admin || !admin.is_active) {
    return res.status(403).json({ error: 'Admin access not granted.' });
  }

  res.json({
    token:   data.session.access_token,
    refresh: data.session.refresh_token,
    role:    admin.role,
    name:    admin.display_name
  });
});

module.exports = router;