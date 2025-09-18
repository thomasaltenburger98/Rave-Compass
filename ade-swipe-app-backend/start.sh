#!/bin/bash

# Production start script for Railway deployment
echo "🚀 Starting ADE Swipe Backend..."

# Ensure Prisma client is generated
echo "📦 Generating Prisma client..."
npx prisma generate

# Run database migrations
echo "🗄️ Running database migrations..."
npx prisma migrate deploy

# Start the application
echo "🎯 Starting NestJS application..."
npm run start:prod