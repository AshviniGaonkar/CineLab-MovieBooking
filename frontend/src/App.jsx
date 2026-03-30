import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { api } from './api';

const FALLBACK_POSTER = 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&auto=format&fit=crop';
const FREE_COUPON = 'FREE100';

function formatDate(value) {
  return new Date(value).toLocaleString();
}

function getRowLabels(count) {
  const labels = [];
  for (let i = 1; i <= count; i += 1) {
    let n = i;
    let label = '';
    while (n > 0) {
      const rem = (n - 1) % 26;
      label = String.fromCharCode(65 + rem) + label;
      n = Math.floor((n - 1) / 26);
    }
    labels.push(label);
  }
  return labels;
}

function buildRows(seats) {
  const grouped = new Map();
  for (const seat of seats) {
    const rowName = seat.seatNumber.replace(/[0-9]+$/, '');
    if (!grouped.has(rowName)) {
      grouped.set(rowName, []);
    }
    grouped.get(rowName).push(seat);
  }

  const rows = [...grouped.entries()].map(([row, rowSeats]) => ({
    row,
    seats: rowSeats.sort((a, b) => {
      const aNum = Number(a.seatNumber.replace(/^[A-Z]+/, ''));
      const bNum = Number(b.seatNumber.replace(/^[A-Z]+/, ''));
      return aNum - bNum;
    }),
  }));

  return rows.sort((a, b) => a.row.localeCompare(b.row));
}

function BrandLogo({ compact = false }) {
  return (
    <div className={`brand ${compact ? 'brand-compact' : ''}`}>
      <div className="brand-mark">CL</div>
      <div>
        <p className="eyebrow">Cinema Lab</p>
        <h3>CineLab Tickets</h3>
      </div>
    </div>
  );
}

function Field({ label, help, children }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      <small className="field-help">{help}</small>
    </label>
  );
}

function AuthPage({ onAuth }) {
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const endpoint = isRegister ? '/auth/register' : '/auth/login';
      const payload = isRegister ? form : { email: form.email, password: form.password };
      const { data } = await api.post(endpoint, payload);
      onAuth(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="title-block">
        <BrandLogo />
        <h1>Book Tickets In Seconds</h1>
        <p>Pick movie, choose seats in theater view, and complete payment with QR or card details.</p>
      </div>

      <form className="auth-card" onSubmit={submit}>
        <h2>{isRegister ? 'Create Account' : 'Sign In'}</h2>
        {isRegister ? (
          <input
            placeholder="Full Name"
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            required
          />
        ) : null}
        <input
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={form.password}
          onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
          required
        />
        {isRegister ? (
          <input
            placeholder="Phone Number (10 digits)"
            value={form.phone}
            onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
            required
          />
        ) : null}
        {error ? <p className="error">{error}</p> : null}
        <button type="submit" disabled={loading}>{loading ? 'Please wait...' : isRegister ? 'Register' : 'Login'}</button>
        <p>
          {isRegister ? 'Already have an account?' : 'New here?'}{' '}
          <button type="button" className="link-like" onClick={() => setIsRegister((v) => !v)}>
            {isRegister ? 'Login' : 'Create account'}
          </button>
        </p>
      </form>
    </div>
  );
}

function Navbar({ user, onLogout }) {
  return (
    <header className="topbar">
      <BrandLogo compact />
      <nav>
        {user.role === 'admin' ? <Link to="/admin">Admin</Link> : <Link to="/">Movies</Link>}
        <Link to="/my-bookings">My Bookings</Link>
        <button type="button" onClick={onLogout}>Logout</button>
      </nav>
    </header>
  );
}

