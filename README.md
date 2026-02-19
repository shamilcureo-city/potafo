# Potafo

**Malayalam-first AI phone ordering platform for Kerala restaurants.**

Never miss an order. AI answers phone calls in Malayalam, takes food orders conversationally, and pushes them to your dashboard and WhatsApp.

## Architecture

```
Customer Call → Exotel → Voice Engine (STT → LLM → TTS) → Order Created
                                                            ├→ Dashboard (React)
                                                            └→ WhatsApp Alert
```

## Tech Stack

- **Backend:** Node.js + Express + TypeScript
- **Frontend:** React + TypeScript + Vite + Tailwind CSS
- **Database:** PostgreSQL + Prisma ORM
- **Voice AI:** Google Cloud Speech (Malayalam STT/TTS) + Claude API (conversation)
- **Telephony:** Exotel (cloud telephony, virtual numbers)
- **Messaging:** Meta WhatsApp Business API
- **Monorepo:** npm workspaces + Turborepo

## Project Structure

```
potafo/
├── apps/
│   ├── api/          # Backend API
│   └── dashboard/    # React dashboard
├── packages/
│   └── shared/       # Shared types & validation
├── docker-compose.yml
└── turbo.json
```

## Getting Started

### Prerequisites

- Node.js >= 20
- Docker (for PostgreSQL + Redis)

### Setup

```bash
# Install dependencies
npm install

# Start databases
docker compose up -d

# Copy env file
cp apps/api/.env.example apps/api/.env
# Edit apps/api/.env with your credentials

# Run database migrations
npm run db:migrate

# Seed demo data
npm run db:seed

# Start development servers
npm run dev
```

### Accessing

- **API:** http://localhost:3001
- **Dashboard:** http://localhost:5173
- **Demo login:** admin@potafo.com / admin123456

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | /api/auth/login | Login |
| GET | /api/auth/me | Current user |
| GET | /api/restaurants/:id | Get restaurant with menu |
| GET | /api/restaurants/:id/menu | Get menu |
| GET | /api/restaurants/:id/orders | List orders |
| GET | /api/restaurants/:id/orders/live | Live order feed (SSE) |
| PATCH | /api/orders/:id/status | Update order status |
| GET | /api/restaurants/:id/calls | Call log |
| POST | /api/webhooks/exotel/incoming | Exotel webhook |
| POST | /api/webhooks/whatsapp | WhatsApp webhook |

## License

Proprietary - Potafo
