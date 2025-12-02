/**
 * API Integration Module
 * Replace localStorage calls with these API functions
 * 
 * Include this file in your HTML before script.js:
 * <script src="js/api.js"></script>
 */

const API_BASE = 'api';

// =====================================================
// API Helper
// =====================================================
async function apiRequest(endpoint, options = {}) {
    const url = `${API_BASE}/${endpoint}`;
    
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
        },
        credentials: 'include', // Important for sessions
    };
    
    const config = { ...defaultOptions, ...options };
    
    try {
        const response = await fetch(url, config);
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || `HTTP error ${response.status}`);
        }
        
        return data;
    } catch (error) {
        console.error(`API Error [${endpoint}]:`, error);
        throw error;
    }
}

// =====================================================
// AUTHENTICATION API
// =====================================================

/**
 * Login user
 * @param {string} username 
 * @param {string} password 
 * @returns {Promise<{success: boolean, user: object}>}
 */
async function apiLogin(username, password) {
    return apiRequest('login.php', {
        method: 'POST',
        body: JSON.stringify({ username, password })
    });
}

/**
 * Logout user
 * @returns {Promise<{success: boolean}>}
 */
async function apiLogout() {
    return apiRequest('logout.php', { method: 'POST' });
}

/**
 * Check if user is authenticated
 * @returns {Promise<{authenticated: boolean, user: object|null}>}
 */
async function apiCheckAuth() {
    return apiRequest('check-auth.php');
}

// =====================================================
// INVENTORY API
// =====================================================

/**
 * Get all inventory items
 * @returns {Promise<{success: boolean, data: array}>}
 */
async function apiGetInventory() {
    return apiRequest('inventory.php');
}

/**
 * Get single inventory item
 * @param {number} id 
 * @returns {Promise<{success: boolean, data: object}>}
 */
async function apiGetItem(id) {
    return apiRequest(`inventory.php?id=${id}`);
}

/**
 * Create new inventory item
 * @param {object} item - { name, category, price, quantity, description?, sku? }
 * @returns {Promise<{success: boolean, data: object}>}
 */
async function apiCreateItem(item) {
    return apiRequest('inventory.php', {
        method: 'POST',
        body: JSON.stringify({ action: 'create', ...item })
    });
}

/**
 * Update inventory item
 * @param {number} id 
 * @param {object} updates - fields to update
 * @returns {Promise<{success: boolean, data: object}>}
 */
async function apiUpdateItem(id, updates) {
    return apiRequest('inventory.php', {
        method: 'POST',
        body: JSON.stringify({ action: 'update', id, ...updates })
    });
}

/**
 * Delete inventory item
 * @param {number} id 
 * @returns {Promise<{success: boolean}>}
 */
async function apiDeleteItem(id) {
    return apiRequest('inventory.php', {
        method: 'POST',
        body: JSON.stringify({ action: 'delete', id })
    });
}

// =====================================================
// TRANSACTION API
// =====================================================

/**
 * Get all transactions
 * @param {number} limit - optional limit
 * @returns {Promise<{success: boolean, data: array}>}
 */
async function apiGetTransactions(limit = 100) {
    return apiRequest(`transaction.php?limit=${limit}`);
}

/**
 * Get single transaction
 * @param {number} id 
 * @returns {Promise<{success: boolean, data: object}>}
 */
async function apiGetTransaction(id) {
    return apiRequest(`transaction.php?id=${id}`);
}

/**
 * Create new transaction (process payment)
 * @param {object} data - { itemId, quantity, customerName, customerEmail?, customerPhone?, paymentMethod }
 * @returns {Promise<{success: boolean, data: {transaction: object, updatedItem: object}}>}
 */
async function apiCreateTransaction(data) {
    return apiRequest('transaction.php', {
        method: 'POST',
        body: JSON.stringify(data)
    });
}

// =====================================================
// DASHBOARD API
// =====================================================

/**
 * Get dashboard statistics
 * @param {number} lowStockThreshold - optional threshold for low stock (default: 5)
 * @returns {Promise<{success: boolean, data: object}>}
 */