function UserShowsPage() {
  const [shows, setShows] = useState([]);
  const [movies, setMovies] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadData() {
      try {
        const [showsRes, moviesRes] = await Promise.all([api.get('/shows'), api.get('/movies')]);
        setShows(showsRes.data.shows || []);
        setMovies(moviesRes.data.movies || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load movies and shows');
      }
    }
    loadData();
  }, []);

  return (
    <section>
      <h2>Movies Added By Admin</h2>
      {error ? <p className="error">{error}</p> : null}
      <div className="card-grid">
        {movies.map((movie) => (
          <article className="movie-card" key={movie._id}>
            <img className="poster" src={movie.posterUrl || FALLBACK_POSTER} alt={movie.title} loading="lazy" />
            <div className="movie-head"><h3>{movie.title}</h3></div>
            <p>{movie.genre} | {movie.language} | {movie.durationMinutes} min</p>
            <p>{movie.description || 'Schedule will appear once admin creates show timings.'}</p>
          </article>
        ))}
      </div>

      <div className="section-gap" />
      <h2>Available Shows For Booking</h2>
      {shows.length === 0 ? <p>No upcoming show yet. Ask admin to create a show timing.</p> : null}
      <div className="card-grid">
        {shows.map((show) => (
          <article className="movie-card" key={show._id}>
            <img className="poster" src={show.movie.posterUrl || FALLBACK_POSTER} alt={show.movie.title} loading="lazy" />
            <div className="movie-head">
              <h3>{show.movie.title}</h3>
              <span>Rs. {show.basePrice}+</span>
            </div>
            <p>{show.movie.genre} | {show.movie.language} | {show.movie.durationMinutes} min</p>
            <p>{show.theater.name} - {show.theater.location}</p>
            <p>{formatDate(show.startTime)}</p>
            <Link className="cta" to={`/shows/${show._id}`}>Select Seats</Link>
          </article>
        ))}
      </div>
    </section>
  );
}

