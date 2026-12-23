# TaskFlow — Task Management Application

A responsive full-stack task manager built with HTML, CSS, vanilla JavaScript, Node.js, Express and MongoDB.

## Features

- User registration and login with password hashing (bcrypt) and JWT authentication.
- Protected task API; users can only access their own tasks.
- Create, view, update and delete tasks.
- Task status: To do, In progress and Completed.
- Priority, optional due date, search and sorting.
- Dashboard counts and responsive desktop/mobile layout.
- Input validation and helpful error messages.

## Requirements

- Node.js 18 or newer
- MongoDB local installation or a MongoDB Atlas database

## Run locally

1. Extract the ZIP and open the `taskflow` folder in VS Code.
2. Open a terminal in that folder.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Create a `.env` file by copying `.env.example`.
   - Windows PowerShell: `Copy-Item .env.example .env`
   - macOS/Linux: `cp .env.example .env`
5. Edit `.env` and set:
   - `MONGODB_URI` to your local MongoDB URL or Atlas connection string.
   - `JWT_SECRET` to a long, private random value. Do not share or commit it.
6. Start the server:

   ```bash
   npm run dev
   ```

   Or use `npm start` for normal start-up.
7. Open **http://localhost:5000** in your browser and create an account.

## MongoDB Atlas note

Create a database user and allow your current IP address in Atlas Network Access. Copy the Node.js connection string into `MONGODB_URI` and replace the password placeholder. Keep `.env` private.

## API endpoints

All task endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Sign in |
| GET | `/api/auth/me` | Get signed-in user |
| GET | `/api/tasks` | List current user's tasks |
| POST | `/api/tasks` | Create a task |
| PATCH | `/api/tasks/:id` | Update a task |
| DELETE | `/api/tasks/:id` | Delete a task |
| GET | `/api/health` | Server health check |

### Example task body

```json
{
  "title": "Complete project documentation",
  "description": "Write the introduction and testing sections.",
  "status": "inprogress",
  "priority": "high",
  "dueDate": "2026-12-30"
}
```

## Project structure

```text
taskflow/
├── public/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── src/
│   ├── middleware/auth.js
│   ├── models/Task.js
│   ├── models/User.js
│   └── routes/
│       ├── auth.js
│       └── tasks.js
├── .env.example
├── .gitignore
├── package.json
├── README.md
└── server.js
```

## Security and scope

Passwords are hashed before storage. JWTs are signed with the server-side secret. Task queries are scoped to the authenticated user. This is a learning project: before production deployment, add rate limiting, stricter security headers, automated tests, monitoring, and a managed secret configuration. The optional WebSocket real-time feature is not included; task changes appear after each successful API request and refresh.
