# Movie Booking System (React + Node + Express + MongoDB)

## Features
- User registration and login
- Admin and normal user role separation
- Browse movies and shows
- Seat map with live availability and dynamic pricing
- Payment step (simulated) and booking confirmation
- Admin panel with:
  - Dashboard stats
  - Add/remove movies
  - Add theaters
  - Create shows
  - Reserve seats manually
  - View all bookings

## Tech Stack
- Frontend: React + Vite + React Router + Axios
- Backend: Node.js + Express + Mongoose + JWT
- Database: MongoDB Atlas (recommended shared cluster) or local MongoDB

## Shared Database For Friends (MongoDB Atlas)
Use Atlas if your friend does not have MongoDB installed. Both of you can run frontend/backend locally while sharing one cloud database.

1. Create a free cluster in MongoDB Atlas.
2. In Atlas, create one database user (username + password).
3. In Atlas, open Network Access and add either:
   - `0.0.0.0/0` for quick testing, or
   - your and your friend's public IP addresses (safer).
4. Get the connection string from Atlas (Drivers -> Node.js).
5. In `backend/.env`, set:
   ```bash
   MONGO_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/movie_booking_db?retryWrites=true&w=majority&appName=CineLab
   ```
6. Share only the `.env` values privately (never commit `.env`).

Notes:
- Keep the same `MONGO_URI` for both machines to see identical data.
- If the password has special characters, URL-encode it.
- If connection fails, first verify Atlas Network Access and DB user credentials.

## 1) Backend Setup
1. Open terminal in `backend`
2. Copy `.env.example` to `.env`
3. Set `MONGO_URI` to your Atlas URI (recommended) or local Mongo URI
4. Run:
   ```bash
   npm install
   npm run dev
   ```

Backend runs on `http://localhost:5000`

## 2) Frontend Setup
1. Open terminal in `frontend`
2. Copy `.env.example` to `.env`
3. Run:
   ```bash
   npm install
   npm run dev
   ```

Frontend runs on `http://localhost:5173`

## Default Admin
When backend starts, a default admin user is auto-created from backend `.env`:
- Email: value in `ADMIN_EMAIL`
- Password: value in `ADMIN_PASSWORD`

## Important API Endpoints
- Auth: `/api/auth/register`, `/api/auth/login`
- Public: `/api/shows`, `/api/shows/:id`
- User booking: `/api/bookings/pay`, `/api/bookings/my-bookings`
- Admin: `/api/admin/*`
