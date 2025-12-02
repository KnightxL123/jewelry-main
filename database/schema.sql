-- =====================================================
-- RCNcollections Jewelry Database Schema
-- Run this in phpMyAdmin or MySQL CLI to set up the DB
-- =====================================================

-- Create database if not exists
CREATE DATABASE IF NOT EXISTS jewelry_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE jewelry_db;

-- =====================================================
-- 1. USERS TABLE
-- Stores admin/staff accounts for authentication
-- =====================================================
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,  -- Stores bcrypt hash
    email VARCHAR(100),
    full_name VARCHAR(100),
    role ENUM('admin', 'staff') DEFAULT 'staff',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_username (username)
) ENGINE=InnoDB;

-- Insert default admin user (password: admin123)
-- The hash below is for 'admin123' using PASSWORD_DEFAULT
INSERT INTO users (username, password, email, full_name, role) VALUES
('admin', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin@rcncollections.com', 'Administrator', 'admin')
ON DUPLICATE KEY UPDATE username = username;

-- =====================================================
-- 2. INVENTORY TABLE
-- Stores jewelry products/items
-- =====================================================
CREATE TABLE IF NOT EXISTS inventory (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    category ENUM('ring', 'necklace', 'bracelet', 'earring', 'watch', 'other') DEFAULT 'other',
    description TEXT,
    price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    quantity INT NOT NULL DEFAULT 0,
    sku VARCHAR(50) UNIQUE,  -- Stock Keeping Unit
    image_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_category (category),
    INDEX idx_quantity (quantity)
) ENGINE=InnoDB;

-- =====================================================
-- 3. CUSTOMERS TABLE (Optional but useful)
-- Stores customer information for repeat customers
-- =====================================================
CREATE TABLE IF NOT EXISTS customers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100),
    phone VARCHAR(20),
    address TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_phone (phone)
) ENGINE=InnoDB;

-- =====================================================
-- 4. TRANSACTIONS TABLE
-- Stores all sales/invoices
-- =====================================================
CREATE TABLE IF NOT EXISTS transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    transaction_code VARCHAR(50) UNIQUE,  -- Human-readable code like TXN-20231201-001
    item_id INT NOT NULL,
    item_name VARCHAR(150) NOT NULL,  -- Denormalized for historical record
    category VARCHAR(50),
    quantity INT NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    total_price DECIMAL(10, 2) NOT NULL,
    customer_name VARCHAR(100),
    customer_email VARCHAR(100),
    customer_phone VARCHAR(20),
    customer_id INT,  -- Optional FK to customers table
    payment_method ENUM('cash', 'credit_card', 'debit_card', 'gcash', 'maya', 'bank_transfer', 'other') DEFAULT 'cash',
    payment_status ENUM('pending', 'completed', 'refunded', 'cancelled') DEFAULT 'completed',
    notes TEXT,
    created_by INT,  -- FK to users table (who processed the sale)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (item_id) REFERENCES inventory(id) ON DELETE RESTRICT,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_transaction_code (transaction_code),
    INDEX idx_created_at (created_at),
    INDEX idx_payment_status (payment_status)
) ENGINE=InnoDB;

-- =====================================================
-- 5. SAMPLE DATA (Optional - for testing)
-- =====================================================

-- Sample inventory items
INSERT INTO inventory (name, category, price, quantity, sku, description) VALUES
('Diamond Engagement Ring', 'ring', 2500.00, 10, 'RING-001', 'Beautiful 18K gold diamond engagement ring'),
('Pearl Necklace', 'necklace', 850.00, 15, 'NECK-001', 'Elegant freshwater pearl necklace'),
('Silver Charm Bracelet', 'bracelet', 320.00, 25, 'BRAC-001', 'Sterling silver charm bracelet'),
('Gold Hoop Earrings', 'earring', 450.00, 20, 'EAR-001', '14K gold hoop earrings'),
('Luxury Watch', 'watch', 1800.00, 5, 'WATCH-001', 'Premium stainless steel watch'),
('Sapphire Ring', 'ring', 1500.00, 8, 'RING-002', 'White gold sapphire ring'),
('Tennis Bracelet', 'bracelet', 2200.00, 3, 'BRAC-002', 'Diamond tennis bracelet')
ON DUPLICATE KEY UPDATE name = name;
