# Railway Deployment Guide

## Quick Deploy to Railway

1. **Sign up for Railway**
   - Visit [railway.app](https://railway.app)
   - Sign up with GitHub

2. **Deploy from GitHub**
   - Click "Deploy from GitHub repo"
   - Select your main repository (`ADE-Swipe-Festival-App`)
   - Railway will auto-detect the Dockerfile in the backend folder

3. **Add Database Services**
   - In your project dashboard, click "Add Service"
   - Add PostgreSQL database
   - Add Redis database

4. **Set Environment Variables**
   ```
   # Required to boot:
   DATABASE_URL → ${{Postgres.DATABASE_URL}}  # Add Postgres service and expose to backend
   JWT_SECRET=your-secure-32+char-secret

   # Optional (feature toggles; app degrades gracefully when absent):
   REDIS_URL → ${{Redis.REDIS_URL}}          # Only if you add Redis
   OPENAI_API_KEY=sk-...                     # GPT-based enrichment
   LASTFM_API_KEY=...                        # Last.fm metadata
   MUSICBRAINZ_APP=YourApp/1.0 (you@example.com)
   DISCOGS_TOKEN=...
   DEEZER_APP_ID=...
   DEEZER_SECRET=...

   # Defaults provided; override if needed:
   NODE_ENV=production
   JWT_EXPIRATION=7d
   PORT → ${{PORT}}
   ```

5. **Deploy & Migrate**
   - Railway will automatically build and deploy
   - Migrations run automatically on boot. For manual control, from the console:
     ```bash
     npx prisma migrate deploy
     # optional (first-time seed)
     npx prisma db seed
     ```

## Monorepo Configuration

Your deployment is configured with multiple fallback methods:

1. **railway.toml** (in project root): Primary Railway configuration
2. **nixpacks.toml** (in backend folder): Alternative build configuration
3. **start.sh** (in backend folder): Fallback start script

Railway will automatically:
- Use the root `railway.toml` to identify backend directory
- Build only the backend portion using nixpacks configuration
- Start using the most appropriate method available

## Alternative: Manual Deployment

If you prefer manual control:

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Navigate to backend folder
cd ade-swipe-app-backend

# Initialize project
railway init

# Link to existing project
railway link

# Deploy
railway up
```

## Cost Estimation

- **Free Tier**: $5 monthly credit (sufficient for MVP testing)
- **Paid**: ~$5-10/month for low-traffic production app
  - Web service: $5/month
  - PostgreSQL: $3/month
  - Redis: $3/month

## Health Check

Your app includes a health check endpoint at `/health`. Railway will use this to monitor your service.

## Domain Setup

Railway provides a generated domain like `yourapp.railway.app`. You can add a custom domain in the project settings.

## Monitoring

Railway dashboard provides:
- Real-time logs
- Metrics (CPU, memory, network)
- Environment variable management
- Service restarts

## Troubleshooting

- **"Script start.sh not found"**: Fixed with multiple config files (railway.toml, nixpacks.toml, start.sh)
- **Build fails**: Check Dockerfile and ensure all dependencies are listed
- **Database connection fails**: Verify DATABASE_URL is set correctly
- **Service won't start**: Check logs in Railway dashboard
- **Migrations fail**: Run `railway run npx prisma migrate deploy` manually
- **Config not detected**: Railway should now detect configuration from multiple sources

## Environment Variables Reference

Copy `.env.production` template and set these in Railway dashboard:

| Variable          | Example                      | Required |
|-------------------|------------------------------|----------|
| DATABASE_URL      | Auto-generated (Postgres)     | ✅       |
| JWT_SECRET        | 32+ char random string        | ✅       |
| PORT              | Auto-generated                | Default  |
| NODE_ENV          | production                    | Default  |
| REDIS_URL         | Auto-generated (Redis)        | Optional |
| OPENAI_API_KEY    | sk-...                        | Optional |
| LASTFM_API_KEY    | your-key                      | Optional |
| MUSICBRAINZ_APP   | YourApp/1.0 (you@example.com) | Optional |
| DISCOGS_TOKEN     | your-token                    | Optional |
| DEEZER_APP_ID     | your-id                       | Optional |
| DEEZER_SECRET     | your-secret                   | Optional |
