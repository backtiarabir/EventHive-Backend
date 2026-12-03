# EventHive — Event & Ticket Booking Platform API

EventHive is a scalable, modular RESTful backend API for managing community events, role-based event organization, and transactional ticket bookings with seat-count inventory control. Built with **Node.js**, **Express 5**, **TypeScript (`strict: true`)**, and **PostgreSQL (NeonDB)** using native parameterized SQL (`pg.Pool`)—with zero ORM.

---

## Submission & Deployment Links

- **Live Deployment URL:** https://event-hive-backend-3exe.vercel.app
- **GitHub Repository:** https://github.com/backtiarabir/EventHive-Backend
- **Technical Interview Video:** [REPLACE_WITH_YOUR_GOOGLE_DRIVE_OR_YOUTUBE_UNLISTED_LINK]

---

## Technology Stack & Architecture

- **Runtime & Language:** Node.js (LTS), TypeScript (`strict: true`)
- **Web Framework:** Express 5.x
- **Database:** PostgreSQL (NeonDB) via native `pg` (`Pool`) with parameterized queries (`$1, $2`)
- **Authentication & Security:** `bcrypt` password hashing, `jsonwebtoken` (JWT Auth & RBAC), `zod` request validation
- **Concurrency & Data Integrity:** PostgreSQL ACID transactions (`BEGIN` / `COMMIT` / `ROLLBACK`) with `SELECT ... FOR UPDATE` row locking and database-level `CHECK`, `UNIQUE`, `NOT NULL`, and `FOREIGN KEY` constraints
- **Build & Serverless Deployment:** `tsup` single-file ESM bundle deployed on Vercel (`@vercel/node`)
- **Architecture Pattern:** Feature-based modular layered architecture (`Route → Controller → Service → Repository`), where only the Repository layer executes SQL queries

### Project Structure

```text
├── README.md
├── schema.sql
├── package.json
├── tsconfig.json
├── tsup.config.ts
├── vercel.json
├── .env.example
└── src/
    ├── app.ts
    ├── server.ts
    ├── config/
    │   ├── db.ts
    │   └── env.ts
    ├── middleware/
    │   ├── auth.middleware.ts
    │   └── error.middleware.ts
    ├── types/
    │   └── express.d.ts
    ├── utils/
    │   ├── AppError.ts
    │   └── sendResponse.ts
    └── modules/
        ├── auth/
        │   ├── auth.controller.ts
        │   ├── auth.repository.ts
        │   ├── auth.route.ts
        │   ├── auth.service.ts
        │   └── auth.validation.ts
        ├── event/
        │   ├── event.controller.ts
        │   ├── event.repository.ts
        │   ├── event.route.ts
        │   ├── event.service.ts
        │   └── event.validation.ts
        └── booking/
            ├── booking.controller.ts
            ├── booking.repository.ts
            ├── booking.route.ts
            ├── booking.service.ts
            └── booking.validation.ts
```

---

## Local Setup & Installation

### 1. Clone the Repository & Install Dependencies

```bash
git clone [https://github.com/backtiarabir/EventHive-Backend.git](https://github.com/backtiarabir/EventHive-Backend.git)
cd EventHive-Backend
npm install
```

### 2. Configure Environment Variables (`.env.example`)

Copy `.env.example` to `.env` in the root directory and fill in your credentials:

```env
PORT=3000
DATABASE_URL=postgresql://username:password@your-neon-host.aws.neon.tech/neondb?sslmode=require
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=7d
```

### 3. Initialize the Database Schema

Run `schema.sql` against your PostgreSQL / NeonDB instance to create the `users`, `events`, and `bookings` tables with all relational constraints:

```bash
psql "$DATABASE_URL" -f schema.sql
```

### 4. Start the Application

```bash
# Development mode (hot reload with tsx)
npm run dev

# Build production single-file bundle (tsup -> dist/server.js)
npm run build

# Start production server
npm start
```

---

## API Overview & Conventions

- **Production Base URL:** `https://event-hive-backend-3exe.vercel.app/api/v1`
- **Local Base URL:** `http://localhost:3000/api/v1`
- **Authentication Header:** Protected endpoints accept both formats:
  - `Authorization: Bearer <JWT_TOKEN>`
  - `Authorization: <JWT_TOKEN>`
- **JWT Payload:** `{ "id": <user_id>, "role": "attendee" | "organizer" }`

### Standard Response Formats

