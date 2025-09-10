# Hostinger Deployment Guide

## Cache Control Configuration for Hostinger

### 1. Apache Configuration (.htaccess)
The `.htaccess` file has been created with proper cache control settings. Make sure to:
- Upload the `.htaccess` file to your public_html directory
- Ensure your hosting plan supports .htaccess files

### 2. File Structure
```
public_html/
├── .htaccess
├── index.html
├── assets/
│   ├── css/
│   ├── js/
│   └── images/
└── api/ (if using server-side rendering)
```

### 3. Cache Control Settings
- **Static Assets** (CSS, JS, images): Cached for 1 year with versioning
- **HTML Files**: No cache to ensure fresh content
- **API Responses**: No cache for real-time data

### 4. Deployment Steps
1. Build your project: `npm run build`
2. Upload the `dist/public` contents to `public_html`
3. Upload the `.htaccess` file to the root of `public_html`
4. Configure your domain to point to the correct directory

### 5. Environment Variables
Set these in your Hostinger control panel:
- `NODE_ENV=production`
- `VITE_API_URL=https://your-domain.com/api`

### 6. SSL Configuration
- Enable SSL certificate in Hostinger control panel
- Force HTTPS redirects (configured in .htaccess)

### 7. Performance Optimization
- Enable Gzip compression (configured in .htaccess)
- Use CDN if available
- Optimize images before upload

### 8. Monitoring
- Check browser developer tools for cache headers
- Monitor Core Web Vitals
- Test cache invalidation after updates

## Troubleshooting Cache Issues

### Clear Browser Cache
```javascript
// Add this to your browser console to clear cache
localStorage.clear();
sessionStorage.clear();
location.reload(true);
```

### Force Cache Refresh
1. Hard refresh: `Ctrl+F5` (Windows) or `Cmd+Shift+R` (Mac)
2. Clear browser data
3. Use incognito/private mode

### Verify Cache Headers
Check in browser developer tools:
1. Open Network tab
2. Reload page
3. Check response headers for Cache-Control

## Cache Busting Strategy

### Version-based Cache Busting
- Update `CACHE_VERSION` in `client/src/lib/cache-buster.ts`
- This will force cache refresh for all users

### File-based Cache Busting
- Vite automatically adds content hashes to filenames
- Static assets get unique names when content changes

### API Cache Busting
- API responses have no-cache headers
- Fresh data is fetched on each request
