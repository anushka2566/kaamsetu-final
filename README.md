<<<<<<< HEAD
# 🚀 KaamSetu

**KaamSetu** is a modern platform that connects customers with skilled workers seamlessly.
Built as a **Progressive Web App (PWA)**, it delivers an app-like experience directly from the browser — no Play Store required.

---

## 🌐 Live Demo

👉 https://your-deployed-link.vercel.app

---

## ✨ Features

* 🔍 Find skilled workers easily
* 👷 Worker profiles with skills, experience & location
* 📱 Installable as a mobile app (PWA)
* ⚡ Fast and responsive UI
* 🔒 Secure data handling with Supabase
* 🌍 Works across devices (mobile + desktop)
* 📴 Offline support (basic caching)

---

## 📱 PWA Capabilities

* Install on mobile via **"Add to Home Screen"**
* App-like experience (no browser UI)
* Fast loading with service workers
* Works even with limited/no internet

---

## 🛠️ Tech Stack

* **Frontend:** React + Vite
* **Backend / DB:** Supabase
* **Deployment:** Vercel
* **PWA:** Service Workers + Web Manifest

---

## 📂 Project Structure

```
KaamSetu/
│── public/
│   ├── manifest.json
│   ├── sw.js
│   ├── icon-192x192.png
│   ├── icon-512x512.png
│
│── src/
│   ├── components/
│   ├── pages/
│   ├── main.tsx
│
│── package.json
│── README.md
```

---

## ⚙️ Installation (Local Setup)

```bash
git clone https://github.com/anushka2566/KaamSetu.git
cd KaamSetu
npm install
npm run dev
```

---

## 🚀 Deployment

This project is deployed using **Vercel**.

```bash
npm run build
```

Then connect your GitHub repository to Vercel for instant deployment.

---

## 🧠 What I Learned

* Building a full-stack application using Supabase
* Converting a website into a **Progressive Web App (PWA)**
* Implementing service workers and caching
* Deploying real-world applications

---

## 📌 Future Improvements

* 🔔 Push notifications
* 💬 Real-time chat between users
* ⭐ Ratings & reviews system
* 📍 Location-based filtering
* 📊 Admin dashboard

---

## 🤝 Contributing

Contributions are welcome!
Feel free to fork the repo and submit a pull request.

---

## 📧 Contact

👩‍💻 **Anushka**
GitHub: https://github.com/anushka2566

---

## ⭐ Show Your Support

If you like this project, give it a ⭐ — it motivates me to build more!

---

> Built with ❤️ and a builder mindset 🚀

=======
# KaamSetu - Connect with Local Workers

KaamSetu connects you with trusted local workers — plumbers, electricians, cleaners, carpenters and more.

## Run Locally

The only requirement is **Node.js** (v18+) — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

```sh
# 1. Clone the repository
git clone <YOUR_GIT_URL>
cd <YOUR_PROJECT_NAME>

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

Open **http://localhost:8080** in your browser. That's it — no additional setup needed!

The app connects to the cloud backend automatically using the included `.env` configuration. All data (users, messages, job requests) is stored in the cloud and shared between local and deployed versions.

## Install as Mobile App (PWA)

- Open the app in Chrome on your phone
- Tap the **"Install App"** button on the landing page (or use browser menu → "Add to Home Screen")
- The app works like a native mobile app with offline support

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui
- **Backend**: Lovable Cloud (Supabase) — database, auth, storage, edge functions
- **PWA**: Service worker for offline support, installable on mobile

## Deploy

### Lovable
Open [Lovable](https://lovable.dev/projects/15bb952c-1d81-4546-a76e-0c8e32e7bab8) → Share → Publish

### Vercel / Netlify
1. Connect your GitHub repo
2. Build command: `npm run build`
3. Output directory: `dist`
4. No environment variables needed — they're baked into the build from `.env`

## Features

- 👷 **Worker profiles** with multi-skill selection, gallery, and availability status
- 🔍 **Customer dashboard** to find and hire workers by skill/location
- 💬 **Real-time messaging** between workers and customers
- 📋 **Job request management** with accept/reject/complete/rate flow
- 📞 **Direct calling** via phone links
- 🌐 **Multi-language** support (English, Hindi, Telugu)
- 🤖 **AI Work Assistant** for guidance
- 🔒 **Secure auth** with role-based access
- 📱 **Mobile-first PWA** — installable, works offline
>>>>>>> f8d493d (Make local dev work seamless)
