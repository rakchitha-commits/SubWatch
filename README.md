# SubWatch - Subscription Cost Forecaster

Full-stack application to track recurring subscriptions, monitor expenses, manage renewal dates, forecast future costs, and chat with an AI spending assistant.

## Architecture

- **frontend/** — React 18 + Vite, React Router, Axios, Recharts, Lucide Icons (port `5173`)
- **backend/** — Node.js, Express, Mongoose (MongoDB), JWT, OpenAI SDK (port `5000`)
- **forecasting-service/** — Java 17, Spring Boot 3.3, Maven stateless cost engine (port `8081`)

## Prerequisites

- Node.js 18+ & npm
- MongoDB (local instance or MongoDB Atlas URI)
- Java 17+ & Maven 3.8+
- Optional: OpenAI API key for ChatGPT-powered responses (falls back to local intent engine when unset)

## Setup & Run

### 1. Java Forecasting Service (port 8081)
```bash
cd forecasting-service
mvn spring-boot:run
```

### 2. Node.js Backend (port 5000)
```bash
cd backend
cp .env.example .env
# Edit .env with your MongoDB URI, JWT_SECRET, and optional OPENAI_API_KEY
npm install
npm start
```

### 3. React Frontend (port 5173)
```bash
cd frontend
npm install
npm run dev
```

## API Overview

- **Backend Health:** `GET /api/health`
- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/auth/profile`
- **Subscriptions:** `GET/POST /api/subscriptions`, `GET/PUT/DELETE /api/subscriptions/:id`, `PATCH /api/subscriptions/:id/status`
- **Analytics:** `GET /api/analytics/dashboard`, `GET /api/analytics/overview`
- **Forecast (proxied to Java):** `GET /api/forecast/summary`, `GET /api/forecast/predict/:months`
- **Chatbot:** `POST /api/chatbot` (rate-limited to 20 req/min per user)
- **Java Service:** `GET /api/forecast/health`, `POST /api/forecast/monthly`, `/yearly`, `/predict/{months}`, `/category`, `/summary`
