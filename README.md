# Finance Dashboard Backend

A RESTful API backend for a finance dashboard system with role-based access control, financial record management, and summary analytics.

---

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: SQLite (via better-sqlite3)
- **Auth**: JWT (jsonwebtoken) + bcryptjs
- **Validation**: express-validator

---

## Project Structure

```
finance-backend/
├── src/
│   ├── config/
│   │   └── database.js          # DB connection and schema initialization
│   ├── controllers/
│   │   ├── auth.controller.js   # Login, register, me
│   │   ├── user.controller.js   # User CRUD
│   │   ├── record.controller.js # Financial record CRUD
│   │   └── dashboard.controller.js # Summary and trend APIs
│   ├── middleware/
│   │   ├── auth.js              # JWT authentication + role authorization
│   │   ├── validate.js          # express-validator error formatter
│   │   └── errorHandler.js      # Global error and 404 handler
│   ├── models/
│   │   ├── user.model.js        # User DB queries
│   │   └── record.model.js      # Financial record DB queries and aggregations
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── user.routes.js
│   │   ├── record.routes.js
│   │   └── dashboard.routes.js
│   ├── services/
│   │   └── auth.service.js      # Register and login business logic
│   ├── app.js                   # Express app setup
│   └── server.js                # Entry point
├── .env.example
├── .gitignore
└── package.json
```

---

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` if needed. Defaults work out of the box for local development.

### 3. Start the server

```bash
npm start
```

For development with auto-reload:

```bash
npm run dev
```

The server starts on `http://localhost:3000` by default.

On first run, the database is created automatically with a default admin account:

- **Email**: admin@finance.com
- **Password**: admin123

---

## Roles and Permissions

| Action                        | Viewer | Analyst | Admin |
|-------------------------------|--------|---------|-------|
| Login / register              | Yes    | Yes     | Yes   |
| View financial records        | Yes    | Yes     | Yes   |
| Create / update / delete records | No  | No      | Yes   |
| View dashboard summary        | No     | Yes     | Yes   |
| View weekly trends            | No     | Yes     | Yes   |
| Manage users                  | No     | No      | Yes   |

---

## API Reference

All protected routes require the header:

```
Authorization: Bearer <token>
```

---

### Auth

#### POST /api/auth/register
Register a new user. Role defaults to `viewer`.

**Body**
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "secret123",
  "role": "analyst"
}
```

**Response 201**
```json
{
  "message": "User registered successfully",
  "user": { "id": 2, "name": "Jane Doe", "email": "jane@example.com", "role": "analyst" }
}
```

---

#### POST /api/auth/login

**Body**
```json
{
  "email": "admin@finance.com",
  "password": "admin123"
}
```

**Response 200**
```json
{
  "token": "<jwt_token>",
  "user": { "id": 1, "name": "System Admin", "email": "admin@finance.com", "role": "admin" }
}
```

---

#### GET /api/auth/me
Returns the currently authenticated user. Requires auth.

---

### Users (Admin only)

#### GET /api/users
List all users with optional filters.

**Query params**: `page`, `limit`, `role`, `status`

---

#### GET /api/users/:id
Get a single user by ID.

---

#### POST /api/users
Create a new user.

**Body**: Same as register but `role` is required.

---

#### PATCH /api/users/:id
Update user fields. All fields are optional.

**Body**
```json
{
  "name": "Updated Name",
  "role": "analyst",
  "status": "inactive"
}
```

---

#### PATCH /api/users/:id/deactivate
Deactivate a user. Cannot deactivate your own account.

---

### Financial Records

#### GET /api/records
List records. Accessible by all roles.

**Query params**:
- `page` (default: 1)
- `limit` (default: 20, max: 100)
- `type` — `income` or `expense`
- `category` — exact match
- `startDate` — ISO date (YYYY-MM-DD)
- `endDate` — ISO date (YYYY-MM-DD)
- `search` — searches category and notes

**Response 200**
```json
{
  "records": [...],
  "total": 45,
  "page": 1,
  "limit": 20
}
```

---

#### GET /api/records/:id
Get a single record.

---

#### POST /api/records
Create a record. Admin only.

**Body**
```json
{
  "amount": 1500.00,
  "type": "income",
  "category": "Salary",
  "date": "2024-03-01",
  "notes": "March salary"
}
```

---

#### PATCH /api/records/:id
Update a record. Admin only. All fields optional.

---

#### DELETE /api/records/:id
Soft delete a record. Admin only. The record is not physically removed from the database; `deleted_at` is set.

---

### Dashboard (Analyst and Admin)

#### GET /api/dashboard/summary
Returns aggregated financial data.

**Query params**: `startDate`, `endDate` (optional, ISO dates)

**Response 200**
```json
{
  "total_income": 50000,
  "total_expenses": 32000,
  "net_balance": 18000,
  "total_records": 120,
  "by_category": [
    { "category": "Salary", "type": "income", "total": 45000, "count": 3 }
  ],
  "monthly_trends": [
    { "month": "2024-03", "income": 15000, "expenses": 9000 }
  ],
  "recent_activity": [...]
}
```

---

#### GET /api/dashboard/trends/weekly
Returns income and expense totals grouped by week for the last 12 weeks.

**Response 200**
```json
{
  "weekly_trends": [
    { "week": "2024-W10", "income": 5000, "expenses": 3000 }
  ]
}
```

---

### Health Check

#### GET /health
Returns server status. No auth required.

```json
{ "status": "ok", "timestamp": "2024-03-01T10:00:00.000Z" }
```

---

## Error Responses

All errors follow this format:

```json
{ "error": "Human readable message" }
```

Validation errors include field-level details:

```json
{
  "error": "Validation failed",
  "details": [
    { "field": "amount", "message": "Amount must be a positive number" }
  ]
}
```

| Status | Meaning                          |
|--------|----------------------------------|
| 400    | Bad request / invalid operation  |
| 401    | Not authenticated                |
| 403    | Forbidden (wrong role / inactive)|
| 404    | Resource not found               |
| 409    | Conflict (duplicate email)       |
| 422    | Validation failed                |
| 500    | Internal server error            |

---

## Assumptions and Design Decisions

- **Soft deletes**: Financial records are never permanently deleted. A `deleted_at` timestamp is set instead, preserving audit history.
- **SQLite**: Used for simplicity and zero-config setup. The schema and query logic are standard SQL and can be migrated to PostgreSQL or MySQL with minimal changes.
- **Roles are flat**: The system uses three roles (viewer, analyst, admin) without inheritance. Each route explicitly declares which roles are permitted.
- **Password field excluded from responses**: The `password` column is never returned from any user-facing query.
- **Default admin seeding**: On first run, a default admin account is created only if no admin exists. This is for convenience and should be changed immediately in any real environment.
- **Limit cap**: Record listing is capped at 100 per page to prevent unbounded queries.
- **Monthly trends**: The summary endpoint returns up to 12 months of monthly trend data ordered most recent first.
