// Initialize data storage
let inventory = [];
let transactions = JSON.parse(localStorage.getItem('jewelryTransactions')) || [];
let currentRecordType = 'transactionHistory';
let currentStockAction = 'addStock';
const LOW_STOCK_THRESHOLD = 5;

// Image helper functions
function getCategoryImage(category) {
    const categoryImages = {
        'ring': 'images/jewelry-items/Nature-Inspired Leaf Edges Diamond Engagement Ring _ 18K Yellow Gold.jpg',
        'necklace': 'images/jewelry-items/17 Tiny Necklaces That Are Too Cute To Function.jpg',
        'bracelet': 'images/jewelry-items/Astral%20Petal%20_%20Starlit%20Memory%20Bracelet%20(Y2K%20Limited)_%22Silver%20light%20curls,%20flower%20shadows%20bow,%20and%20the%20galaxy%20scatters%20petals%20upon%20your%20wrist_%22__%23y2bling%20%23blingisback%20%23y2kstyle%20%23softgirlenergy%20%23cutecore%20_%23accessorya.jpg',
        'earring': 'images/jewelry-items/925 Brincos de agulha de prata Brincos de pérola retrô Brincos de pérola simples Temperamento Pequenos Brincos femininos _ Shopee Brasil.jpg',
        'watch': 'images/jewelry-items/watch.jpg',
        'other': 'images/jewelry-items/other.jpg'
    };
    return categoryImages[category] || categoryImages['other'];
}

function getCategoryIcon(category) {
    const categoryIcons = {
        'ring': '💍',
        'necklace': '📿',
        'bracelet': `<img src="images/jewelry-items/silverbracelet.jpg" alt="Bracelet icon" class="icon-img-fallback">`,
        'earring': '👂',
        'watch': '⌚',
        'other': '💎'
    };
    return categoryIcons[category] || categoryIcons['other'];
}

function createImageElement(src, alt, fallback) {
    const img = document.createElement('img');
    img.src = src;
    img.alt = alt;
    img.className = 'jewelry-image';
    img.onerror = function() {
        this.style.display = 'none';
        if (this.nextElementSibling) {
            this.nextElementSibling.style.display = 'block';
        } else {
            const fallbackEl = document.createElement('span');
            fallbackEl.className = 'image-fallback';
            fallbackEl.textContent = fallback;
            fallbackEl.style.display = 'block';
            this.parentNode.insertBefore(fallbackEl, this.nextSibling);
        }
    };
    return img;
}

// Authentication state
let isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
let currentUser = localStorage.getItem('currentUser') || 'Admin';

// Initialize on page load
document.addEventListener('DOMContentLoaded', async function() {
    await initializeData();
    checkAuth();
    if (isLoggedIn) {
        showDashboard();
    }
});

// Initialize with sample data if empty or clean up existing data
async function initializeData() {
    try {
        const response = await apiGetInventory();
        if (response.success) {
            inventory = response.data.map(function (item) {
                return {
                    id: Number(item.id),
                    name: item.name,
                    category: item.category,
                    price: Number(item.price),
                    quantity: Number(item.quantity)
                };
            });
            localStorage.setItem('jewelryInventory', JSON.stringify(inventory));
        } else {
            inventory = [];
        }
    } catch (error) {
        console.error('Failed to load inventory from API, falling back to localStorage', error);
        inventory = JSON.parse(localStorage.getItem('jewelryInventory')) || [];
    }

    // Load transactions from backend so dashboard and history use DB data
    await loadTransactionsFromApi();

    populateJewelrySelect();
    populateFilterSelects();
    updateInventoryDisplay();
    updateLowStockList();
    updateTopItems();
    updateDashboardStats();
}

// Load transactions from backend (with localStorage fallback)
async function loadTransactionsFromApi(limit = 100) {
    try {
        const response = await apiGetTransactions(limit);
        if (response.success) {
            transactions = response.data.map(function (t) {
                return {
                    id: Number(t.id),
                    date: t.created_at || t.date || new Date().toISOString(),
                    itemId: Number(t.item_id),
                    itemName: t.item_name,
                    category: t.category,
                    quantity: Number(t.quantity),
                    unitPrice: Number(t.unit_price),
                    totalPrice: Number(t.total_price),
                    customerName: t.customer_name,
                    customerEmail: t.customer_email,
                    customerPhone: t.customer_phone,
                    paymentMethod: t.payment_method
                };
            });
            localStorage.setItem('jewelryTransactions', JSON.stringify(transactions));
        }
    } catch (error) {
        console.error('Failed to load transactions from API, falling back to localStorage', error);
        transactions = JSON.parse(localStorage.getItem('jewelryTransactions')) || [];
    }
}

// Authentication Functions
function checkAuth() {
    if (!isLoggedIn) {
        document.getElementById('loginPage').style.display = 'block';
        document.getElementById('dashboardPage').style.display = 'none';
        document.getElementById('mainMenu').style.display = 'none';
    }
}

