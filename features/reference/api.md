# API Reference

**Status:** current on `dev` after Feature 5.

API mount path is `/todo` (see `backend/server.js`).

## Endpoints

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| `GET` | `/todo/health` | No | Process health check |
| `POST` | `/todo/register` | No | Create a user and session |
| `POST` | `/todo/login` | No | Authenticate and return a session |
| `POST` | `/todo/logout` | Yes | Invalidate the current session |
| `GET` | `/todo/lists` | Yes | Lists owned by the caller, alphabetical by name |
| `POST` | `/todo/lists` | Yes | Create a list owned by the caller |
| `PUT` | `/todo/lists/:listId` | Yes | Rename an owned list |
| `DELETE` | `/todo/lists/:listId` | Yes | Delete an owned list and its todos |
| `GET` | `/todo/lists/:listId/todos` | Yes | Todos in an owned list |
| `POST` | `/todo/lists/:listId/todos` | Yes | Add a todo to an owned list |
| `PUT` | `/todo/todos/:id` | Yes | Update an owned todo title, completed, and/or due date |
| `DELETE` | `/todo/todos/:id` | Yes | Delete an owned todo |
| `GET` | `/todo/users/:id` | Yes | The caller's own profile |
| `PUT` | `/todo/users/:id` | Yes | Update the caller's own profile |

### `POST /todo/register`

Request:

```json
{
  "fName": "Jane",
  "lName": "Doe",
  "email": "jdoe@example.com",
  "username": "jdoe",
  "password": "password123"
}
```

Success `201`:

```json
{
  "userId": 1,
  "username": "jdoe",
  "email": "jdoe@example.com",
  "fName": "Jane",
  "lName": "Doe",
  "role": "worker",
  "token": "<jwt>"
}
```

### `POST /todo/login`

Request: `{ "username": "jdoe", "password": "password123" }`

Success `200`: same payload shape as register.

### `POST /todo/logout`

Success `200`: `{ "message": "Signed out." }`

### List body

Create and rename: `{ "name": "Groceries" }`. A `userId` in the body is ignored.

List object: `id`, `name`, `userId`, `createdAt`, `updatedAt`.

Cross-user list access: `404` `{ "message": "List with id=<id> not found." }`.

Create todo: `{ "title": "Buy milk", "dueDate": "2026-07-15" }`. `dueDate` is optional; omit it or send `null` for no due date. `userId` in the body is ignored. New todos are `completed: false`.

Update todo accepts any combination of `title`, `completed`, and `dueDate`. `dueDate: null` clears the date. Omitting `dueDate` leaves the stored date unchanged. Invalid dates return `400` `{ "message": "Due date must be a valid date in YYYY-MM-DD format." }`.

Todo object: `id`, `listId`, `title`, `completed`, `dueDate`, `userId`, `createdAt`, `updatedAt`. `dueDate` is `YYYY-MM-DD` or `null`.

Todos are ordered incomplete first, then `createdAt` ascending.

Cross-user todo access: `404` `{ "message": "Todo with id=<id> not found." }`.

Profile update body: `fName`, `lName`, `email`, `username`, and optional `password`. Username is stored lowercase. Password is omitted to leave the current hash unchanged. The response never includes `password`.

Cross-user profile access: `404` `{ "message": "User with id=<id> not found." }`.

## Conventions

- Flat JSON responses (no `{ success, data }` envelope).
- Errors: `{ "message": "..." }`.
- Authenticated routes: `Authorization: Bearer <token>`.
- Password hashes are never returned.
