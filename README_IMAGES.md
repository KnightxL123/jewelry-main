# How to Add Images to Your Jewelry Store System

## Quick Start

1. **Create an `images` folder** in your project directory
2. **Download images** from free sources (see below)
3. **Place images** in the `images` folder
4. **Images will automatically load** - the system is already configured!

## Folder Structure

```
Jewelry/
├── images/
│   ├── logo.png (or .jpg, .svg)
│   ├── login-bg.jpg
│   ├── dashboard-bg.jpg
│   ├── jewelry-items/
│   │   ├── ring.jpg
│   │   ├── necklace.jpg
│   │   ├── bracelet.jpg
│   │   ├── earring.jpg
│   │   └── watch.jpg
│   └── icons/
│       ├── transaction.png
│       ├── inventory.png
│       └── reports.png
├── index.html
├── styles.css
└── script.js
```

## Free Image Sources

### 1. **Unsplash** (https://unsplash.com)
- Search: "jewelry", "diamond ring", "gold necklace"
- Free, high-quality photos
- No attribution required

### 2. **Pexels** (https://www.pexels.com)
- Search: "jewelry store", "diamond", "gold"
- Free stock photos
- Great for backgrounds

### 3. **Pixabay** (https://pixabay.com)
- Search: "jewelry", "gemstone", "diamond"
- Free images and vectors
- No attribution needed

### 4. **Flaticon** (https://www.flaticon.com)
- Search: "jewelry", "diamond", "ring"
- Free icons (with attribution)
- Perfect for logos and icons

### 5. **Freepik** (https://www.freepik.com)
- Search: "jewelry store", "diamond ring"
- Free vectors and photos
- Great for graphics

## Recommended Image Sizes

- **Logo**: 200x200px (PNG with transparent background)
- **Background images**: 1920x1080px (JPG)
- **Jewelry item images**: 400x400px (JPG)
- **Icons**: 64x64px or 128x128px (PNG)

## Image Naming Convention

Use lowercase with hyphens:
- `logo.png`
- `login-background.jpg`
- `diamond-ring.jpg`
- `gold-necklace.jpg`

## How It Works

The system uses a fallback system:
1. First tries to load from `images/` folder
2. If not found, uses placeholder images from placeholder services
3. If that fails, shows emoji icons as backup

## Quick Image Setup

1. Create the folder: `mkdir images`
2. Download a logo and save as `images/logo.png`
3. Download a background and save as `images/login-bg.jpg`
4. The system will automatically use them!

## Tips

- Use **PNG** for logos (transparent background)
- Use **JPG** for photos (smaller file size)
- Compress images before uploading (use TinyPNG.com)
- Keep file sizes under 500KB for fast loading