async function apiGetDashboardStats(lowStockThreshold = 5) {
    return apiRequest(`dashboard.php?low_stock_threshold=${lowStockThreshold}`);
}

// =====================================================
// EXAMPLE: How to integrate with existing script.js
// =====================================================

/*
// Replace this in your script.js:
// OLD (localStorage):
let inventory = JSON.parse(localStorage.getItem('jewelryInventory')) || [];

// NEW (API):
let inventory = [];
async function loadInventory() {
    try {
        const response = await apiGetInventory();
        if (response.success) {
            inventory = response.data;
        }
    } catch (error) {
        console.error('Failed to load inventory:', error);
    }
}

// -----------------------------------------------

// OLD handleLogin:
function handleLogin(event) {
    event.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    if (username === 'admin' && password === 'admin123') {
        showDashboard();
    }
}

// NEW handleLogin:
async function handleLogin(event) {
    event.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    try {
        const response = await apiLogin(username, password);
        if (response.success) {
            // Store user info if needed
            sessionStorage.setItem('currentUser', JSON.stringify(response.user));
            showDashboard();
        }
    } catch (error) {
        alert('Login failed: ' + error.message);
    }
}

// -----------------------------------------------

// OLD addItem:
function addItem(name, category, price, quantity) {
    const item = { id: Date.now(), name, category, price, quantity };
    inventory.push(item);
    localStorage.setItem('jewelryInventory', JSON.stringify(inventory));
}

// NEW addItem:
async function addItem(name, category, price, quantity) {
    try {
        const response = await apiCreateItem({ name, category, price, quantity });
        if (response.success) {
            inventory.push(response.data);
            renderInventory();
        }
    } catch (error) {
        alert('Failed to add item: ' + error.message);
    }
}

// -----------------------------------------------

// OLD processPayment:
function processPayment() {
    // ... validation ...
    const transaction = { ... };
    transactions.push(transaction);
    localStorage.setItem('jewelryTransactions', JSON.stringify(transactions));
    item.quantity -= quantity;
    localStorage.setItem('jewelryInventory', JSON.stringify(inventory));
}

// NEW processPayment:
async function processPayment() {
    // ... validation ...
    try {
        const response = await apiCreateTransaction({
            itemId: item.id,
            quantity: quantity,
            customerName: customerName,
            customerEmail: customerEmail,
            customerPhone: customerPhone,
            paymentMethod: paymentMethod
        });
        
        if (response.success) {
            // Update local data with server response
            transactions.push(response.data.transaction);
            
            // Update the item in inventory array
            const idx = inventory.findIndex(i => i.id === item.id);
            if (idx !== -1) {
                inventory[idx] = response.data.updatedItem;
            }
            
            showSuccessMessage(response.data.transaction);
        }
    } catch (error) {
        alert('Transaction failed: ' + error.message);
    }
}

// -----------------------------------------------

// On page load, initialize from API:
document.addEventListener('DOMContentLoaded', async () => {
    // Check if user is logged in
    const authResponse = await apiCheckAuth();
    if (authResponse.authenticated) {
        await loadInventory();
        await loadTransactions();
        showDashboard();
    } else {
        showLoginPage();
    }
});

async function loadTransactions() {
    try {
        const response = await apiGetTransactions();
        if (response.success) {
            transactions = response.data;
        }
    } catch (error) {
        console.error('Failed to load transactions:', error);
    }
}

async function updateDashboardStats() {
    try {
        const response = await apiGetDashboardStats();
        if (response.success) {
            const stats = response.data;
            document.getElementById('totalRevenue').textContent = '$' + stats.totalRevenue.toFixed(2);
            document.getElementById('totalTransactions').textContent = stats.totalTransactions;
            document.getElementById('totalItems').textContent = stats.totalItems;
            document.getElementById('lowStockCount').textContent = stats.lowStockCount;
        }
    } catch (error) {
        console.error('Failed to load dashboard stats:', error);
    }
}
*/
