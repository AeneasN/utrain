# Icon Assets

Place your tab bar icons in this directory.

## Required Icons

You need 5 icons for the bottom dock navigation:

1. `settings.png` - Settings tab icon
2. `programs.png` - Programs tab icon  
3. `home.png` - Home tab icon (center tab)
4. `planning.png` - Planning tab icon
5. `social.png` - Social tab icon

## Icon Specifications

### Recommended Format
- **Format**: PNG (with transparency) or SVG
- **Best**: SVG for scalability, or PNG with alpha channel

### Size Recommendations

For React Native/Expo tab bar icons:

**Option 1: Single PNG (Recommended for simplicity)**
- Size: **64x64 pixels** (will scale automatically)
- Format: PNG with transparency
- Color: Use a single color that will work with light/dark themes
- Background: Transparent

**Option 2: Multiple resolutions (for best quality)**
- Base: **32x32 points** (32x32px @1x)
- @2x: **64x64 pixels** (for retina displays)
- @3x: **96x96 pixels** (for high-DPI displays)
- Naming: `icon.png`, `icon@2x.png`, `icon@3x.png`

**Option 3: SVG (Best for scalability)**
- Size: **32x32 viewBox** (or similar)
- Format: SVG
- Note: You may need to convert to PNG for React Native compatibility

### Design Guidelines

- Keep icons simple and recognizable
- Use consistent stroke width (2-3px recommended)
- Ensure icons are centered in the canvas
- Leave some padding around the icon (don't fill entire canvas)
- Consider both active and inactive states (opacity will be applied automatically)

### Current Implementation

The Dashboard component will:
- Display icons at 28x28 points (scaled automatically)
- Apply 50% opacity to inactive tabs
- Apply 100% opacity to active tab
- Show icon above label text

## Example Structure

```
src/assets/icons/
├── settings.png    (64x64px, transparent PNG)
├── programs.png    (64x64px, transparent PNG)
├── home.png        (64x64px, transparent PNG)
├── planning.png    (64x64px, transparent PNG)
└── social.png      (64x64px, transparent PNG)
```

## Testing

After adding your icons, the Dashboard component will automatically load them.
If an icon is missing, you'll see an error - make sure all 5 icons are present.

