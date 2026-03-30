const express = require('express');
const Booking = require('../models/Booking');
const Show = require('../models/Show');
const { auth, requireRole } = require('../middleware/auth');
const { normalizeSeat, seatPrice, isSeatWithinTheater } = require('../utils');

const router = express.Router();

router.get('/my-bookings', auth, requireRole('user', 'admin'), async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id })
    .populate({ path: 'show', populate: ['movie', 'theater'] })
    .sort({ createdAt: -1 });

  return res.json({ bookings });
});

router.post('/pay', auth, requireRole('user'), async (req, res) => {
  try {
    const { showId, seatNumbers, paymentMethod, couponCode } = req.body;

    if (!showId || !Array.isArray(seatNumbers) || seatNumbers.length === 0 || !paymentMethod) {
      return res.status(400).json({ message: 'showId, seatNumbers and paymentMethod are required' });
    }

    const show = await Show.findById(showId).populate('movie').populate('theater');
    if (!show || !show.movie || !show.movie.isActive) {
      return res.status(404).json({ message: 'Show not found' });
    }

    const normalizedSeats = [...new Set(seatNumbers.map(normalizeSeat))];
    const reservedSet = new Set(show.reservedSeats.map((s) => normalizeSeat(s.seatNumber)));

    for (const seat of normalizedSeats) {
      if (!isSeatWithinTheater(seat, show.theater)) {
        return res.status(400).json({ message: `Seat ${seat} is outside theater layout` });
      }

      if (reservedSet.has(seat)) {
        return res.status(409).json({ message: `Seat ${seat} is already reserved` });
      }
    }

    const seatEntries = normalizedSeats.map((seat) => ({
      seatNumber: seat,
      price: seatPrice(show.basePrice, seat, show.rowPrices),
    }));

    const subtotalAmount = seatEntries.reduce((sum, item) => sum + item.price, 0);
    const normalizedCoupon = String(couponCode || '').trim().toUpperCase();
    const isFreeCoupon = normalizedCoupon === 'FREE100';
    const discountAmount = isFreeCoupon ? subtotalAmount : 0;
    const totalAmount = subtotalAmount - discountAmount;

    show.reservedSeats.push(
      ...normalizedSeats.map((seat) => ({
        seatNumber: seat,
        reservedBy: req.user._id,
        reservedByRole: req.user.role,
      }))
    );
    await show.save();

    const booking = await Booking.create({
      user: req.user._id,
      show: show._id,
      seats: seatEntries,
      subtotalAmount,
      discountAmount,
      totalAmount,
      couponCode: isFreeCoupon ? 'FREE100' : '',
      paymentMethod,
      paymentReference: `TXN-${Date.now()}`,
      status: 'paid',
    });

    return res.status(201).json({ booking });
  } catch (error) {
    return res.status(500).json({ message: 'Payment failed' });
  }
});

module.exports = router;
