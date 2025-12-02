# Icon & Background Replacement Guide

All icons and the login page background in the application can now be easily replaced with images. Simply update the `src` attribute of the `<img>` tag to point to your image file.

## Login Page Background

Find the login background image in `index.html` (around line 11-13):
- **Login Background**: Look for `<div class="login-background">` → Update the `src` in the `<img class="login-bg-img">` tag

### Example:
```html
<div class="login-background">
    <img src="images/my-background.jpg" alt="Login Background" class="login-bg-img" onerror="this.style.display='none';">
</div>
```

**Note**: If the image `src` is empty or the image fails to load, the gradient background will automatically display as a fallback.

## How to Change Icons

### 1. Dashboard Stat Cards
Find the stat card icons in `index.html` (around line 70-100):
- **Revenue Icon**: Look for `<div class="stat-card revenue">` → Update the `src` in the `<img>` tag
- **Transactions Icon**: Look for `<div class="stat-card transactions">` → Update the `src` in the `<img>` tag
- **Inventory Icon**: Look for `<div class="stat-card inventory">` → Update the `src` in the `<img>` tag
- **Low Stock Icon**: Look for `<div class="stat-card low-stock">` → Update the `src` in the `<img>` tag

### 2. Quick Action Buttons
Find the quick action buttons (around line 107-123):
- **New Sale**: Update `src` in the action-icon img tag
- **View Reports**: Update `src` in the action-icon img tag
- **Check Stock**: Update `src` in the action-icon img tag
- **Add Item**: Update `src` in the action-icon img tag

### 3. Main Menu Buttons
Find the action buttons (around line 166-191):
- **New Transaction**: Update `src` in the btn-icon img tag
- **Monitor Records**: Update `src` in the btn-icon img tag
- **Check Stock**: Update `src` in the btn-icon img tag
- **Stock Management**: Update `src` in the btn-icon img tag
- **Back to Dashboard**: Update `src` in the btn-icon img tag

### 4. Section Headers
Find the section headers:
- **Transaction Section** (line ~198): Update `src` in the section-icon-img tag
- **Monitor Section** (line ~262): Update `src` in the section-icon-img tag
- **Inventory Section** (line ~305): Update `src` in the section-icon-img tag
- **Stock Management Section** (line ~325): Update `src` in the section-icon-img tag

## Example

To change the Revenue icon, find this code:
```html
<div class="stat-icon">
    <img src="" alt="Revenue" class="icon-img" onerror="...">
    <span class="icon-fallback">💰</span>
</div>
```

And change it to:
```html
<div class="stat-icon">
    <img src="images/my-revenue-icon.png" alt="Revenue" class="icon-img" onerror="...">
    <span class="icon-fallback">💰</span>
</div>
```

## Fallback Behavior

- If the image `src` is empty or the image fails to load, the emoji icon will automatically display
- Images are automatically sized to fit their containers
- All images use `object-fit: cover` to maintain aspect ratio

## Image Recommendations

- **Size**: Icons work best with square images (1:1 aspect ratio)
- **Format**: PNG, JPG, or SVG files
- **Size**: 
  - Stat icons: ~80x80px recommended
  - Action icons: ~60x60px recommended
  - Button icons: ~80x80px recommended
  - Section icons: ~40x40px recommended
  - Login background: Full screen size (1920x1080px or larger recommended)

