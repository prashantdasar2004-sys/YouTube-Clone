# YouTube Clone (MERN Stack)

A full-stack YouTube Clone built with **React**, **Vite**, **Tailwind CSS**, **Node.js**, **Express**, and **MongoDB**. It supports video and Shorts streaming, uploads with live progress tracking, 6-digit Email & Mobile OTP verification, Google & GitHub OAuth, channel search, subscriptions, comments, watch history, watch later, liked videos, and a unified Library page.

---

## Live Links

- **Live App (Frontend on Vercel):** https://youtube-clone-theta-plum-59.vercel.app
- **Backend API (Render):** https://youtube-clone-gcwg.onrender.com

> *Note: The backend runs on Render's free tier, so the first request after inactivity may take 30–50 seconds to wake up.*

---

## Features

- **Authentication & OTP Verification**
  - Sign up and log in with Email/Mobile & Password, **Email OTP** (Brevo HTTPS API / SMTP), or **Mobile OTP** (Twilio SMS with demo fallback) using 6-digit numeric OTPs stored in MongoDB with a 5-minute TTL.
  - **Google & GitHub OAuth** integration via Firebase (`client/src/firebase.js`).
  - Protected frontend routes (`ProtectedRoute`) and JWT-authenticated API endpoints.
- **Video & Shorts Streaming**
  - Home feed with category filtering (`All`, `Music`, `Gaming`, `News`, `Movies`, `Coding`, `React`, `JavaScript`, `Technology`, `Sports`).
  - Dedicated vertical **Shorts** player (`/shorts`) with double-tap like, mute/sound toggle, comments drawer, and channel subscription.
  - **Trending** feed sorted by view count.
  - Video watch page (`/video/:id`) with view counter, likes, Watch Later toggle, comments, channel subscription, delete option for owners, and related videos.
- **Upload with Progress & Storage Fallback**
  - Upload **Videos** or **Shorts** with optional custom thumbnails and real-time upload percentage progress bar.
  - Automatic fast fallback to local static `/uploads` storage when Cloudinary credentials are not configured or unavailable.
- **Search, Channels & Library**
  - Search both **channels** (by `@username` or full name) and **videos** (by title, category, or uploader) with direct **Subscribe / Subscribed** actions in search results.
  - Channel pages (`/channel/:id`) and user profile management (`/profile`) with avatar upload/removal.
  - Unified **Library** (`/library`) displaying **History**, **Watch Later**, **Liked Videos**, and **Your Uploads**, alongside dedicated `/history`, `/watch-later`, `/liked`, and `/subscriptions` pages.

---

## Tech Stack

- **Frontend (`client/`)**: React 19, Vite, React Router v7, Axios, Tailwind CSS, React Icons, React Hot Toast, Firebase
- **Backend (`server/`)**: Node.js, Express 5, MongoDB & Mongoose, JSON Web Token (`jsonwebtoken`), `bcryptjs`, Multer, Cloudinary, Nodemailer, Helmet, Morgan, CORS

---

## Project Structure

```text
YouTube-Clone/
├── client/                  # React + Vite frontend
│   ├── src/
│   │   ├── components/      # Navbar, Sidebar, VideoCard, Loader
│   │   ├── pages/           # Home, Shorts, Trending, Subscriptions, Library,
│   │   │                    # History, WatchLater, LikedVideos, Channel, Profile,
│   │   │                    # UploadVideo, VideoDetails, Search, Login, Signup, OTPVerification
│   │   ├── routes/          # Route guards
│   │   └── services/        # Axios API client & media URL helpers
│   └── package.json
└── server/                  # Express + MongoDB backend
    ├── src/
    │   ├── config/          # MongoDB, Cloudinary, Mailer, JWT config
    │   ├── middlewares/     # JWT auth & Multer upload middleware
    │   ├── modules/         # auth, user, video, comment, history modules
    │   ├── app.js           # Express app & route mounting
    │   └── server.js        # Server entry point
    └── package.json
```

---

## Prerequisites

- **Node.js** (v18+ recommended) and **npm**
- **MongoDB** running locally (e.g. `mongodb://127.0.0.1:27017/youtube_clone`) or a MongoDB Atlas connection string

---

## Environment Variables

### Backend (`server/.env`)
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/youtube_clone
JWT_SECRET=your_jwt_secret

# Optional: Cloudinary (falls back to local server/uploads if omitted/invalid)
CLOUDINARY_NAME=
CLOUDINARY_KEY=
CLOUDINARY_SECRET=

# Optional: Brevo SMTP for sending OTP emails (logs devOtp locally if omitted)
EMAIL_USER=
EMAIL_PASS=
MAIL_USER=
```

### Frontend (`client/.env`)
```env
VITE_API_URL=http://localhost:5000/api
```

---

## Running Locally (VS Code)

Open two integrated terminals in VS Code:

### 1. Start the Backend
```bash
cd server
npm install
npm run dev
```
The API server starts on `http://localhost:5000`.

### 2. Start the Frontend
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173/` in your browser.

---

## API Overview

| Module | Endpoints |
| :--- | :--- |
| **Auth** (`/api/auth`) | `POST /send-otp`, `POST /verify-otp`, `POST /signup`, `POST /login`, `POST /oauth`, `GET /profile` |
| **Videos** (`/api/video`) | `GET /`, `GET /my-videos`, `GET /search`, `GET /liked`, `GET /watch-later`, `PUT /watch-later/:id`, `GET /related/:id`, `GET /:id`, `POST /upload`, `PUT /like/:id`, `DELETE /:id` |
| **Users / Channels** (`/api/user`) | `GET /search`, `GET /channel/:id`, `PUT /subscribe/:id`, `GET /subscriptions`, `PUT /update-profile` |
| **Comments** (`/api/comment`) | `GET /:id`, `POST /:id` |
| **History** (`/api/history`) | `GET /`, `POST /:id` |
