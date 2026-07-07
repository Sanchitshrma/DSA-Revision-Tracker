# DSA Tracker Backend

Minimal Express + MongoDB API: email/password signup & login (hashed passwords, JWT),
plus per-user save/load of the tracker's data.

## 1. Get your Mongo connection string
In Atlas: Database → Cluster0 → **Connect** → **Drivers** → copy the connection string
(looks like `mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/`).

You'll also need, in Atlas:
- **Database Access** → add a database user (username + password) if you haven't.
- **Network Access** → add `0.0.0.0/0` (allow access from anywhere) so your deployed
  backend can connect. You can restrict this later once you know your host's IP range.

## 2. Deploy (using Render, free tier, ~5 minutes)
1. Push this `backend` folder to a new GitHub repo (or ask me and I'll walk you through it).
2. Go to https://render.com → sign up/log in → **New +** → **Web Service**.
3. Connect your GitHub repo.
4. Settings:
   - Build Command: `npm install`
   - Start Command: `npm start`
5. Add Environment Variables (Render dashboard → Environment):
   - `MONGODB_URI` = your Atlas connection string (with password filled in)
   - `JWT_SECRET` = any long random string (e.g. generate one at randomkeygen.com)
6. Deploy. Render will give you a URL like `https://dsa-tracker-backend.onrender.com`.

## 3. Test it
```
curl -X POST https://YOUR-URL/api/signup -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","password":"yourpassword"}'
```
You should get back `{ "token": "...", "email": "..." }`.

## 4. Send me the URL
Once deployed, send me the URL (e.g. `https://dsa-tracker-backend.onrender.com`) and I'll
wire the tracker app to call it for login/signup and data sync, with local storage kept
as an offline fallback.

Note: Render's free tier spins down after inactivity, so the first request after a while
can take ~30-50 seconds to wake up. That's normal — not a bug.