**Success Response:**
```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

**Error Response:**
```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [
    {
      "field": "tickets_booked",
      "message": "Must be at least 1"
    }
  ]
}
```

### HTTP Status Codes Reference

| Status Code | Usage |
| :--- | :--- |
| `200 OK` | Successful `GET`, `PATCH`, or `DELETE` request |
| `201 Created` | Successful `POST` request creating a new resource |
| `400 Bad Request` | Validation error, invalid ID, empty `PATCH` body, past event, insufficient seats, `total_seats < sold`, or deleting an event with confirmed bookings |
| `401 Unauthorized` | Missing, malformed, invalid, or expired JWT token; invalid login credentials |
| `403 Forbidden` | Valid token with insufficient role permissions, modifying another user's resource, or an organizer booking their own event |
| `404 Not Found` | Requested resource (`event`, `booking`, or `user`) does not exist |
| `409 Conflict` | Duplicate email on signup or cancelling an already cancelled booking |
| `500 Internal Server Error` | Unexpected server or database failure (no stack traces or raw SQL errors exposed) |

---

## Complete API Documentation

### Health Check

#### `GET /`
- **Access:** Public
- **Response (`200 OK`):**
```json
{
  "success": true,
  "message": "EventHive API is running smoothly!"
}
```

---

### 1. Authentication Module

#### 1.1 Register User — `POST /api/v1/auth/signup`
- **Access:** Public (`role` is optional and defaults to `"attendee"`; accepts `"attendee"` or `"organizer"`)
- **Request Body:**
```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```
- **Success Response (`201 Created`):**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T10:00:00.000Z",
    "updated_at": "2026-11-15T10:00:00.000Z"
  }
}
```
- **Error Cases:** `400` validation error · `409` email already exists

#### 1.2 Login User — `POST /api/v1/auth/login`
- **Access:** Public
- **Request Body:**
```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```
- **Error Cases:** `400` validation error · `401` invalid email or password

---

### 2. Events Module

#### 2.1 Create Event — `POST /api/v1/events`
- **Access:** Protected (`organizer` role only; `organizer_id` is taken from `req.user.id`; `available_seats` initializes equal to `total_seats`)
- **Request Body:**
```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```
- **Success Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```
- **Error Cases:** `400` validation error · `401` missing/invalid token · `403` caller is not an organizer

#### 2.2 Get All Events — `GET /api/v1/events`
- **Access:** Public
- **Optional Query Parameter:** `?search=<keyword>` (case-insensitive `ILIKE` match on `title` or `description`, ordered newest first; returns `200` with `"data": []` if no matches)
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

#### 2.3 Get Single Event by ID — `GET /api/v1/events/:id`
- **Access:** Public (includes nested `organizer` details)
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```
- **Error Cases:** `400` invalid event ID · `404` event not found

#### 2.4 Update Event — `PATCH /api/v1/events/:id`
- **Access:** Protected (event owner `organizer` only; checks `404` before `403`)
- **Business Rules:** Updates only supplied fields (empty body → `400`). If `total_seats` is updated, recalculates `available_seats = new_total_seats - confirmed_tickets_sold` (rejects with `400` if negative). Price updates affect future bookings only.
- **Request Body:**
```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:45:00.000Z"
  }
}
```
- **Error Cases:** `400` empty body / validation failure / `total_seats` below sold tickets · `401` unauthorized · `403` not the event owner · `404` event not found

#### 2.5 Delete Event — `DELETE /api/v1/events/:id`
- **Access:** Protected (event owner `organizer` only; checks `404` before `403`)
- **Business Rules:** Blocked (`400`) if the event has any `confirmed` bookings; otherwise deletes the event and cascades any `cancelled` bookings.
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```
- **Error Cases:** `400` invalid ID or event has confirmed bookings · `401` unauthorized · `403` not the event owner · `404` event not found

---

### 3. Bookings Module

#### 3.1 Book Event Tickets — `POST /api/v1/bookings`
- **Access:** Protected (`attendee` or `organizer`, excluding the event's own organizer)
- **Business Rules:** Executed inside a PostgreSQL ACID transaction with `SELECT ... FOR UPDATE`. Checks event existence (`404`), self-booking (`403`), past event (`400`), and seat availability (`400`), calculates `total_price = tickets_booked * event.price`, decrements `available_seats`, and inserts a `confirmed` booking.
- **Request Body:**
```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```
- **Success Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Booking created successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```
- **Error Cases:** `400` validation failure / past event / insufficient seats · `401` unauthorized · `403` organizer booking own event · `404` event not found

#### 3.2 Get My Bookings — `GET /api/v1/bookings/my-bookings`
- **Access:** Protected (`attendee` or `organizer`; returns authenticated user's bookings ordered newest first; empty list returns `200` with `"data": []`)
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```
- **Error Cases:** `401` missing/invalid token

#### 3.3 Cancel Booking — `PATCH /api/v1/bookings/:id/cancel`
- **Access:** Protected (booking owner only; executed inside a PostgreSQL transaction locking both booking and event rows)
- **Business Rules:** Checks booking existence (`404`), ownership (`403`), already cancelled (`409`), and whether the event date has passed (`400`), then sets `status = 'cancelled'` and restores `tickets_booked` to `events.available_seats`.
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```
- **Error Cases:** `400` invalid ID or event already passed · `401` unauthorized · `403` booking belongs to another user · `404` booking not found · `409` already cancelled