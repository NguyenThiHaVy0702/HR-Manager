# HR-Manager

A comprehensive HR Management system built with Node.js, Express, React, and MySQL.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Project Structure](#project-structure)
- [Installation](#installation)
- [Environment Setup](#environment-setup)
- [Deployment](#deployment)
- [Available Scripts](#available-scripts)
- [Important Notes](#important-notes)
- [Disclaimer](#disclaimer)

## Prerequisites

Before running this project, ensure you have the following installed:

- **Node.js** (v18 or higher)
- **MySQL** (v8.0 or higher)
- **npm** or **yarn**

## Project Structure

```
HR-Manager/
├── client/                 # Frontend React application
│   ├── src/
│   ├── package.json
│   └── vite.config.js
├── server/                 # Backend Node.js application
│   ├── src/
│   │   ├── config/        # Database configuration
│   │   ├── controllers/   # Route controllers
│   │   ├── dtos/          # Data Transfer Objects
│   │   ├── middlewares/   # Express middlewares
│   │   ├── repositories/  # Data access layer
│   │   ├── routes/        # API routes
│   │   ├── seeds/         # Database seeding scripts
│   │   ├── services/      # Business logic
│   │   └── utils/         # Utility functions
│   ├── package.json
│   └── .env               # Environment variables (DO NOT COMMIT)
└── README.md
```

## Installation

### 1. Clone the repository

```
bash
git clone <repository-url>
cd HR-Manager
```

### 2. Install server dependencies

```
bash
cd server
npm install
```

### 3. Install client dependencies

```
bash
cd ../client
npm install
```

## Environment Setup

### Server Environment Variables

Create a `.env` file in the `server/` directory with the following variables:

```
# Server Configuration
PORT=3000

# Database Configuration
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_DATABASE=hr_manager

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_change_in_production

# Admin Account (Optional - for seeding admin user)
ADMIN_NAME=Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=admin123

# Mail Configuration (Optional)
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USER=your_email@gmail.com
MAIL_PASSWORD=your_app_password
```

> **⚠️ IMPORTANT:** Never commit your `.env` file to version control. It's already included in `.gitignore`.

## Deployment

### Step 1: Create the Database

Make sure your MySQL server is running and create an empty database:

```
sql
CREATE DATABASE hr_manager;
```

Or let the server create it automatically on first run.

### Step 2: Run the Server

Start the backend server first:

```
bash
cd server
npm run dev
```

This will:

- Connect to the MySQL database
- Automatically create all required tables
- Start the server on the configured port (default: 3000)

### Step 3: Run the Seed Scripts

After the server is running successfully, open a new terminal and run the seed scripts to populate the database with initial data:

```
bash
cd server
npm run seed
```

This will seed the following:

- **Roles**: ADMIN, HR, MANAGER, EMPLOYEE

> **⚠️ IMPORTANT:** Always run the server first (`npm run dev`) before running seeds (`npm run seed`). The seeds depend on the tables being created by the server.

### Step 4: Run the Client (Development)

In a new terminal:

```
bash
cd client
npm run dev
```

The client will start on `http://localhost:5173` (default Vite port).

## Available Scripts

### Server (in `server/` directory)

| Command        | Description                                          |
| -------------- | ---------------------------------------------------- |
| `npm run dev`  | Start the server in development mode with hot reload |
| `npm run seed` | Run database seed scripts                            |
| `npm start`    | Start the server in production mode                  |

### Client (in `client/` directory)

| Command           | Description                  |
| ----------------- | ---------------------------- |
| `npm run dev`     | Start the development server |
| `npm run build`   | Build for production         |
| `npm run preview` | Preview the production build |
| `npm run lint`    | Run ESLint                   |

## Important Notes

### Database Schema

The server automatically creates the following tables on first run:

- `accounts` - User authentication accounts
- `users` - User profile information
- `roles` - User roles (ADMIN, HR, MANAGER, EMPLOYEE)
- `users_roles` - Many-to-many relationship between users and roles
- `tasks` - Task management
- `task_progress` - Task progress tracking
- `papers` - Leave requests, resignations, etc.

### Troubleshooting

1. **Database Connection Error**
   - Check that MySQL is running
   - Verify `.env` credentials are correct
   - Ensure the database exists

2. **Seed Error: "Unknown column 'role_name'"**
   - This means your `roles` table exists but has a different schema
   - Drop the existing tables and restart the server to recreate them
   - Or check your actual database schema with: `DESCRIBE roles;`

3. **Port Already in Use**
   - Change the `PORT` in your `.env` file
   - Or kill the process using the port: `npx kill-port 3000`

## Disclaimer

- **Development Use Only**: This project is intended for development and learning purposes. Do not use in production without proper security reviews and enhancements.
- **Database**: Always backup your database before running seed scripts in a production environment.
- **Environment Variables**: Keep your `.env` file secure and never commit it to version control.
- **Authentication**: Default JWT secrets should be changed in production environments.
- **Email**: Mail functionality requires valid SMTP credentials. Update the mail configuration for production use.

## License

ISC

b1: xoá XAMPP
b2: 3306
b3: 