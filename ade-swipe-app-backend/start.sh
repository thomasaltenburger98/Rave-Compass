#!/bin/bash

# Production start script for Railway deployment
echo "🚀 Starting ADE Swipe Backend..."

# Install dependencies (if not already done)
echo "📦 Installing dependencies..."
npm ci

# Generate Prisma client
echo "📦 Generating Prisma client..."
npx prisma generate

# Build the application
echo "🔨 Building application..."
npm run build

# Verify build output
if [ ! -f "dist/main.js" ]; then
    echo "❌ Build failed - dist/main.js not found"
    exit 1
fi
echo "✅ Build successful - dist/main.js created"

# Run database migrations
echo "🗄️ Running database migrations..."
npx prisma migrate deploy

# Seed database with initial data
echo "🌱 Seeding database..."
npx prisma db seed

# Start the application
echo "🎯 Starting NestJS application..."
npm run start:prod