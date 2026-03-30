const express = require('express');
const Movie = require('../models/Movie');
const Theater = require('../models/Theater');
const Show = require('../models/Show');
const Booking = require('../models/Booking');
const { auth, requireRole } = require('../middleware/auth');
const { normalizeSeat, isSeatWithinTheater, seatRowLabel } = require('../utils');

const router = express.Router();

router.use(auth, requireRole('admin'));

router.get('/dashboard', async (_req, res) => {
  const [moviesCount, showsCount, bookingsCount, usersBookings] = await Promise.all([
    Movie.countDocuments({ isActive: true }),
    Show.countDocuments({ startTime: { $gte: new Date() } }),
    Booking.countDocuments(),
    Booking.aggregate([{ $group: { _id: '$user' } }, { $count: 'uniqueUsers' }]),
  ]);

  return res.json({
    stats: {
      moviesCount,
      showsCount,
      bookingsCount,
      uniqueCustomers: usersBookings[0]?.uniqueUsers || 0,
    },
  });
});

router.get('/movies', async (_req, res) => {
  const movies = await Movie.find().sort({ createdAt: -1 });
  return res.json({ movies });
});

router.post('/movies', async (req, res) => {
  const { title, genre, language, durationMinutes, description, posterUrl } = req.body;
  if (!title || !genre || !language || !durationMinutes) {
    return res.status(400).json({ message: 'title, genre, language, durationMinutes are required' });
  }

  const movie = await Movie.create({
    title,
    genre,
    language,
    durationMinutes,
    description: description || '',
    posterUrl: posterUrl || '',
  });

  return res.status(201).json({ movie });
});

router.delete('/movies/:id', async (req, res) => {
  const movie = await Movie.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!movie) {
    return res.status(404).json({ message: 'Movie not found' });
  }

  return res.json({ message: 'Movie removed from listing' });
});

router.get('/theaters', async (_req, res) => {
  const theaters = await Theater.find().sort({ createdAt: -1 });
  return res.json({ theaters });
});

router.post('/theaters', async (req, res) => {
  const { name, location, seatRows, seatCols } = req.body;

  if (!name || !location || !seatRows || !seatCols) {
    return res.status(400).json({ message: 'name, location, seatRows and seatCols are required' });
  }

  const theater = await Theater.create({ name, location, seatRows, seatCols });
  return res.status(201).json({ theater });
});

router.post('/shows', async (req, res) => {
  const { movieId, theaterId, startTime, basePrice, rowPrices } = req.body;
  if (!movieId || !theaterId || !startTime || !basePrice) {
    return res.status(400).json({ message: 'movieId, theaterId, startTime, basePrice are required' });
  }

  const movie = await Movie.findById(movieId);
  if (!movie || !movie.isActive) {
    return res.status(404).json({ message: 'Active movie not found' });
  }

  const theater = await Theater.findById(theaterId);
  if (!theater) {
    return res.status(404).json({ message: 'Theater not found' });
  }

  const parsedStart = new Date(startTime);
  if (Number.isNaN(parsedStart.getTime())) {
    return res.status(400).json({ message: 'Invalid startTime format' });
  }

  if (Number(basePrice) < 0) {
    return res.status(400).json({ message: 'basePrice cannot be negative' });
  }

  const validRows = new Set(Array.from({ length: theater.seatRows }, (_, idx) => seatRowLabel(idx + 1)));
  const sanitizedRowPrices = {};
  if (rowPrices && typeof rowPrices === 'object') {
    for (const [row, price] of Object.entries(rowPrices)) {
      const normalizedRow = String(row).toUpperCase().trim();
      if (!validRows.has(normalizedRow)) {
        return res.status(400).json({ message: `Invalid row in rowPrices: ${normalizedRow}` });
      }

      const numericPrice = Number(price);
      if (!Number.isFinite(numericPrice) || numericPrice < 0) {
        return res.status(400).json({ message: `Invalid price for row ${normalizedRow}` });
      }

      sanitizedRowPrices[normalizedRow] = numericPrice;
    }
  }

  const show = await Show.create({
    movie: movieId,
    theater: theaterId,
    startTime: parsedStart,
    basePrice,
    rowPrices: sanitizedRowPrices,
  });

  const populatedShow = await Show.findById(show._id).populate('movie').populate('theater');
  return res.status(201).json({ show: populatedShow });
});

router.post('/shows/:id/reserve', async (req, res) => {
  const { seatNumbers } = req.body;

  if (!Array.isArray(seatNumbers) || seatNumbers.length === 0) {
    return res.status(400).json({ message: 'seatNumbers array is required' });
  }

  const show = await Show.findById(req.params.id).populate('theater');
  if (!show) {
    return res.status(404).json({ message: 'Show not found' });
  }

  const normalizedSeats = [...new Set(seatNumbers.map(normalizeSeat))];
  const reservedSet = new Set(show.reservedSeats.map((seat) => normalizeSeat(seat.seatNumber)));

  for (const seat of normalizedSeats) {
    if (!isSeatWithinTheater(seat, show.theater)) {
      return res.status(400).json({ message: `Seat ${seat} is outside theater layout` });
    }

    if (reservedSet.has(seat)) {
      return res.status(409).json({ message: `Seat ${seat} is already reserved` });
    }
  }

  show.reservedSeats.push(
    ...normalizedSeats.map((seat) => ({
      seatNumber: seat,
      reservedBy: req.user._id,
      reservedByRole: 'admin',
    }))
  );

  await show.save();
  return res.json({ message: 'Seats reserved by admin' });
});

router.get('/bookings', async (_req, res) => {
  const bookings = await Booking.find()
    .populate('user', 'name email phone role')
    .populate({ path: 'show', populate: ['movie', 'theater'] })
    .sort({ createdAt: -1 });

  return res.json({ bookings });
});

module.exports = router;
