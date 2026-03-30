const express = require('express');
const Movie = require('../models/Movie');
const Show = require('../models/Show');
const Theater = require('../models/Theater');
const { normalizeSeat, seatPrice, seatRowLabel } = require('../utils');

const router = express.Router();

router.get('/movies', async (_req, res) => {
  const movies = await Movie.find({ isActive: true }).sort({ createdAt: -1 });
  return res.json({ movies });
});

router.get('/shows', async (_req, res) => {
  const shows = await Show.find({ startTime: { $gte: new Date() } })
    .populate('movie')
    .populate('theater')
    .sort({ startTime: 1 });

  const activeShows = shows.filter((show) => show.movie && show.movie.isActive);
  return res.json({ shows: activeShows });
});

router.get('/shows/:id', async (req, res) => {
  const show = await Show.findById(req.params.id).populate('movie').populate('theater');

  if (!show || !show.movie || !show.movie.isActive) {
    return res.status(404).json({ message: 'Show not found' });
  }

  const theater = await Theater.findById(show.theater._id);
  const reservedSet = new Set(show.reservedSeats.map((s) => normalizeSeat(s.seatNumber)));
  const seats = [];

  for (let r = 1; r <= theater.seatRows; r += 1) {
    const rowLetter = seatRowLabel(r);
    for (let c = 1; c <= theater.seatCols; c += 1) {
      const seatNumber = `${rowLetter}${c}`;
      seats.push({
        seatNumber,
        price: seatPrice(show.basePrice, seatNumber, show.rowPrices),
        isReserved: reservedSet.has(seatNumber),
      });
    }
  }

  return res.json({ show, seats });
});

module.exports = router;
