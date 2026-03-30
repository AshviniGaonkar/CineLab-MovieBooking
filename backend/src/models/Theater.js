const mongoose = require('mongoose');

const theaterSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    seatRows: { type: Number, required: true, min: 1, default: 10 },
    seatCols: { type: Number, required: true, min: 1, default: 20 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Theater', theaterSchema);
