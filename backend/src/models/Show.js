const mongoose = require('mongoose');

const reservedSeatSchema = new mongoose.Schema(
  {
    seatNumber: { type: String, required: true },
    reservedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reservedByRole: { type: String, enum: ['user', 'admin'], required: true },
  },
  { _id: false }
);

const showSchema = new mongoose.Schema(
  {
    movie: { type: mongoose.Schema.Types.ObjectId, ref: 'Movie', required: true },
    theater: { type: mongoose.Schema.Types.ObjectId, ref: 'Theater', required: true },
    startTime: { type: Date, required: true },
    basePrice: { type: Number, required: true, min: 0 },
    rowPrices: { type: Map, of: Number, default: {} },
    reservedSeats: { type: [reservedSeatSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Show', showSchema);