function handleLogin(event) {
    event.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const rememberMe = document.getElementById('rememberMe').checked;
    
    // Simple authentication (in production, use proper authentication)
    if (username === 'admin' && password === 'admin123') {
        isLoggedIn = true;
        currentUser = username.charAt(0).toUpperCase() + username.slice(1);
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('currentUser', currentUser);
        
        if (rememberMe) {
            localStorage.setItem('rememberMe', 'true');
        }
        
        showDashboard();
    } else {
        alert('Invalid username or password!\n\nDefault credentials:\nUsername: admin\nPassword: admin123');
    }
}

function handleLogout() {
    if (confirm('Are you sure you want to logout?')) {
        isLoggedIn = false;
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('currentUser');
        document.getElementById('loginPage').style.display = 'block';
        document.getElementById('dashboardPage').style.display = 'none';
        document.getElementById('mainMenu').style.display = 'none';
        document.querySelectorAll('.section').forEach(section => {
            section.style.display = 'none';
        });
        // Reset login form
        document.getElementById('username').value = '';
        document.getElementById('password').value = '';
    }
}

let currentDashboardPage = 1;

function showDashboard() {
    document.getElementById('loginPage').style.display = 'none';
    document.getElementById('dashboardPage').style.display = 'block';
    document.getElementById('mainMenu').style.display = 'none';
    document.querySelectorAll('.section').forEach(section => {
        section.style.display = 'none';
    });
    
    // Update user name
    document.getElementById('userName').textContent = currentUser;
    
    // Update dashboard stats
    updateDashboardStats();
    updateRecentTransactions();
    updateLowStockList();
    updateTopItems();
    
    // Show first page by default (header will be shown by showDashboardPage)
    showDashboardPage(1);
}

function showDashboardPage(pageNumber) {
    // Hide all pages
    document.getElementById('dashboardPage1').style.display = 'none';
    document.getElementById('dashboardPage2').style.display = 'none';
    
    // Get header element
    const header = document.querySelector('.dashboard-page header');
    
    // Show selected page
    if (pageNumber === 1) {
        document.getElementById('dashboardPage1').style.display = 'block';
        currentDashboardPage = 1;
        // Show header on page 1
        if (header) {
            header.style.display = 'flex';
        }
        // Update navigation buttons
        document.getElementById('prevBtn').style.display = 'none';
        document.getElementById('nextBtn').style.display = 'block';
    } else if (pageNumber === 2) {
        document.getElementById('dashboardPage2').style.display = 'block';
        currentDashboardPage = 2;
        // Hide header on page 2
        if (header) {
            header.style.display = 'none';
        }
        // Update navigation buttons
        document.getElementById('prevBtn').style.display = 'block';
        document.getElementById('nextBtn').style.display = 'none';
        // Update content when switching to page 2
        updateRecentTransactions();
        updateLowStockList();
        updateTopItems();
    }
}

function updateDashboardStats() {
    // Calculate total revenue
    const totalRevenue = transactions.reduce((sum, t) => sum + t.totalPrice, 0);
    document.getElementById('totalRevenue').textContent = `$${totalRevenue.toFixed(2)}`;
    
    // Total transactions
    document.getElementById('totalTransactions').textContent = transactions.length;
    
    // Total inventory items
    document.getElementById('totalItems').textContent = inventory.length;
    
    // Low stock count
    const lowStockCount = inventory.filter(item => item.quantity <= LOW_STOCK_THRESHOLD).length;
    document.getElementById('lowStockCount').textContent = lowStockCount;
}

function updateRecentTransactions() {
    const recentTransactionsDiv = document.getElementById('recentTransactions');
    const recentTransactions = transactions.slice(-5).reverse();
    
    if (recentTransactions.length === 0) {
        recentTransactionsDiv.innerHTML = '<p class="empty-state">No transactions yet</p>';
        return;
    }
    
    recentTransactionsDiv.innerHTML = recentTransactions.map(t => `
        <div class="transaction-item">
            <h4>${t.itemName}</h4>
            <p><strong>Customer:</strong> ${t.customerName}</p>
            <p><strong>Amount:</strong> $${t.totalPrice.toFixed(2)}</p>
            <p><strong>Date:</strong> ${new Date(t.date).toLocaleDateString()}</p>
        </div>
    `).join('');
}

function updateLowStockList() {
    const lowStockDiv = document.getElementById('lowStockList');
    const lowStockItems = inventory.filter(item => item.quantity <= LOW_STOCK_THRESHOLD).slice(0, 5);
    
    if (lowStockItems.length === 0) {
        lowStockDiv.innerHTML = '<p class="empty-state"> All items well stocked</p>';
        return;
    }
    
    lowStockDiv.innerHTML = lowStockItems.map(item => `
        <div class="low-stock-item">
            <h4> ${item.name}</h4>
            <p><strong>Current Stock:</strong> ${item.quantity} units</p>
            <p><strong>Category:</strong> ${item.category.charAt(0).toUpperCase() + item.category.slice(1)}</p>
        </div>
    `).join('');
}

