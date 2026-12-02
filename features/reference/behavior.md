# Behavior & Rules Reference

**Living snapshot** of product rules currently in force on `dev`.

| Rule | Enforcement | Provenance |
|------|-------------|------------|
| Sign-in uses username and password, not email | `POST /todo/login` requires `username` and `password` | Feature 1 FR-001 |
| Registration collects first name, last name, email, username, and password | Register form and `POST /todo/register` | Feature 1 FR-002 |
| Passwords are bcrypt hashes with 10 salt rounds and are never returned | `auth.controller.js`; User `defaultScope` excludes `password` | Feature 1 FR-003 |
| Sessions are a JWT plus a `sessions` row; the client sends `Authorization: Bearer <token>` | `authenticate` middleware | Feature 1 FR-004 |
| Session lifetime is 24 hours | JWT `expiresIn: 86400` and `expirationDate` | Feature 1 FR-005 |
| Login reuses a non-expired session for the same user | `issueSession` | Feature 1 FR-006 |
| New users receive role `worker` | User model default and register create | Feature 1 FR-007 |
| Authenticated requests resolve `req.user.id` from the session token | `authenticate` | Feature 1 FR-008 |
| Email must match `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`; invalid format message is "Enter a valid email address." | Shared `emailRules` and register controller | Feature 1 FR-009 |
| Usernames are stored and compared as `trim().toLowerCase()` | Register and login controllers | Feature 1 data model |
| Duplicate username → `400` "Username is already taken." | Register controller | Feature 1 edge cases |
| Duplicate email → `400` "Email is already registered." | Register controller | Feature 1 edge cases |
| Invalid login → `401` "Invalid username or password." | Login controller | Feature 1 edge cases |
| Missing or expired token → `401` "Unauthorized!"; the client clears `localStorage` key `user` and redirects to login | `authenticate` and axios interceptor | Feature 1 edge cases |
| Password shorter than 8 characters is rejected | Register form and controller | Feature 1 US-1.1 |
| Protected routes require a `user.token` in `localStorage`; login and register redirect home when a session exists | `router.beforeEach` | Feature 1 US-1.3, US-1.5 |
| Feature 1 home is a welcome placeholder with a Sign out button and no menu bar | Replaced in Feature 2 by the lists dashboard and `MenuBar` | Feature 1 screens, Feature 2 screens |
| Lists belong to one user and every read, update, and delete filters on `userId` | `getAccessibleListOrNull` and list queries | Feature 2 FR-002, FR-003 |
| Create sets `userId` from the session and ignores a body `userId` | `list.controller.js` create | Feature 2 FR-004 |
| List names are trimmed; empty names are rejected; names over 100 characters are rejected | List controller and dashboard form | Feature 2 FR-005 |
| Lists are returned alphabetically by name | `order: [["name", "ASC"]]` | Feature 2 FR-006 |
| The dashboard is one lists view with add, rename, and delete dialogs | `Dashboard.vue` | Feature 2 FR-007 |
| Another user's list returns `404`, not `403` | List controller | Feature 2 ownership |
| `MenuBar` shows the signed-in name and Sign out, and is hidden on login and register | `App.vue`, `MenuBar.vue` | Feature 2 screens |
| A todo belongs to one list and one user; create checks the parent list | `getAccessibleListOrNull` and todo create | Feature 3 FR-002, FR-004, FR-005 |
| Todo titles are trimmed; empty titles are rejected | Todo controller and add-item form | Feature 3 FR-006 |
| New todos start incomplete | `completed: false` on create | Feature 3 FR-007 |
| Deleting a list deletes its todos | List `hasMany` Todo `onDelete: CASCADE` | Feature 3 FR-008 |
| Todos sort incomplete first, then oldest first | `order` on the todo query | Feature 3 FR-009 |
| Items open from a list row in a dialog; add, edit, and delete use nested dialogs | `Dashboard.vue` | Feature 3 FR-010 |
| Another user's todo returns `404`, not `403` | Todo controller | Feature 3 ownership |
| A user can read and update only their own profile | `getAccessibleUserOrNull` | Feature 4 FR-002, FR-003 |
| Profile text is trimmed; username is stored lowercase; optional password is hashed when present | User controller | Feature 4 FR-004, FR-005, FR-006 |
| Profile responses omit the password hash | User default scope | Feature 4 FR-007 |
| A successful profile save refreshes `localStorage` `user` and dispatches `user-logged-in` | `MenuBar.vue` | Feature 4 FR-008 |
| Edit Profile uses shared `emailRules` | `validation.js` | Feature 4 FR-009 |
| Log out lives in the profile menu; the menu bar has no Sign out button | `MenuBar.vue` | Feature 4 US-4.3, US-4.4 |
| Due date is optional; `null` means no due date | Todo create and update | Feature 5 FR-002 |
| Due dates are calendar dates stored as `DATEONLY` and returned as `YYYY-MM-DD` | Todo model and `serializeTodo` | Feature 5 FR-003 |
| An invalid due date returns 400 with "Due date must be a valid date in YYYY-MM-DD format." | `parseDueDate` | Feature 5 FR-004 |
| `dueDate: null` on update clears the date; omitting `dueDate` leaves it unchanged | Todo update | Feature 5 FR-005, FR-006 |
| Incomplete todos with a due date before today use overdue styling in the browser | `isTodoOverdue` on the items dialog | Feature 5 FR-008 |
