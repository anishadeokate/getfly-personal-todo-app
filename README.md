# Personal To-Do App

A full-stack personal to-do app built with React, Node.js, Express, and MongoDB for the GetFly Technologies React.js internship assignment.

## Features

- User registration, login, logout, profile updates and password changes
- Create, view, edit and delete personal tasks
- Title, description, priority and due date/time for every task
- Pending, completed, overdue and upcoming task views
- Search and priority/status filtering
- Complete and reopen tasks
- JWT authentication and backend owner checks that prevent cross-user task access

## Tech Stack

- Frontend: React.js, Vite
- Backend: Node.js, Express.js
- Database: MongoDB with Mongoose
- Authentication: JSON Web Tokens and bcrypt

## Project Structure

```text
client/                 React frontend
  src/
    App.jsx             Application screens and API integration
    App.css             Responsive application styles
server/
  src/
    index.js            Express server entry point
    middleware/auth.js  JWT authentication middleware
    models/             User and Task Mongoose models
    routes/             Authentication and task routes
```

## Prerequisites

- Node.js 18 or newer
- npm
- MongoDB running locally or a MongoDB Atlas connection string

## Installation

From the project root:

```bash
npm install
npm install --prefix client
npm install --prefix server
```

## Environment Configuration

Create `server/.env` using `server/.env.example`:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/getfly-todo
JWT_SECRET=replace_with_a_long_random_string
CLIENT_URL=http://localhost:5173
```

Do not commit real secrets. The frontend optionally accepts `VITE_API_URL` through `client/.env`; the default is `http://localhost:5000/api`.

## Run Locally

Install the root development tool first:

```bash
npm install
npm run dev
```

Or run the applications separately:

```bash
npm run dev --prefix server
npm run dev --prefix client
```

Open `http://localhost:5173`.

## Privacy and Authorization

Every task stores an `owner` MongoDB ObjectId referencing the user who created it. Protected task routes require a valid JWT, and every task read, update, completion and delete operation uses both the task ID and `req.user._id`:

```js
Task.findOne({ _id: req.params.id, owner: req.user._id })
```

This server-side check means that changing or guessing a task ID does not expose or alter another user's task.

## API Overview

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `PATCH /api/auth/profile`
- `PATCH /api/auth/password`
- `GET /api/tasks`
- `POST /api/tasks`
- `GET /api/tasks/:id`
- `PATCH /api/tasks/:id`
- `DELETE /api/tasks/:id`
