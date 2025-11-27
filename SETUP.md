# Grievance System Setup Guide

## Prerequisites

1. Docker and Docker Compose installed
2. Node.js 18+ installed
3. npm or yarn package manager

## Setup Steps

### 1. Install Dependencies

```bash
npm install
```

### 2. Start PostgreSQL with Docker Compose

```bash
docker-compose up -d
```

This will start a PostgreSQL container with:

- Database: `grievance_system`
- User: `grievance_user`
- Password: `grievance_password`
- Port: `5432`

### 3. Configure Environment Variables

Create a `.env` file in the root directory:

```env
DATABASE_URL="postgresql://grievance_user:grievance_password@localhost:5432/grievance_system?schema=public"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### 4. Generate Prisma Client

```bash
npx prisma generate
```

### 4. Run Database Migrations

```bash
npx prisma db push
```

Or if you prefer migrations:

```bash
npx prisma migrate dev --name init
```

### 5. Create an Admin User

You'll need to create an admin user manually in the database or through a script. The default role for new users is `STUDENT`.

To create an admin user, you can:

1. Register a user through the UI
2. Update the user's role in the database to `ADMIN` or `DEPARTMENT_HEAD`

Or use Prisma Studio:

```bash
npx prisma studio
```

### 6. Start Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:3000`

## Features Implemented

### Student Features

- ✅ Register and login securely
- ✅ Submit new grievances with categories
- ✅ Upload supporting documents/images
- ✅ Track real-time status of complaints
- ✅ View administrative responses and comments
- ✅ Receive notifications on status updates

### Admin/Department Head Features

- ✅ Login securely
- ✅ View all grievances with filtering and sorting
- ✅ Assign grievances to departments/individuals
- ✅ Add comments and internal notes
- ✅ Update grievance status
- ✅ Generate reports and analytics
- ✅ Manage user accounts and roles (Admin only)

## User Roles

- **STUDENT**: Can submit and track their own grievances
- **ADMIN**: Full access to all features including user management
- **DEPARTMENT_HEAD**: Can view, assign, and manage grievances

## API Endpoints

- `POST /api/auth/sign-up` - Register new user
- `POST /api/auth/sign-in` - Login
- `GET /api/grievances` - List grievances (filtered by role)
- `POST /api/grievances` - Create new grievance
- `GET /api/grievances/[id]` - Get grievance details
- `PATCH /api/grievances/[id]` - Update grievance (admin only)
- `POST /api/grievances/[id]/comments` - Add comment
- `POST /api/upload` - Upload file
- `GET /api/reports` - Get analytics (admin only)
- `GET /api/notifications` - Get user notifications
- `PATCH /api/notifications` - Mark notifications as read
- `GET /api/users` - List users (admin only)
- `PATCH /api/users` - Update user role (admin only)

## File Uploads

Uploaded files are stored in the `public/uploads` directory. Make sure this directory exists and has write permissions.

## Notes

- Better Auth handles authentication and session management
- All file uploads are limited to 10MB
- Supported file types: images (JPEG, PNG, GIF, WebP), PDF, Word documents
- Notifications are polled every 30 seconds on the notifications page