function ShowDetailsPage() {
  const { showId } = useParams();
  const navigate = useNavigate();
  const [details, setDetails] = useState(null);
  const [selected, setSelected] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [couponApplied, setCouponApplied] = useState(false);
  const [payerName, setPayerName] = useState('');
  const [upiId, setUpiId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [bankName, setBankName] = useState('');

  useEffect(() => {
    async function loadShow() {
      try {
        const { data } = await api.get(`/shows/${showId}`);
        setDetails(data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load show details');
      }
    }
    loadShow();
  }, [showId]);

  const rows = useMemo(() => (details ? buildRows(details.seats) : []), [details]);

  const subtotal = useMemo(() => {
    if (!details) {
      return 0;
    }
    const prices = new Map(details.seats.map((seat) => [seat.seatNumber, seat.price]));
    return selected.reduce((sum, seatNumber) => sum + (prices.get(seatNumber) || 0), 0);
  }, [details, selected]);

  const totalAmount = couponApplied ? 0 : subtotal;

  function toggleSeat(seat) {
    if (seat.isReserved) {
      return;
    }

    setSelected((prev) => (prev.includes(seat.seatNumber)
      ? prev.filter((value) => value !== seat.seatNumber)
      : [...prev, seat.seatNumber]));
  }

  function applyCoupon() {
    if (couponInput.trim().toUpperCase() === FREE_COUPON) {
      setCouponApplied(true);
      setError('');
      return;
    }
    setCouponApplied(false);
    setError('Invalid coupon code');
  }

  async function payNow() {
    if (selected.length === 0) {
      setError('Select at least one seat');
      return;
    }

    if (!payerName.trim()) {
      setError('Enter payer name');
      return;
    }

    if (paymentMethod === 'UPI' && !upiId.trim()) {
      setError('Enter UPI ID');
      return;
    }

    if (paymentMethod === 'Card' && (cardNumber.trim().length < 12 || !cardExpiry.trim() || cardCvv.trim().length < 3)) {
      setError('Enter valid card number, expiry and CVV');
      return;
    }

    if (paymentMethod === 'Net Banking' && !bankName.trim()) {
      setError('Select or enter bank name');
      return;
    }

    setBusy(true);
    setError('');
    try {
      await api.post('/bookings/pay', {
        showId,
        seatNumbers: selected,
        paymentMethod,
        couponCode: couponApplied ? FREE_COUPON : '',
      });
      navigate('/my-bookings');
    } catch (err) {
      setError(err.response?.data?.message || 'Payment failed');
    } finally {
      setBusy(false);
    }
  }

  if (!details) {
    return <p>{error || 'Loading show...'}</p>;
  }

  return (
    <section>
      <div className="seat-page-head">
        <div>
          <h2>{details.show.movie.title}</h2>
          <p>{details.show.theater.name} | {formatDate(details.show.startTime)}</p>
        </div>
        <img className="poster seat-poster" src={details.show.movie.posterUrl || FALLBACK_POSTER} alt={details.show.movie.title} />
      </div>

      <div className="screen">SCREEN THIS SIDE</div>
      <div className="theater-layout">
        {rows.map((row) => (
          <div key={row.row} className="seat-row">
            <span className="row-label">{row.row}</span>
            <div className="seat-row-grid">
              {row.seats.map((seat) => (
                <button
                  key={seat.seatNumber}
                  type="button"
                  className={`seat ${seat.isReserved ? 'seat-reserved' : ''} ${selected.includes(seat.seatNumber) ? 'seat-selected' : ''}`}
                  onClick={() => toggleSeat(seat)}
                >
                  {seat.seatNumber.replace(/^[A-Z]+/, '')}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="payment-box real-pay-box">
        <h3>Secure Payment</h3>
        <div className="pay-grid">
          <div className="pay-left">
            <Field label="Payer Name" help="Name to display on payment receipt.">
              <input value={payerName} onChange={(e) => setPayerName(e.target.value)} placeholder="Enter full name" />
            </Field>

            <Field label="Payment Method" help="Choose how user will pay for selected seats.">
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                <option value="UPI">UPI / QR</option>
                <option value="Card">Credit / Debit Card</option>
                <option value="Net Banking">Net Banking</option>
              </select>
            </Field>

            {paymentMethod === 'UPI' ? (
              <Field label="UPI ID" help="Enter user UPI ID (example: name@bank).">
                <input value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="name@bank" />
              </Field>
            ) : null}

            {paymentMethod === 'Card' ? (
              <>
                <Field label="Card Number" help="16-digit card number used for this transaction.">
                  <input value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} placeholder="1234 5678 9012 3456" />
                </Field>
                <div className="split-2">
                  <Field label="Expiry" help="Card expiry in MM/YY format.">
                    <input value={cardExpiry} onChange={(e) => setCardExpiry(e.target.value)} placeholder="MM/YY" />
                  </Field>
                  <Field label="CVV" help="3-digit security code.">
                    <input value={cardCvv} onChange={(e) => setCardCvv(e.target.value)} placeholder="123" />
                  </Field>
                </div>
              </>
            ) : null}

            {paymentMethod === 'Net Banking' ? (
              <Field label="Bank Name" help="Bank account to complete payment.">
                <input value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="Example: SBI" />
              </Field>
            ) : null}

            <Field label="Coupon Code" help={`Use ${FREE_COUPON} to make ticket total zero.`}>
              <div className="coupon-row">
                <input value={couponInput} onChange={(e) => setCouponInput(e.target.value)} placeholder="Enter coupon" />
                <button type="button" onClick={applyCoupon}>Apply</button>
              </div>
            </Field>
          </div>

          <div className="pay-right">
            <p className="pay-mini">Scan to Pay</p>
            <img
              className="qr-scan"
              src="https://api.qrserver.com/v1/create-qr-code/?size=170x170&data=upi://pay?pa=cinelab@upi&pn=CineLab"
              alt="Payment scanner"
            />
            <p className="pay-mini">Selected Seats: {selected.join(', ') || 'None'}</p>
            <p className="pay-mini">Subtotal: Rs. {subtotal}</p>
            <p className="pay-mini">Discount: Rs. {couponApplied ? subtotal : 0}</p>
            <p className="pay-total">Payable: Rs. {totalAmount}</p>
          </div>
        </div>

        {error ? <p className="error">{error}</p> : null}
        <button type="button" onClick={payNow} disabled={busy}>{busy ? 'Processing...' : 'Pay & Confirm'}</button>
      </div>
    </section>
  );
}

function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);

  useEffect(() => {
    async function loadBookings() {
      const { data } = await api.get('/bookings/my-bookings');
      setBookings(data.bookings || []);
    }
    loadBookings();
  }, []);

  return (
    <section>
      <h2>My Bookings</h2>
      <div className="card-grid">
        {bookings.map((booking) => (
          <article className="movie-card" key={booking._id}>
            <h3>{booking.show?.movie?.title || 'Movie'}</h3>
            <p>{booking.show?.theater?.name || 'Theater'}</p>
            <p>{booking.show?.startTime ? formatDate(booking.show.startTime) : 'Show unavailable'}</p>
            <p>Seats: {booking.seats.map((seat) => seat.seatNumber).join(', ')}</p>
            <p>Subtotal: Rs. {booking.subtotalAmount ?? booking.totalAmount}</p>
            <p>Discount: Rs. {booking.discountAmount ?? 0}</p>
            <p>Total Paid: Rs. {booking.totalAmount}</p>
            <p>Payment Ref: {booking.paymentReference}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function AdminPage() {
  const [stats, setStats] = useState(null);
  const [movies, setMovies] = useState([]);
  const [theaters, setTheaters] = useState([]);
  const [shows, setShows] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [movieForm, setMovieForm] = useState({
    title: '',
    genre: '',
    language: '',
    durationMinutes: 120,
    description: '',
    posterUrl: '',
  });
  const [theaterForm, setTheaterForm] = useState({ name: '', location: '', seatRows: 10, seatCols: 20 });
  const [showForm, setShowForm] = useState({ movieId: '', theaterId: '', startTime: '', basePrice: 220 });
  const [reserveForm, setReserveForm] = useState({ showId: '', seats: '' });
  const [rowPriceOverrides, setRowPriceOverrides] = useState({});

  const selectedTheater = useMemo(
    () => theaters.find((theater) => theater._id === showForm.theaterId),
    [theaters, showForm.theaterId]
  );

  const rowLabels = useMemo(
    () => getRowLabels(selectedTheater?.seatRows || 0),
    [selectedTheater]
  );

  useEffect(() => {
    setRowPriceOverrides({});
  }, [showForm.theaterId]);

  async function loadAdminData() {
    const [dashboard, moviesRes, theatersRes, showsRes, bookingsRes] = await Promise.all([
      api.get('/admin/dashboard'),
      api.get('/admin/movies'),
      api.get('/admin/theaters'),
      api.get('/shows'),
      api.get('/admin/bookings'),
    ]);

    setStats(dashboard.data.stats);
    setMovies(moviesRes.data.movies || []);
    setTheaters(theatersRes.data.theaters || []);
    setShows(showsRes.data.shows || []);
    setBookings(bookingsRes.data.bookings || []);
  }

  useEffect(() => {
    loadAdminData().catch(() => setError('Failed to load admin data'));
  }, []);

  async function safeAction(action, successMessage) {
    setError('');
    setNotice('');
    try {
      await action();
      setNotice(successMessage);
      await loadAdminData();
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed');
    }
  }

  function submitMovie(event) {
    event.preventDefault();
    safeAction(async () => {
      await api.post('/admin/movies', { ...movieForm, durationMinutes: Number(movieForm.durationMinutes) });
      setMovieForm({ title: '', genre: '', language: '', durationMinutes: 120, description: '', posterUrl: '' });
    }, 'Movie added successfully');
  }

  function submitTheater(event) {
    event.preventDefault();
    safeAction(async () => {
      await api.post('/admin/theaters', {
        ...theaterForm,
        seatRows: Number(theaterForm.seatRows),
        seatCols: Number(theaterForm.seatCols),
      });
      setTheaterForm({ name: '', location: '', seatRows: 10, seatCols: 20 });
    }, 'Theater added successfully');
  }

  function submitShow(event) {
    event.preventDefault();
    safeAction(async () => {
      const rowPricesPayload = {};
      for (const row of rowLabels) {
        const value = rowPriceOverrides[row];
        if (value !== undefined && value !== '') {
          rowPricesPayload[row] = Number(value);
        }
      }

      await api.post('/admin/shows', {
        ...showForm,
        basePrice: Number(showForm.basePrice),
        rowPrices: rowPricesPayload,
      });
      setShowForm({ movieId: '', theaterId: '', startTime: '', basePrice: 220 });
      setRowPriceOverrides({});
    }, 'Show created successfully');
  }

  function submitReserve(event) {
    event.preventDefault();
    safeAction(async () => {
      const seatNumbers = reserveForm.seats.split(',').map((v) => v.trim()).filter(Boolean);
      await api.post(`/admin/shows/${reserveForm.showId}/reserve`, { seatNumbers });
      setReserveForm({ showId: '', seats: '' });
    }, 'Seats reserved by admin');
  }

  function removeMovie(movieId) {
    safeAction(async () => {
      await api.delete(`/admin/movies/${movieId}`);
    }, 'Movie removed from active list');
  }

  return (
    <section className="admin-shell">
      <h2>Admin Control Center</h2>
      {notice ? <p className="success">{notice}</p> : null}
      {error ? <p className="error">{error}</p> : null}

      {stats ? (
        <div className="stats-grid">
          <div className="stat"><strong>Active Movies</strong><span>{stats.moviesCount}</span></div>
          <div className="stat"><strong>Upcoming Shows</strong><span>{stats.showsCount}</span></div>
          <div className="stat"><strong>Total Bookings</strong><span>{stats.bookingsCount}</span></div>
          <div className="stat"><strong>Customers</strong><span>{stats.uniqueCustomers}</span></div>
        </div>
      ) : null}

      <div className="admin-layout">
        <form className="panel" onSubmit={submitMovie}>
          <h3>Add Movie</h3>
          <Field label="Movie Title" help="Public movie name shown to users.">
            <input placeholder="Movie title" value={movieForm.title} onChange={(e) => setMovieForm((p) => ({ ...p, title: e.target.value }))} required />
          </Field>
          <Field label="Genre" help="Movie category (Action, Drama, Comedy, etc.).">
            <input placeholder="Genre" value={movieForm.genre} onChange={(e) => setMovieForm((p) => ({ ...p, genre: e.target.value }))} required />
          </Field>
          <Field label="Language" help="Primary spoken language for the movie.">
            <input placeholder="Language" value={movieForm.language} onChange={(e) => setMovieForm((p) => ({ ...p, language: e.target.value }))} required />
          </Field>
          <Field label="Duration (Minutes)" help="Total runtime in minutes.">
            <input type="number" min="1" placeholder="Duration in minutes" value={movieForm.durationMinutes} onChange={(e) => setMovieForm((p) => ({ ...p, durationMinutes: e.target.value }))} required />
          </Field>
          <Field label="Poster URL" help="Image URL used in movie cards and show details.">
            <input placeholder="Poster URL" value={movieForm.posterUrl} onChange={(e) => setMovieForm((p) => ({ ...p, posterUrl: e.target.value }))} />
          </Field>
          <Field label="Description" help="Short movie summary for customers.">
            <textarea placeholder="Description" value={movieForm.description} onChange={(e) => setMovieForm((p) => ({ ...p, description: e.target.value }))} />
          </Field>
          <button type="submit">Add Movie</button>
        </form>

        <form className="panel" onSubmit={submitTheater}>
          <h3>Create Theater</h3>
          <Field label="Theater Name" help="Display name for users while booking.">
            <input placeholder="Theater name" value={theaterForm.name} onChange={(e) => setTheaterForm((p) => ({ ...p, name: e.target.value }))} required />
          </Field>
          <Field label="Location" help="City/area where theater is located.">
            <input placeholder="Location" value={theaterForm.location} onChange={(e) => setTheaterForm((p) => ({ ...p, location: e.target.value }))} required />
          </Field>
          <Field label="Seat Rows" help="Number of alphabet rows. Set 10 for A-J.">
            <input type="number" min="1" placeholder="Rows" value={theaterForm.seatRows} onChange={(e) => setTheaterForm((p) => ({ ...p, seatRows: e.target.value }))} required />
          </Field>
          <Field label="Seats Per Row" help="Seats in each row. Set 20 for 200 total seats.">
            <input type="number" min="1" placeholder="Seats per row" value={theaterForm.seatCols} onChange={(e) => setTheaterForm((p) => ({ ...p, seatCols: e.target.value }))} required />
          </Field>
          <button type="submit">Add Theater</button>
        </form>

        <form className="panel" onSubmit={submitShow}>
          <h3>Create Show</h3>
          <Field label="Movie" help="Select active movie for this show.">
            <select value={showForm.movieId} onChange={(e) => setShowForm((p) => ({ ...p, movieId: e.target.value }))} required>
              <option value="">Select active movie</option>
              {movies.filter((movie) => movie.isActive).map((movie) => (
                <option key={movie._id} value={movie._id}>{movie.title}</option>
              ))}
            </select>
          </Field>
          <Field label="Theater" help="Pick theater where show will run.">
            <select value={showForm.theaterId} onChange={(e) => setShowForm((p) => ({ ...p, theaterId: e.target.value }))} required>
              <option value="">Select theater</option>
              {theaters.map((theater) => (
                <option key={theater._id} value={theater._id}>{theater.name} ({theater.location})</option>
              ))}
            </select>
          </Field>
          <Field label="Start Date/Time" help="Show timing visible in customer listing.">
            <input type="datetime-local" value={showForm.startTime} onChange={(e) => setShowForm((p) => ({ ...p, startTime: e.target.value }))} required />
          </Field>
          <Field label="Base Price" help="Default seat price before row premium.">
            <input type="number" min="0" placeholder="Base seat price" value={showForm.basePrice} onChange={(e) => setShowForm((p) => ({ ...p, basePrice: e.target.value }))} required />
          </Field>
          {rowLabels.length ? (
            <Field label="Row Price Overrides" help="Optional: set custom price for any row (A, B, C...) for this show.">
              <div className="row-price-grid">
                {rowLabels.map((row) => (
                  <label key={row} className="mini-field">
                    <span>{row}</span>
                    <input
                      type="number"
                      min="0"
                      placeholder={String(showForm.basePrice)}
                      value={rowPriceOverrides[row] ?? ''}
                      onChange={(e) => setRowPriceOverrides((prev) => ({ ...prev, [row]: e.target.value }))}
                    />
                  </label>
                ))}
              </div>
            </Field>
          ) : null}
          <button type="submit">Create Show</button>
        </form>

        <form className="panel" onSubmit={submitReserve}>
          <h3>Reserve Seats (Admin)</h3>
          <Field label="Show" help="Choose show where admin seats should be blocked.">
            <select value={reserveForm.showId} onChange={(e) => setReserveForm((p) => ({ ...p, showId: e.target.value }))} required>
              <option value="">Select show</option>
              {shows.map((show) => (
                <option key={show._id} value={show._id}>{show.movie.title} | {formatDate(show.startTime)}</option>
              ))}
            </select>
          </Field>
          <Field label="Seat Numbers" help="Comma-separated seats like A1, A2, B5.">
            <input placeholder="Example: A1, A2, B5" value={reserveForm.seats} onChange={(e) => setReserveForm((p) => ({ ...p, seats: e.target.value }))} required />
          </Field>
          <button type="submit">Reserve</button>
        </form>
      </div>

      <div className="admin-lists">
        <article className="panel">
          <h3>Movie Catalog</h3>
          {movies.map((movie) => (
            <div key={movie._id} className="row-item">
              <div className="row-inline">
                <img className="poster thumb" src={movie.posterUrl || FALLBACK_POSTER} alt={movie.title} />
                <span>{movie.title} ({movie.isActive ? 'Active' : 'Removed'})</span>
              </div>
              {movie.isActive ? <button type="button" onClick={() => removeMovie(movie._id)}>Remove</button> : null}
            </div>
          ))}
        </article>

        <article className="panel">
          <h3>Recent Bookings</h3>
          {bookings.map((booking) => (
            <div key={booking._id} className="row-item vertical">
              <strong>{booking.show?.movie?.title || 'Movie unavailable'}</strong>
              <span>{booking.user?.name || 'User'} ({booking.user?.email || 'No email'})</span>
              <span>Phone: {booking.user?.phone || 'Not available'}</span>
              <span>{booking.show?.theater?.name || 'No theater'} | {booking.show?.startTime ? formatDate(booking.show.startTime) : 'No time'}</span>
              <span>Seats: {booking.seats.map((s) => s.seatNumber).join(', ')}</span>
              <span>Coupon: {booking.couponCode || 'None'}</span>
              <span>Total: Rs. {booking.totalAmount}</span>
            </div>
          ))}
        </article>
      </div>
    </section>
  );
}

function Protected({ user, children, role }) {
  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (role && user.role !== role) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/'} replace />;
  }

  return children;
}

function App() {
  const [auth, setAuth] = useState(() => {
    const raw = localStorage.getItem('movie-booking-auth');
    return raw ? JSON.parse(raw) : { token: '', user: null };
  });

  useEffect(() => {
    if (!auth.token) {
      delete api.defaults.headers.common.Authorization;
      localStorage.removeItem('movie-booking-auth');
      return;
    }

    api.defaults.headers.common.Authorization = `Bearer ${auth.token}`;
    localStorage.setItem('movie-booking-auth', JSON.stringify(auth));
  }, [auth]);

  function onAuth(payload) {
    setAuth({ token: payload.token, user: payload.user });
  }

  function onLogout() {
    setAuth({ token: '', user: null });
  }

  return (
    <div className="app-shell">
      {auth.user ? <Navbar user={auth.user} onLogout={onLogout} /> : null}
      <main>
        <Routes>
          <Route
            path="/auth"
            element={auth.user ? <Navigate to={auth.user.role === 'admin' ? '/admin' : '/'} replace /> : <AuthPage onAuth={onAuth} />}
          />
          <Route
            path="/"
            element={
              <Protected user={auth.user} role="user">
                <UserShowsPage />
              </Protected>
            }
          />
          <Route
            path="/shows/:showId"
            element={
              <Protected user={auth.user} role="user">
                <ShowDetailsPage />
              </Protected>
            }
          />
          <Route
            path="/my-bookings"
            element={
              <Protected user={auth.user}>
                <MyBookingsPage />
              </Protected>
            }
          />
          <Route
            path="/admin"
            element={
              <Protected user={auth.user} role="admin">
                <AdminPage />
              </Protected>
            }
          />
          <Route path="*" element={<Navigate to={auth.user ? (auth.user.role === 'admin' ? '/admin' : '/') : '/auth'} replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
