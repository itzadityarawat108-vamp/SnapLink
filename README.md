# SnapLink

A clean, fast URL shortener web app built with **Node.js**, **Express 5**, **EJS**, and **MongoDB** featuring custom aliases, click analytics, QR codes, and light/dark mode.

## Features

- **User Authentication**: Sign up, log in, and log out with salted `scrypt` password hashing and MongoDB-backed sessions.
- **URL Shortening**: Shorten links with optional custom aliases and titles/labels (automatically normalizes URLs missing `https://`).
- **Public Redirects**: Anyone can visit `/url/:shortId` without logging in.
- **Click Analytics**: Total clicks, last clicked timestamp, and a 7-day activity bar chart per link.
- **QR Codes**: One-click QR code preview modal for every shortened link.
- **Modern UI**: Responsive dashboard, live search, sorting (Newest / Most clicks / Alias A–Z), copy-to-clipboard toasts, and light/dark mode toggle.

## Tech Stack

- Node.js & Express 5
- EJS templates
- MongoDB & Mongoose 9
- Vanilla HTML, CSS, and JavaScript

## Getting Started

1. Make sure **MongoDB** is running locally (default: `mongodb://127.0.0.1:27017/short-url`).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the server:
   ```bash
   npm start
   ```
   Or for development with auto-reload:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Environment Variables (Optional)

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3000` | Port for the HTTP server |
| `MONGO_URL` | `mongodb://127.0.0.1:27017/short-url` | MongoDB connection URI |
