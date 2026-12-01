# Icon Assets - Root Assets Folder

Place your tab bar icons in this directory: `frontend/assets/icons/`

## Required Icons (All JPG format)

You need 5 icons for the bottom dock navigation. **Use lowercase filenames:**

1. `settings.jpg` - Settings tab icon
2. `programs.jpg` - Programs tab icon  
3. `home.jpg` - Home tab icon (center tab)
4. `planning.jpg` - Planning tab icon
5. `social.jpg` - Social tab icon

## Icon Specifications

### Format
- **Format**: JPG or PNG (JPG recommended for simplicity)
- **Background**: Can be transparent (PNG) or solid color (JPG)

### Size Recommendations

**For best quality, use larger source images:**
- **Recommended**: **256x256 pixels** or **128x128 pixels**
- The app will automatically scale them down to 32x32 for display
- Larger source = better quality when scaled down

**Why larger is better:**
- Icons display at 32x32 points in the UI
- Using 256x256 source images gives 8x resolution for crisp rendering
- Even on high-DPI displays, they'll look sharp

### Design Guidelines

- Keep icons simple and recognizable
- Use consistent style across all icons
- Ensure icons are centered in the canvas
- Leave some padding around the icon (don't fill entire canvas)
- Consider both active and inactive states (opacity will be applied automatically)

### File Naming

**Important:** Use lowercase filenames for consistency:
- ✅ `settings.jpg`
- ✅ `programs.jpg`
- ✅ `home.jpg`
- ✅ `planning.jpg`
- ✅ `social.jpg`

### Current Implementation

The Dashboard component will:
- Display icons at 32x32 points (scaled from your source image)
- Apply 50% opacity to inactive tabs
- Apply 100% opacity to active tab
- Show icon above label text

## Example Structure

```
frontend/assets/icons/
├── settings.jpg    (256x256px recommended)
├── programs.jpg    (256x256px recommended)
├── home.jpg        (256x256px recommended)
├── planning.jpg    (256x256px recommended)
└── social.jpg      (256x256px recommended)
```

## Converting Your Icons

If you have icons in other formats or sizes:

1. **Convert to JPG**: Use any image editor (Photoshop, GIMP, online converters)
2. **Resize to 256x256**: This gives best quality when scaled down
3. **Save with lowercase filename**: `settings.jpg`, `programs.jpg`, etc.
4. **Place in**: `frontend/assets/icons/` folder

## Testing

After adding your icons, restart the frontend dev server:
```bash
cd frontend
npm run web -- --clear
```

The icons should now load properly!

