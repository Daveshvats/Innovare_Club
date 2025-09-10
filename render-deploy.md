# Render.com Deployment Guide

## Cache Control Configuration for Render

### 1. Render Configuration
The `render.yaml` file has been created with proper cache control settings for Render deployment.

### 2. Environment Variables
Set these in your Render dashboard:
- `NODE_ENV=production`
- `PORT=10000` (or let Render assign automatically)
- `DATABASE_URL` (if using external database)

### 3. Build Configuration
```yaml
buildCommand: npm install && npm run build
startCommand: npm start
```

### 4. Cache Headers
Render will automatically apply the cache headers defined in `render.yaml`:
- **Static Assets**: 1 year cache with immutable flag
- **HTML Files**: No cache
- **API Routes**: No cache

### 5. Deployment Steps
1. Connect your GitHub repository to Render
2. Render will automatically detect the `render.yaml` file
3. Configure environment variables
4. Deploy

### 6. Custom Domain
1. Add your custom domain in Render dashboard
2. Configure DNS records as instructed
3. SSL will be automatically provisioned

### 7. Performance Monitoring
- Use Render's built-in metrics
- Monitor response times and cache hit rates
- Set up alerts for performance issues

## Cache Control Features

### Automatic Cache Invalidation
- Static assets are cached with content hashes
- HTML files bypass cache for fresh content
- API responses are never cached

### Browser Cache Control
- Service worker handles offline caching
- Cache version checking prevents stale content
- Automatic updates prompt users to refresh

### CDN Integration
- Render provides global CDN
- Static assets are served from edge locations
- Automatic cache invalidation on updates

## Troubleshooting

### Cache Issues
1. Check Render logs for cache header application
2. Verify environment variables are set correctly
3. Test with different browsers/incognito mode

### Performance Issues
1. Monitor Render metrics dashboard
2. Check CDN performance
3. Optimize bundle size

### Deployment Issues
1. Check build logs in Render dashboard
2. Verify all dependencies are installed
3. Ensure environment variables are configured

## Best Practices

### Development
- Test cache behavior in staging environment
- Use version control for cache version management
- Monitor cache hit rates

### Production
- Set up monitoring and alerting
- Regular performance audits
- Keep dependencies updated

### Maintenance
- Regular cache cleanup
- Monitor for stale content
- Update cache strategies as needed
