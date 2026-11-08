# random ✳

> Say your day to a stranger. Link up randomly. Unfiltered advice, zero algorithm, real humans.

**random** is a serendipitous, editorial-grade social webapp where people share their day, get advice from strangers, and link up 1-on-1 in real-time. Built with a distinctive neo-editorial brutalist design, fluid web animations, full Google AdSense monetization, and a self-serve sponsor ad engine.

---

## 🌟 Key Features

### 1. The Wire (Reddit-Style Stranger Feed & Advice Forum)
- **Share Your Day**: Expressive composer with daily spark prompts, mood tags (`story`, `advice`, `vent`, `win`), and real-time word counting.
- **Stranger Comments & Advice**: Deep-dive comment threads giving genuine, empathetic feedback with live relative timestamps ("2 minutes ago", "3 hours ago", "2 days ago").
- **Support / Upvotes**: Community upvoting with tactile micro-physics and sound feedback.
- **Feed Filtering & Sorting**: Filter by tags (`advice`, `story`, `vent`, `win`) and sort by `freshest`, `top supported`, or `advice wanted`.

### 2. The Shuffle (1-on-1 Real-Time Stranger Encounters)
- **Serendipitous Matching**: Pair instantly with another visitor on the platform.
- **Residents on Duty**: Authentic, always-active resident strangers (Mara the baker, Jules the sound engineer, Tessa the hiker, Kojo the barista, Ivy the night nurse) ensure visitors are never left waiting.
- **Live Animated Chat Room**: Real-time message streaming, typing indicators, quick advice prompts, and sound effects.
- **Zero Memory & Ephemeral**: Matches and chats dissolve when ended—no history, no profiles, no tracking.

### 2b. Location-aware matching
- **Choose who you meet**: *close by* (within 100 km), *anyone*, or *far away* (1,500+ km apart). Both people's wishes must be satisfied by the distance between them before they are paired.
- **Share your location your way**: browser location, or pick a big city if you'd rather not (or can't) share GPS. Remove it any time.
- **Privacy first**: coordinates are rounded to ~1 km, are never sent to other users, and partners only see a rough distance ("within 5 km", "about 45 km away", "about 3,400 km away"). Residents have no location.
- **Honest fallback**: if nobody fitting is online, a resident picks up and the room says so.
- Tune the distances in `src/lib/geo.ts` (`NEAR_MAX_KM`, `FAR_MIN_KM`).
- PostgreSQL users: run `scripts/migrations/001_location_and_matching.sql` (or `npx drizzle-kit push`). The built-in local store needs nothing.

### 3. Monetization Engine (Google AdSense & House Ad Network)
- **Google AdSense Native Integration**:
  - Automatically loads and renders responsive Google AdSense units across four strategic high-CPM placements: Leaderboard, In-Feed cards, Sidebar boxes, and Shuffle Interstitials.
  - Generates `/ads.txt` automatically on the root domain for Google AdSense crawler verification and instant site approval.
  - Interactive AdSense Simulator & Quick-Config tool in the UI allowing the site owner to test AdSense units with 1 click.
- **House Ads & Direct Sponsor Marketplace**:
  - Dynamic weighted ad rotation ensuring no ad space is ever blank.
  - Track impressions, clicks, CTR, and estimated CPM earnings in real-time.
  - Self-serve advertiser listing form allowing sponsors to set custom CPMs, taglines, links, and brand colors.
  - Full campaign management: pause, resume, and delete campaigns.
- **The Money Table**: Dedicated publisher dashboard tracking total impressions, clicks, CTR, and estimated revenue.

### 4. Bespoke Neo-Editorial Design & Motion
- Neo-editorial brutalist aesthetics inspired by Are.na, Readcv, and vintage print.
- Framer Motion page transitions, letter-scrambling terminal effects, rolling 3D dice, and ambient ticker tapes.
- Tactile Web Audio synthesizer providing subtle, non-intrusive sound effects (with 1-click global mute toggle).

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) with your browser.

> **Note**: **random** is architected with a dual-mode database engine. It runs **instantly out-of-the-box with zero configuration** using an embedded, file-backed local database pre-seeded with rich community data. If you provide a `DATABASE_URL` in `.env`, it automatically connects to PostgreSQL.

### 3. Connect Google AdSense (To Get Paid)
1. Sign in to your [Google AdSense](https://adsense.google.com) account and add your site domain.
2. Google verifies your site automatically through the built-in `/ads.txt` route.
3. Add your Publisher ID and Slot ID to `.env`:
   ```env
   NEXT_PUBLIC_ADSENSE_CLIENT=ca-pub-XXXXXXXXXXXXXXXX
   NEXT_PUBLIC_ADSENSE_SLOT=XXXXXXXXXX
   ```
4. Rebuild the app:
   ```bash
   npm run build
   npm start
   ```
   All ad slots automatically flip to the Google AdSense network, and Google pays you directly to your bank account monthly!

