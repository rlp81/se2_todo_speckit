# API Reference

**Status:** current on `dev` after Feature 1.

API mount path is `/todo` (see `backend/server.js`).

## Endpoints

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| `GET` | `/todo/health` | No | Process health check |
| `POST` | `/todo/register` | No | Create a user and session |
| `POST` | `/todo/login` | No | Authenticate and return a session |
| `POST` | `/todo/logout` | Yes | Invalidate the current session |
| `GET` | `/todo/lists` | Yes | Lists owned by the caller (empty until Feature 2) |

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

## Conventions

- Flat JSON responses (no `{ success, data }` envelope).
- Errors: `{ "message": "..." }`.
- Authenticated routes: `Authorization: Bearer <token>`.
- Password hashes are never returned.
