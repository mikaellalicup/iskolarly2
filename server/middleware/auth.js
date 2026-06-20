const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY  // service role key — server only
);

module.exports = { supabase };

// Middleware: verify Supabase JWT from Authorization header
async function requireAuth(req, res, next) {
  const token = req.headers.authorization?.split('Bearer ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) return res.status(401).json({ error: 'Invalid or expired session' });

  req.user = user;
  next();
}

// Middleware: require admin role
async function requireAdmin(req, res, next) {
  await requireAuth(req, res, async () => {
    const { data } = await supabase
      .from('admins')
      .select('role')
      .eq('id', req.user.id)
      .single();

    if (!data) return res.status(403).json({ error: 'Admin access required' });
    req.adminRole = data.role;
    next();
  });
}

module.exports = { supabase, requireAuth, requireAdmin };