function updateTopItems() {
    const topItemsDiv = document.getElementById('topItems');
    
    if (transactions.length === 0) {
        topItemsDiv.innerHTML = '<p class="empty-state">No sales data available</p>';
        return;
    }
    
    // Calculate item sales
    const itemSales = {};
    transactions.forEach(t => {
        if (!itemSales[t.itemName]) {
            itemSales[t.itemName] = {
                name: t.itemName,
                quantity: 0,
                revenue: 0
            };
        }
        itemSales[t.itemName].quantity += t.quantity;
        itemSales[t.itemName].revenue += t.totalPrice;
    });
    
    const topItems = Object.values(itemSales)
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 6);
    
    const categoryIcons = {
        'ring': '',
        'necklace': '',
        'bracelet': `<img src="images/jewelry-items/silverbracelet.jpg" alt="Bracelet icon" class="icon-img-fallback">`,
        'earring': '',
        'watch': '',
        'other': ''
    };
    
    topItemsDiv.innerHTML = topItems.map(item => {
        const category = inventory.find(i => i.name === item.name)?.category || 'other';
        const icon = getCategoryIcon(category);
        const categoryImg = getCategoryImage(category);
        return `
            <div class="top-item-card">
                <div class="item-image-wrapper">
                    <img src="${categoryImg}" alt="${item.name}" class="top-item-image"
                         onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                    <div class="top-item-fallback" style="display:none;">
                        <span class="item-icon">${icon}</span>
                    </div>
                </div>
                <h4>${item.name}</h4>
                <p class="item-sales">${item.quantity} sold</p>
                <p style="color: var(--text-light); font-size: 0.85em;">$${item.revenue.toFixed(2)} revenue</p>
            </div>
        `;
    }).join('');
}

function goToDashboard() {
    showDashboard();
}

function goToSection(sectionName) {
    document.getElementById('dashboardPage').style.display = 'none';
    document.getElementById('mainMenu').style.display = 'none';
    showSection(sectionName);
}

// Navigation functions
function showMainMenu() {
    document.getElementById('loginPage').style.display = 'none';
    document.getElementById('dashboardPage').style.display = 'none';
    document.getElementById('mainMenu').style.display = 'block';
    document.querySelectorAll('.section').forEach(section => {
        section.style.display = 'none';
    });
}

function showSection(sectionName) {
    document.getElementById('loginPage').style.display = 'none';
    document.getElementById('dashboardPage').style.display = 'none';
    document.getElementById('mainMenu').style.display = 'none';
    document.querySelectorAll('.section').forEach(section => {
        section.style.display = 'none';
    });
    
    const sectionMap = {
        'transaction': 'transactionSection',
        'monitor': 'monitorSection',
        'inventory': 'inventorySection',
        'stockManagement': 'stockManagementSection'
    };
    
    const targetSection = document.getElementById(sectionMap[sectionName]);
    if (targetSection) {
        targetSection.style.display = 'block';
        
        if (sectionName === 'monitor') {
            showRecordType('transactionHistory');
        } else if (sectionName === 'stockManagement') {
            showStockAction('addStock');
        } else if (sectionName === 'inventory') {
            updateInventoryDisplay();
        }
    }
}

function exitSystem() {
    if (confirm('Are you sure you want to exit?')) {
        handleLogout();
    }
}

// Transaction Functions
function populateJewelrySelect() {
    const select = document.getElementById('jewelrySelect');
    select.innerHTML = '<option value="">-- Select Item --</option>';
    
    inventory.forEach(item => {
        const option = document.createElement('option');
        option.value = item.id;
        option.textContent = `${item.name} - $${item.price.toFixed(2)} (Stock: ${item.quantity})`;
        option.dataset.item = JSON.stringify(item);
        select.appendChild(option);
    });
}

function checkItemAvailability() {
    const select = document.getElementById('jewelrySelect');
    const statusDiv = document.getElementById('availabilityStatus');
    const transactionForm = document.getElementById('transactionForm');
    
    if (!select.value) {
        statusDiv.innerHTML = '';
        transactionForm.style.display = 'none';
        return;
    }
    
    const item = JSON.parse(select.options[select.selectedIndex].dataset.item);
    
    if (item.quantity <= 0) {
        statusDiv.innerHTML = '<div class="status-message error"> Item is out of stock!</div>';
        transactionForm.style.display = 'none';
    } else {
        statusDiv.innerHTML = '<div class="status-message success"> Item is available!</div>';
        transactionForm.style.display = 'block';
        
        // Display item details with image
        const itemDetailsDiv = document.getElementById('itemDetails');
        const categoryImg = getCategoryImage(item.category);
        const categoryIcon = getCategoryIcon(item.category);
        
        itemDetailsDiv.innerHTML = `
            <div class="item-details-content">
                <div class="item-image-container">
                    <img src="${categoryImg}" alt="${item.name}" class="jewelry-item-image" 
                         onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                    <div class="item-image-fallback" style="display:none;">
                        <span class="fallback-icon">${categoryIcon}</span>
                    </div>
                </div>
                <div class="item-info">
                    <strong>${item.name}</strong><br>
                    Category: ${item.category.charAt(0).toUpperCase() + item.category.slice(1)}<br>
                    Price: $${item.price.toFixed(2)}<br>
                    Available: ${item.quantity} units
                </div>
            </div>
        `;
        
        // Reset form
        document.getElementById('quantity').value = 1;
        document.getElementById('quantity').max = item.quantity;
        updateTotal();
    }
}

