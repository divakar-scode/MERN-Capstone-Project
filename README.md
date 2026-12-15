# AI-Powered Learning Management System

A portfolio-grade MERN LMS for Student, Instructor, and Admin workflows.

## Features

- JWT authentication with bcrypt password hashing
- Backend role-based authorization
- Published course browsing and course details
- Instructor course creation and publishing
- Student enrollment and lesson progress
- Quiz attempts and AI study chat
- Admin user roles, status, and platform statistics
- MongoDB Atlas, Cloudinary, Vercel, Render, and AI-provider-ready configuration

## Project structure

```text
ai-lms/
  client/   React + Vite frontend
  server/   Express + Mongoose backend
```

## Local setup

1. Install dependencies:

```powershell
npm install
npm install --prefix client
npm install --prefix server
npm install concurrently
```

2. Copy `.env.example` to `server/.env` and set `MONGODB_URI`, `JWT_SECRET`, and optional integration keys.

3. Start MongoDB locally or use MongoDB Atlas.

4. Run the application:

```powershell
npm run dev
```

The client uses `http://localhost:5173` and the API uses `http://localhost:5000/api`.

## API

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/courses`
- `GET /api/courses/:id`
- `POST /api/courses`
- `PUT /api/courses/:id`
- `DELETE /api/courses/:id`
- `POST /api/enrollments`
- `GET /api/enrollments/my`
- `PUT /api/progress/:courseId`
- `POST /api/quizzes/:id/attempt`
- `POST /api/ai/chat`
- `GET /api/admin/users`
- `PUT /api/admin/users/:id`
- `GET /api/admin/stats`
- `POST /api/courses/:id/modules`
- `POST /api/courses/:id/modules/:moduleId/lessons`
- `POST /api/courses/:id/uploads`
- `GET /api/instructor/enrollments/:courseId`
- `POST /api/courses/:id/quizzes`
- `GET /api/quizzes/:id/attempts`
- `POST /api/certificates/:courseId`
- `GET /api/certificates/my`
- `GET /api/ai/history`
- `GET /api/categories`
- `POST /api/admin/categories`
- `DELETE /api/admin/categories/:id`

## Deployment

- Deploy `client` to Vercel. Set `VITE_API_URL=https://<render-service>/api`.
- Deploy `server` to Render as a Node web service. Set all server variables from `.env.example`.
- Set MongoDB Atlas network access and database credentials.
- Set `CLIENT_URL` to the deployed Vercel origin for CORS.
- Add Cloudinary credentials only in backend environment variables.
- Add the AI provider key only in backend environment variables.
- For OpenAI-compatible chat completions, optionally set `AI_API_URL` and `AI_MODEL`. The backend sends only course title, description, and lesson titles as controlled context.
