# 🛠️ FixRadar

FixRadar is a modern bug & issue tracking platform built with a **Next.js** frontend and a **Node.js/Express** backend, powered by **Supabase** for authentication and data storage.

---

## 📁 Project Structure

```
FixRadar/
├── frontend/        # Next.js frontend app
├── backend/         # Node.js/Express REST API
└── supabase/        # Supabase migrations and configs
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js >= 18
- npm or yarn
- A [Supabase](https://supabase.com) project

---

### Backend Setup

```bash
cd backend
cp .env.example .env   # Fill in your Supabase credentials
npm install
npm run dev
```

The backend runs on `http://localhost:3001` by default.

---

### Frontend Setup

```bash
cd frontend
cp .env.local.example .env.local   # Fill in your Supabase credentials
npm install
npm run dev
```

The frontend runs on `http://localhost:3000` by default.

---

## 🔧 Environment Variables

### Backend (`backend/.env`)

| Variable | Description |
|---|---|
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_SERVICE_KEY` | Supabase service role key |
| `PORT` | Port for the Express server |

### Frontend (`frontend/.env.local`)

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon/public key |
| `NEXT_PUBLIC_API_URL` | URL of the backend API |

---

## 🛡️ Authentication

FixRadar uses **Supabase Auth** for secure email/password authentication. Each user's data is scoped to their account, ensuring full data isolation across teams.

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/my-feature`)
3. Commit your changes (`git commit -m 'Add my feature'`)
4. Push to the branch (`git push origin feature/my-feature`)
5. Open a Pull Request

---

## 📄 License

This project is private and proprietary.
