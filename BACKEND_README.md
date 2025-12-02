# RCNcollections - PHP Backend Setup Guide

## Overview

This document explains how to set up the PHP + MySQL backend for the jewelry invoicing system.

## Prerequisites

- **XAMPP, WAMP, or Laragon** installed on Windows
- PHP 8.0+ 
- MySQL 5.7+ or MariaDB 10.3+
- Apache with mod_rewrite enabled

---

## Quick Setup

### 1. Copy Project to Web Server

Copy the entire `jewelry-main` folder to your web server's document root:

- **XAMPP**: `C:\xampp\htdocs\jewelry-main\`
- **WAMP**: `C:\wamp64\www\jewelry-main\`
- **Laragon**: `C:\laragon\www\jewelry-main\`

### 2. Create Database

1. Start Apache and MySQL from your control panel
2. Open phpMyAdmin: `http://localhost/phpmyadmin`
3. Create a new database named `jewelry_db`
4. Select the database and go to "Import" tab
5. Import the file: `database/schema.sql`

Or run via command line:
```bash
mysql -u root -p < database/schema.sql
```

### 3. Configure Database Connection

Edit `config/db.php` if your MySQL credentials differ from defaults:

```php
define('DB_HOST', 'localhost');
define('DB_USER', 'root');
define('DB_PASS', '');  // Your password here
define('DB_NAME', 'jewelry_db');
```

### 4. Test the Setup

1. Open browser: `http://localhost/jewelry-main/`
2. Try logging in with default credentials:
   - Username: `admin`
   - Password: `admin123`

---

## Project Structure

```
jewelry-main/
├── config/
│   ├── db.php          # Database connection
│   ├── cors.php        # CORS headers for API
│   └── auth.php        # Session/auth helpers
├── api/
│   ├── login.php       # POST - Authenticate user
│   ├── logout.php      # POST - End session
│   ├── check-auth.php  # GET  - Check session status
│   ├── inventory.php   # GET/POST - CRUD inventory
│   ├── transaction.php # GET/POST - Transactions
│   └── dashboard.php   # GET  - Dashboard stats
├── database/
│   └── schema.sql      # Database schema + sample data
├── js/
│   └── api.js          # Frontend API integration module
├── index.html          # Main frontend
├── script.js           # Frontend logic (needs updating)
└── styles.css          # Styles
```

---

## API Endpoints

### Authentication

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/login.php` | POST | Login with username/password |
| `/api/logout.php` | POST | End session |
| `/api/check-auth.php` | GET | Check if logged in |

**Login Request:**
```json
POST /api/login.php
{ "username": "admin", "password": "admin123" }
```

**Login Response:**
```json
{
  "success": true,
  "user": { "id": 1, "username": "admin", "role": "admin" }
}
```

### Inventory

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/inventory.php` | GET | List all items |
| `/api/inventory.php?id=1` | GET | Get single item |
| `/api/inventory.php` | POST | Create/Update/Delete |

**Create Item:**
```json
POST /api/inventory.php
{
  "action": "create",
  "name": "Gold Ring",
  "category": "ring",
  "price": 500.00,
  "quantity": 10
}
```

**Update Item:**
```json
POST /api/inventory.php
{
  "action": "update",
  "id": 1,
  "price": 550.00,
  "quantity": 8
}
```

**Delete Item:**
```json
POST /api/inventory.php
{ "action": "delete", "id": 1 }
```

### Transactions

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/transaction.php` | GET | List transactions |
| `/api/transaction.php?limit=10` | GET | Recent transactions |
| `/api/transaction.php` | POST | Create transaction |

**Create Transaction:**
```json
POST /api/transaction.php
{
  "itemId": 1,
  "quantity": 2,
  "customerName": "John Doe",
  "customerEmail": "john@example.com",
  "customerPhone": "123456789",
  "paymentMethod": "cash"
}
```

### Dashboard Stats

```json
GET /api/dashboard.php

Response:
{
  "success": true,
  "data": {
    "totalRevenue": 5000.00,
    "totalTransactions": 25,
    "totalItems": 50,
    "lowStockCount": 3,
    "lowStockItems": [...],
    "topSelling": [...],
    "recentTransactions": [...]
  }
}
```

---

## Database Tables

### users
Stores admin/staff accounts with bcrypt-hashed passwords.

### inventory
Jewelry products with: name, category, price, quantity, SKU.

### transactions
Sales records with: item info, quantity, price, customer details, payment method.

### customers (optional)
Store repeat customer information.

---

## Security Notes

1. **Password Hashing**: All passwords use PHP's `password_hash()` with bcrypt
2. **Prepared Statements**: All queries use prepared statements to prevent SQL injection
3. **Session Management**: PHP sessions for authentication
4. **CORS**: Configured in `config/cors.php` - restrict in production

---

## Next Steps

1. **Update `script.js`**: Replace localStorage calls with API calls from `js/api.js`
2. **Add more users**: Insert into `users` table with hashed passwords
3. **Production**: Update CORS settings, use HTTPS, set proper DB password

---

## Troubleshooting

### "Database connection failed"
- Ensure MySQL is running
- Check credentials in `config/db.php`
- Verify `jewelry_db` database exists

### CORS errors
- Check `config/cors.php` settings
- Ensure Apache is serving the files

### Session issues
- Ensure cookies are enabled
- Check PHP session directory permissions
