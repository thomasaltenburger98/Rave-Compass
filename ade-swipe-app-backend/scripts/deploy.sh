#!/bin/bash

# Production deployment script for Railway

echo "🚀 Starting production deployment..."

# Generate Prisma client
echo "📦 Generating Prisma client..."
npx prisma generate

# Run database migrations
echo "🗄️ Running database migrations..."
npx prisma migrate deploy

# Seed database if needed (optional - comment out after first deploy)
echo "🌱 Seeding database..."
npx prisma db seed

echo "✅ Deployment preparation complete!"