function updateTotal() {
    const select = document.getElementById('jewelrySelect');
    const quantity = parseInt(document.getElementById('quantity').value) || 1;
    
    if (!select.value) {
        document.getElementById('totalPrice').textContent = '$0.00';
        return;
    }
    
    const item = JSON.parse(select.options[select.selectedIndex].dataset.item);
    const total = item.price * quantity;
    document.getElementById('totalPrice').textContent = `$${total.toFixed(2)}`;
}

async function processPayment() {
    const select = document.getElementById('jewelrySelect');
    const quantity = parseInt(document.getElementById('quantity').value);
    const customerName = document.getElementById('customerName').value;
    const customerEmail = document.getElementById('customerEmail').value;
    const customerPhone = document.getElementById('customerPhone').value;
    const paymentMethodElement = document.getElementById('paymentMethod');
    const paymentMethod = paymentMethodElement ? (paymentMethodElement.value || 'cash') : 'cash';
    const resultDiv = document.getElementById('paymentResult');
    
    // Validation
    if (!select.value || !customerName) {
        resultDiv.innerHTML = '<div class="result-message error">Please fill in all required fields!</div>';
        return;
    }
    
    const item = JSON.parse(select.options[select.selectedIndex].dataset.item);
    
    if (quantity > item.quantity) {
        resultDiv.innerHTML = '<div class="result-message error">Insufficient stock! Available: ' + item.quantity + '</div>';
        return;
    }
    
    try {
        const response = await apiCreateTransaction({
            itemId: item.id,
            quantity: quantity,
            customerName: customerName,
            customerEmail: customerEmail,
            customerPhone: customerPhone,
            paymentMethod: paymentMethod
        });

        if (!response.success) {
            resultDiv.innerHTML = '<div class="result-message error">' +
                (response.error || 'Transaction failed.') + '</div>';
            return;
        }

        const data = response.data || {};
        const txn = data.transaction || {};
        const updatedItem = data.updatedItem || null;

        const newTransaction = {
            id: Number(txn.id || Date.now()),
            date: txn.created_at || txn.date || new Date().toISOString(),
            itemId: Number(txn.item_id || item.id),
            itemName: txn.item_name || item.name,
            category: txn.category || item.category,
            quantity: Number(txn.quantity || quantity),
            unitPrice: Number(txn.unit_price || item.price),
            totalPrice: Number(txn.total_price || item.price * quantity),
            customerName: txn.customer_name || customerName,
            customerEmail: txn.customer_email || customerEmail,
            customerPhone: txn.customer_phone || customerPhone,
            paymentMethod: txn.payment_method || paymentMethod
        };

        transactions.push(newTransaction);
        localStorage.setItem('jewelryTransactions', JSON.stringify(transactions));

        // Update inventory from backend response if available
        if (updatedItem) {
            const idx = inventory.findIndex(function (i) {
                return Number(i.id) === Number(updatedItem.id);
            });
            if (idx !== -1) {
                inventory[idx] = {
                    id: Number(updatedItem.id),
                    name: updatedItem.name,
                    category: updatedItem.category,
                    price: Number(updatedItem.price),
                    quantity: Number(updatedItem.quantity)
                };
            }
        } else {
            // Fallback: decrement locally if no updated item returned
            const idx = inventory.findIndex(function (i) {
                return Number(i.id) === Number(item.id);
            });
            if (idx !== -1) {
                inventory[idx].quantity -= quantity;
            }
        }

        localStorage.setItem('jewelryInventory', JSON.stringify(inventory));

        // Display success message
        resultDiv.innerHTML = `
            <div class="result-message success">
                <h3> Payment Successful!</h3>
                <p><strong>Transaction ID:</strong> ${newTransaction.id}</p>
                <p><strong>Item:</strong> ${newTransaction.itemName}</p>
                <p><strong>Quantity:</strong> ${newTransaction.quantity}</p>
                <p><strong>Total:</strong> $${newTransaction.totalPrice.toFixed(2)}</p>
                <p><strong>Payment Method:</strong> ${newTransaction.paymentMethod}</p>
                <hr style="margin: 15px 0; border-color: #c3e6cb;">
                <p> Transaction Receipt Generated</p>
                <p> Stock Levels Updated</p>
                <p> Sales Records Updated</p>
                <p> Transaction Logged</p>
                <p> Receipt sent via ${newTransaction.customerEmail ? 'Email' : 'SMS'}</p>
            </div>
        `;
        
        // Update dashboard if visible
        if (document.getElementById('dashboardPage').style.display !== 'none') {
            updateDashboardStats();
            updateRecentTransactions();
            updateTopItems();
        }
        
        // Reset form
        setTimeout(() => {
            document.getElementById('jewelrySelect').value = '';
            document.getElementById('transactionForm').style.display = 'none';
            document.getElementById('availabilityStatus').innerHTML = '';
            document.getElementById('customerName').value = '';
            document.getElementById('customerEmail').value = '';
            document.getElementById('customerPhone').value = '';
            const pmEl = document.getElementById('paymentMethod');
            if (pmEl) {
                pmEl.value = '';
            }
            resultDiv.innerHTML = '';
            populateJewelrySelect();
        }, 5000);
    } catch (error) {
        console.error('Failed to create transaction via API', error);
        resultDiv.innerHTML = '<div class="result-message error">Transaction failed: ' +
            (error.message || 'Unknown error') + '</div>';
    }
}

