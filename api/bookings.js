// POST /api/bookings → create a new booking
// GET /api/bookings (admin) → list all bookings

import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    if (req.method === 'POST') {
      return await createBooking(req, res);
    } else if (req.method === 'GET') {
      return await listBookings(req, res);
    }
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function createBooking(req, res) {
  const {
    checkIn, checkOut, guestFirst, guestLast,
    guestEmail, guestPhone, guestCount, comments,
    totalPrice, nights, breakdown
  } = req.body;

  // Validate required fields
  if (!checkIn || !checkOut || !guestFirst || !guestLast || !guestEmail) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  // Generate confirmation code
  const confirmationCode = 'CLA-' + Date.now().toString(36).toUpperCase();

  const { data, error } = await supabase
    .from('bookings')
    .insert({
      confirmation_code: confirmationCode,
      check_in: checkIn,
      check_out: checkOut,
      guest_first: guestFirst,
      guest_last: guestLast,
      guest_email: guestEmail,
      guest_phone: guestPhone || null,
      guest_count: parseInt(guestCount) || 2,
      comments: comments || null,
      total_price: parseFloat(totalPrice),
      nights: parseInt(nights),
      breakdown: JSON.stringify(breakdown),
      payment_method: 'bizum',
      payment_status: 'pending',
      status: 'pending',
      created_at: new Date().toISOString()
    })
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });

  return res.status(201).json({
    success: true,
    booking: {
      confirmationCode,
      checkIn,
      checkOut,
      nights,
      totalPrice,
      guestName: `${guestFirst} ${guestLast}`
    }
  });
}

async function listBookings(req, res) {
  // Admin only
  const authHeader = req.headers.authorization;
  if (!authHeader || authHeader !== `Bearer ${process.env.ADMIN_PASSWORD}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) return res.status(500).json({ error: error.message });

  return res.status(200).json({ bookings: data });
}
