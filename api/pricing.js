// GET /api/pricing?month=2026-04  → returns all prices for that month
// POST /api/pricing (admin) → set prices for specific dates

import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    if (req.method === 'GET') {
      return await getPricing(req, res);
    } else if (req.method === 'POST') {
      return await setPricing(req, res);
    }
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function getPricing(req, res) {
  const { month } = req.query; // e.g. "2026-04"

  // Get default price
  const { data: settings } = await supabase
    .from('settings')
    .select('value')
    .eq('key', 'default_price')
    .single();

  const defaultPrice = settings ? parseFloat(settings.value) : 0;

  // Get custom prices for the month range
  let query = supabase.from('pricing').select('*');

  if (month) {
    const startDate = `${month}-01`;
    const [y, m] = month.split('-').map(Number);
    const endDate = `${y}-${String(m + 1 > 12 ? 1 : m + 1).padStart(2, '0')}-01`;
    query = query.gte('date', startDate).lt('date', endDate);
  }

  const { data: prices, error } = await query;
  if (error) return res.status(500).json({ error: error.message });

  // Build a map: { "2026-04-15": 250, "2026-04-16": null }
  const priceMap = {};
  if (prices) {
    prices.forEach(p => {
      priceMap[p.date] = p.available ? p.price : null;
    });
  }

  return res.status(200).json({
    defaultPrice,
    prices: priceMap
  });
}

async function setPricing(req, res) {
  // Check admin password
  const authHeader = req.headers.authorization;
  if (!authHeader || authHeader !== `Bearer ${process.env.ADMIN_PASSWORD}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { action, dates, price, defaultPrice } = req.body;

  // Set default price
  if (action === 'set_default' && defaultPrice !== undefined) {
    const { error } = await supabase
      .from('settings')
      .upsert({ key: 'default_price', value: String(defaultPrice) }, { onConflict: 'key' });
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ success: true });
  }

  // Set price for specific dates
  if (action === 'set_price' && dates && price !== undefined) {
    const records = dates.map(date => ({
      date,
      price: parseFloat(price),
      available: true
    }));
    const { error } = await supabase
      .from('pricing')
      .upsert(records, { onConflict: 'date' });
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ success: true });
  }

  // Mark dates unavailable
  if (action === 'set_unavailable' && dates) {
    const records = dates.map(date => ({
      date,
      price: 0,
      available: false
    }));
    const { error } = await supabase
      .from('pricing')
      .upsert(records, { onConflict: 'date' });
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ success: true });
  }

  // Mark dates available (remove custom price, fallback to default)
  if (action === 'set_available' && dates) {
    const { error } = await supabase
      .from('pricing')
      .delete()
      .in('date', dates);
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ success: true });
  }

  return res.status(400).json({ error: 'Invalid action' });
}
