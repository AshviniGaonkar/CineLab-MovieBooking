const mongoose = require('mongoose');

const bookingSeatSchema = new mongoose.Schema(
  {
    seatNumber: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    show: { type: mongoose.Schema.Types.ObjectId, ref: 'Show', required: true },
    seats: { type: [bookingSeatSchema], required: true },
    subtotalAmount: { type: Number, default: 0, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    couponCode: { type: String, default: '' },
    paymentMethod: { type: String, required: true, trim: true },
    paymentReference: { type: String, required: true, trim: true },
    status: { type: String, enum: ['paid', 'cancelled'], default: 'paid' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Booking', bookingSchema);