// Monitor Records Functions
function showRecordType(type) {
    currentRecordType = type;
    
    // Update button states
    document.querySelectorAll('.record-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    applyFilters();
}

function populateFilterSelects() {
    const filterItem = document.getElementById('filterItem');
    const uniqueItems = [...new Set(inventory.map(item => item.name))];
    
    uniqueItems.forEach(itemName => {
        const option = document.createElement('option');
        option.value = itemName;
        option.textContent = itemName;
        filterItem.appendChild(option);
    });
}

function applyFilters() {
    const filterDate = document.getElementById('filterDate').value;
    const filterItem = document.getElementById('filterItem').value;
    const filterCustomer = document.getElementById('filterCustomer').value.toLowerCase();
    const recordsDisplay = document.getElementById('recordsDisplay');
    
    let filteredTransactions = [...transactions];
    
    // Apply filters
    if (filterDate) {
        filteredTransactions = filteredTransactions.filter(t => {
            const transactionDate = new Date(t.date).toISOString().split('T')[0];
            return transactionDate === filterDate;
        });
    }
    
    if (filterItem) {
        filteredTransactions = filteredTransactions.filter(t => t.itemName === filterItem);
    }
    
    if (filterCustomer) {
        filteredTransactions = filteredTransactions.filter(t => 
            t.customerName.toLowerCase().includes(filterCustomer)
        );
    }
    
    // Display based on record type
    if (currentRecordType === 'transactionHistory') {
        displayTransactionHistory(filteredTransactions);
    } else if (currentRecordType === 'salesReports') {
        displaySalesReports(filteredTransactions);
    } else if (currentRecordType === 'customerHistory') {
        displayCustomerHistory(filteredTransactions);
    }
}

function displayTransactionHistory(transactions) {
    const recordsDisplay = document.getElementById('recordsDisplay');
    
    if (transactions.length === 0) {
        recordsDisplay.innerHTML = '<p style="text-align: center; color: #999; padding: 40px;">No transactions found.</p>';
        return;
    }
    
    recordsDisplay.innerHTML = transactions.map(t => {
        const categoryImg = getCategoryImage(t.category);
        const categoryIcon = getCategoryIcon(t.category);
        return `
        <div class="record-item">
            <div class="record-item-header">
                <div class="record-item-image">
                    <img src="${categoryImg}" alt="${t.itemName}" class="transaction-item-image"
                         onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                    <div class="transaction-image-fallback" style="display:none;">
                        <span class="fallback-icon-small">${categoryIcon}</span>
                    </div>
                </div>
                <div class="record-item-content">
                    <h4>Transaction #${t.id}</h4>
                    <p><strong>Date:</strong> ${new Date(t.date).toLocaleString()}</p>
                    <p><strong>Item:</strong> ${t.itemName}</p>
                    <p><strong>Category:</strong> ${t.category.charAt(0).toUpperCase() + t.category.slice(1)}</p>
                    <p><strong>Quantity:</strong> ${t.quantity}</p>
                    <p><strong>Unit Price:</strong> $${t.unitPrice.toFixed(2)}</p>
                    <p><strong>Total:</strong> $${t.totalPrice.toFixed(2)}</p>
                    <p><strong>Customer:</strong> ${t.customerName}</p>
                    <p><strong>Payment:</strong> ${t.paymentMethod}</p>
                </div>
            </div>
        </div>
    `;
    }).join('');
}

function displaySalesReports(transactions) {
    const recordsDisplay = document.getElementById('recordsDisplay');
    
    if (transactions.length === 0) {
        recordsDisplay.innerHTML = '<p style="text-align: center; color: #999; padding: 40px;">No sales data found.</p>';
        return;
    }
    
    // Calculate totals
    const totalSales = transactions.reduce((sum, t) => sum + t.totalPrice, 0);
    const totalItems = transactions.reduce((sum, t) => sum + t.quantity, 0);
    const itemCounts = {};
    
    transactions.forEach(t => {
        itemCounts[t.itemName] = (itemCounts[t.itemName] || 0) + t.quantity;
    });
    
    const topItems = Object.entries(itemCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);
    
    recordsDisplay.innerHTML = `
        <div class="record-item" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border: none;">
            <h4 style="color: white;">Sales Summary</h4>
            <p><strong>Total Sales:</strong> $${totalSales.toFixed(2)}</p>
            <p><strong>Total Items Sold:</strong> ${totalItems}</p>
            <p><strong>Number of Transactions:</strong> ${transactions.length}</p>
            <p><strong>Average Transaction Value:</strong> $${(totalSales / transactions.length).toFixed(2)}</p>
        </div>
        <div class="record-item">
            <h4>Top Selling Items</h4>
            ${topItems.map(([item, qty]) => `<p><strong>${item}:</strong> ${qty} units sold</p>`).join('')}
        </div>
        ${transactions.map(t => `
            <div class="record-item">
                <p><strong>${t.itemName}</strong> - ${t.quantity} units - $${t.totalPrice.toFixed(2)}</p>
                <p style="font-size: 0.9em; color: #999;">${new Date(t.date).toLocaleString()}</p>
            </div>
        `).join('')}
    `;
}

function displayCustomerHistory(transactions) {
    const recordsDisplay = document.getElementById('recordsDisplay');
    
    if (transactions.length === 0) {
        recordsDisplay.innerHTML = '<p style="text-align: center; color: #999; padding: 40px;">No customer records found.</p>';
        return;
    }
    
    // Group by customer
    const customerMap = {};
    transactions.forEach(t => {
        if (!customerMap[t.customerName]) {
            customerMap[t.customerName] = {
                name: t.customerName,
                email: t.customerEmail,
                phone: t.customerPhone,
                transactions: [],
                totalSpent: 0
            };
        }
        customerMap[t.customerName].transactions.push(t);
        customerMap[t.customerName].totalSpent += t.totalPrice;
    });
    
    recordsDisplay.innerHTML = Object.values(customerMap).map(customer => `
        <div class="record-item">
            <h4>${customer.name}</h4>
            <p><strong>Email:</strong> ${customer.email || 'N/A'}</p>
            <p><strong>Phone:</strong> ${customer.phone || 'N/A'}</p>
            <p><strong>Total Spent:</strong> $${customer.totalSpent.toFixed(2)}</p>
            <p><strong>Number of Purchases:</strong> ${customer.transactions.length}</p>
            <details style="margin-top: 10px;">
                <summary style="cursor: pointer; color: #667eea; font-weight: 600;">View Transactions</summary>
                ${customer.transactions.map(t => `
                    <div style="margin-top: 10px; padding: 10px; background: white; border-radius: 5px;">
                        <p><strong>${t.itemName}</strong> - ${t.quantity} units - $${t.totalPrice.toFixed(2)}</p>
                        <p style="font-size: 0.85em; color: #999;">${new Date(t.date).toLocaleString()}</p>
                    </div>
                `).join('')}
            </details>
        </div>
    `).join('');
}

function exportData(format) {
    const filterDate = document.getElementById('filterDate').value;
    const filterItem = document.getElementById('filterItem').value;
    const filterCustomer = document.getElementById('filterCustomer').value.toLowerCase();
    
    let filteredTransactions = [...transactions];
    
    if (filterDate) {
        filteredTransactions = filteredTransactions.filter(t => {
            const transactionDate = new Date(t.date).toISOString().split('T')[0];
            return transactionDate === filterDate;
        });
    }
    
    if (filterItem) {
        filteredTransactions = filteredTransactions.filter(t => t.itemName === filterItem);
    }
    
    if (filterCustomer) {
        filteredTransactions = filteredTransactions.filter(t => 
            t.customerName.toLowerCase().includes(filterCustomer)
        );
    }
    
    if (format === 'pdf') {
        alert(`Exporting ${filteredTransactions.length} records to PDF...\n\n(In a real application, this would generate a PDF file)`);
    } else if (format === 'excel') {
        // Create CSV content
        const headers = ['ID', 'Date', 'Item', 'Category', 'Quantity', 'Unit Price', 'Total', 'Customer', 'Payment Method'];
        const csvContent = [
            headers.join(','),
            ...filteredTransactions.map(t => [
                t.id,
                new Date(t.date).toLocaleString(),
                `"${t.itemName}"`,
                t.category,
                t.quantity,
                t.unitPrice,
                t.totalPrice,
                `"${t.customerName}"`,
                t.paymentMethod
            ].join(','))
        ].join('\n');
        
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `jewelry_records_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
    }
}

// Inventory Functions
function updateInventoryDisplay() {
    const stockLevels = document.getElementById('stockLevels');
    
    if (inventory.length === 0) {
        stockLevels.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📦</div>
                <h3>No Items in Inventory</h3>
                <p>Add some items to get started</p>
            </div>
        `;
        return;
    }
    
    stockLevels.innerHTML = `
        <div class="inventory-grid">
            ${inventory.map(item => {
                const isLowStock = item.quantity <= LOW_STOCK_THRESHOLD;
                const categoryImg = getCategoryImage(item.category);
                const categoryIcon = getCategoryIcon(item.category);
                return `
                    <div class="inventory-item ${isLowStock ? 'low-stock' : ''}">
                        <div class="inventory-item-image-container">
                            <img src="${categoryImg}" alt="${item.name}" class="inventory-item-image"
                                 onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                            <div class="inventory-image-fallback" style="display:none;">
                                <span class="fallback-icon-large">${categoryIcon}</span>
                            </div>
                        </div>
                        <div class="inventory-item-details">
                            <div class="inventory-item-category">${item.category.charAt(0).toUpperCase() + item.category.slice(1)}</div>
                            <h3 class="inventory-item-name">${item.name}</h3>
                            <div class="inventory-item-price">$${item.price.toFixed(2)}</div>
                            <div class="inventory-item-stock">
                                <span class="stock-label">In Stock:</span>
                                <span class="stock-quantity ${isLowStock ? 'low' : ''}">${item.quantity} units</span>
                            </div>
                            <div class="inventory-actions">
                                <button class="quantity-btn add-btn" onclick="quickAddStock(${item.id})" title="Add 1 unit">
                                    <span>+ Add</span>
                                </button>
                                <button class="quantity-btn remove-btn" 
                                        onclick="quickRemoveStock(${item.id})" 
                                        title="Remove 1 unit" 
                                        ${item.quantity === 0 ? 'disabled' : ''}>
                                    <span>− Remove</span>
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

function quickAddStock(itemId) {
    const itemIndex = inventory.findIndex(i => i.id === itemId);
    if (itemIndex === -1) return;
    
    inventory[itemIndex].quantity += 1;
    localStorage.setItem('jewelryInventory', JSON.stringify(inventory));
    
    updateInventoryDisplay();
    
    // Update dashboard if visible
    if (document.getElementById('dashboardPage').style.display !== 'none') {
        updateDashboardStats();
        updateLowStockList();
    }
}

function quickRemoveStock(itemId) {
    const itemIndex = inventory.findIndex(i => i.id === itemId);
    if (itemIndex === -1) return;
    
    if (inventory[itemIndex].quantity <= 0) {
        alert('Cannot reduce stock below 0!');
        return;
    }
    
    inventory[itemIndex].quantity -= 1;
    localStorage.setItem('jewelryInventory', JSON.stringify(inventory));
    
    updateInventoryDisplay();
    
    // Update dashboard if visible
    if (document.getElementById('dashboardPage').style.display !== 'none') {
        updateDashboardStats();
        updateLowStockList();
    }
}

function saveInventoryChanges() {
    // Save current inventory state to localStorage
    localStorage.setItem('jewelryInventory', JSON.stringify(inventory));
    
    // Update inventory display
    updateInventoryDisplay();
    
    // Update dashboard stats
    updateDashboardStats();
    updateLowStockList();
    updateTopItems();
    
    // Show success notification
    const saveBtn = document.querySelector('.save-inventory-btn');
    const originalText = saveBtn.innerHTML;
    saveBtn.innerHTML = '<span class="save-icon">✅</span><span>Saved!</span>';
    saveBtn.style.background = 'linear-gradient(135deg, #28a745 0%, #20c997 100%)';
    
    // Reset button after 2 seconds
    setTimeout(() => {
        saveBtn.innerHTML = originalText;
        saveBtn.style.background = '';
    }, 2000);
    
    // Calculate and show total stocks
    const totalStocks = inventory.reduce((sum, item) => sum + item.quantity, 0);
    const totalItems = inventory.length;
    
    // Show confirmation message
    const notification = document.createElement('div');
    notification.className = 'save-notification';
    notification.innerHTML = `
        <div class="notification-content">
            <span class="notification-icon">✅</span>
            <div>
                <strong>Inventory Saved Successfully!</strong>
                <p>Total Items: ${totalItems} | Total Stock: ${totalStocks} units</p>
            </div>
        </div>
    `;
    document.body.appendChild(notification);
    
    // Remove notification after 3 seconds
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateY(-20px)';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

function exportStockReport(format) {
    if (format === 'pdf') {
        alert(`Exporting stock report to PDF...\n\n(In a real application, this would generate a PDF file)`);
    } else if (format === 'excel') {
        const headers = ['ID', 'Name', 'Category', 'Price', 'Quantity', 'Status'];
        const csvContent = [
            headers.join(','),
            ...inventory.map(item => [
                item.id,
                `"${item.name}"`,
                item.category,
                item.price,
                item.quantity,
                item.quantity <= LOW_STOCK_THRESHOLD ? 'Low Stock' : 'In Stock'
            ].join(','))
        ].join('\n');
        
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `stock_report_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
    }
}

// Stock Management Functions
function showStockAction(action) {
    currentStockAction = action;
    
    // Update button states
    document.querySelectorAll('.stock-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    // Show/hide forms
    document.getElementById('addStockForm').style.display = action === 'addStock' ? 'block' : 'none';
    document.getElementById('updateStockForm').style.display = action === 'updateStock' ? 'block' : 'none';
    document.getElementById('lowStockAlertSection').style.display = action === 'lowStockAlert' ? 'block' : 'none';
    
    if (action === 'updateStock') {
        populateUpdateSelect();
    } else if (action === 'lowStockAlert') {
        checkLowStock();
    }
}

async function saveNewItem() {
    const name = document.getElementById('newItemName').value;
    const category = document.getElementById('newItemCategory').value;
    const price = parseFloat(document.getElementById('newItemPrice').value);
    const quantity = parseInt(document.getElementById('newItemQuantity').value, 10);
    
    if (!name || !category || isNaN(price) || isNaN(quantity) || quantity < 0) {
        alert('Please fill in all fields with valid values!');
        return;
    }
    
    try {
        const response = await apiCreateItem({
            name: name,
            category: category,
            price: price,
            quantity: quantity
        });

        if (!response.success) {
            alert(response.error || 'Failed to save item.');
            return;
        }

        const created = response.data;
        const newItem = {
            id: Number(created.id),
            name: created.name,
            category: created.category,
            price: Number(created.price),
            quantity: Number(created.quantity)
        };
        
        inventory.push(newItem);
        localStorage.setItem('jewelryInventory', JSON.stringify(inventory));
        
        alert('  Item saved to inventory successfully!');
        
        // Reset form
        document.getElementById('newItemName').value = '';
        document.getElementById('newItemCategory').value = '';
        document.getElementById('newItemPrice').value = '';
        document.getElementById('newItemQuantity').value = '';
        
        // Update displays
        populateJewelrySelect();
        populateFilterSelects();
        updateInventoryDisplay();
        
        // Update dashboard if visible
        if (document.getElementById('dashboardPage').style.display !== 'none') {
            updateDashboardStats();
            updateLowStockList();
        }
    } catch (error) {
        console.error('Failed to save item via API', error);
        alert('Failed to save item: ' + error.message);
    }
}

function populateUpdateSelect() {
    const select = document.getElementById('updateItemSelect');
    select.innerHTML = '<option value="">-- Select Item --</option>';
    
    inventory.forEach(item => {
        const option = document.createElement('option');
        option.value = item.id;
        option.textContent = `${item.name} (Current: ${item.quantity} units)`;
        select.appendChild(option);
    });
}

function loadItemForUpdate() {
    const select = document.getElementById('updateItemSelect');
    const detailsDiv = document.getElementById('updateItemDetails');
    
    if (!select.value) {
        detailsDiv.style.display = 'none';
        return;
    }
    
    const item = inventory.find(i => i.id === parseInt(select.value));
    if (item) {
        document.getElementById('currentQuantity').textContent = `${item.quantity} units`;
        document.getElementById('quantityAdjustment').value = '';
        detailsDiv.style.display = 'block';
    }
}

function adjustStock() {
    const select = document.getElementById('updateItemSelect');
    const adjustment = parseInt(document.getElementById('quantityAdjustment').value);
    
    if (!select.value || isNaN(adjustment)) {
        alert('Please select an item and enter a valid adjustment value!');
        return;
    }
    
    const itemIndex = inventory.findIndex(i => i.id === parseInt(select.value));
    if (itemIndex === -1) return;
    
    const item = inventory[itemIndex];
    const newQuantity = item.quantity + adjustment;
    
    if (newQuantity < 0) {
        alert('Cannot reduce stock below 0!');
        return;
    }
    
    item.quantity = newQuantity;
    inventory[itemIndex] = item;
    localStorage.setItem('jewelryInventory', JSON.stringify(inventory));
    
    // Log stock change
    const stockLog = {
        itemId: item.id,
        itemName: item.name,
        previousQuantity: item.quantity - adjustment,
        newQuantity: item.quantity,
        adjustment: adjustment,
        date: new Date().toISOString()
    };
    
    alert(`✅ Stock updated successfully!\n\nItem: ${item.name}\nPrevious: ${stockLog.previousQuantity} units\nNew: ${item.quantity} units\nAdjustment: ${adjustment > 0 ? '+' : ''}${adjustment} units`);
    
    // Reset form
    select.value = '';
    document.getElementById('updateItemDetails').style.display = 'none';
    
    // Update displays
    populateJewelrySelect();
    populateUpdateSelect();
    updateInventoryDisplay();
    
    // Update dashboard if visible
    if (document.getElementById('dashboardPage').style.display !== 'none') {
        updateDashboardStats();
        updateLowStockList();
    }
}

function checkLowStock() {
    const lowStockItems = inventory.filter(item => item.quantity <= LOW_STOCK_THRESHOLD);
    const lowStockDiv = document.getElementById('lowStockItems');
    
    if (lowStockItems.length === 0) {
        lowStockDiv.innerHTML = '<p style="text-align: center; color: #999; padding: 20px;">✅ All items are well stocked!</p>';
        return;
    }
    
    lowStockDiv.innerHTML = lowStockItems.map(item => `
        <div class="low-stock-alert">
            <h4>⚠️ ${item.name}</h4>
            <p><strong>Category:</strong> ${item.category.charAt(0).toUpperCase() + item.category.slice(1)}</p>
            <p><strong>Current Stock:</strong> ${item.quantity} units</p>
            <p><strong>Threshold:</strong> ${LOW_STOCK_THRESHOLD} units</p>
            <p style="color: #f5576c; font-weight: 600;">Action Required: Restock needed!</p>
        </div>
    `).join('');
}

function sendAlertNotification() {
    const lowStockItems = inventory.filter(item => item.quantity <= LOW_STOCK_THRESHOLD);
    
    if (lowStockItems.length === 0) {
        alert('No low stock items to alert about!');
        return;
    }
    
    const itemNames = lowStockItems.map(item => item.name).join(', ');
    alert(`✅ Alert notification sent!\n\nLow stock items:\n${itemNames}\n\n(In a real application, this would send email/SMS notifications)`);
}

