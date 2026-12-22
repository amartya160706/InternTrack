# InternTrack

InternTrack is an internship application management system. This repository contains a React/Vite client and an Express/Mongoose API.

## Requirements

- Node.js 20 or later
- npm
- MongoDB (local or hosted)

## Setup

1. Copy `.env.example` to `server/.env` and set a private `JWT_SECRET` and a valid `MONGODB_URI`.
2. In `server/`, run `npm install` and then `npm run dev`.
3. In `client/`, run `npm install` and then `npm run dev`.
4. Open the URL printed by Vite. The API health endpoint is `http://localhost:5000/api/health`.

The root scripts run both workspaces: `npm install`, `npm run dev`, `npm run build`, and `npm test`.

## Project layout

- `client/`: React application, Vite configuration, and frontend tests.
- `server/`: Express API, MongoDB connection, middleware, and backend tests.
- `docs/`: project documentation.

Authentication and application CRUD are intentionally not included in this foundation stage.
