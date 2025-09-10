# Database Migration Guide - Enhanced Authentication System

## Overview

This guide provides step-by-step instructions for migrating the existing User model to support the new guest account authentication system while maintaining backward compatibility.

## Current vs Enhanced Schema Comparison

### Current User Model
```prisma
model User {
  id           String            @id @default(cuid())
  email        String            @unique
  passwordHash String
  createdAt    DateTime          @default(now())
  updatedAt    DateTime          @updatedAt
  // ... existing relations
}
```

### Enhanced User Model
```prisma
model User {
  id                String               @id @default(cuid())
  
  // Guest Account Support (NEW)
  isGuest           Boolean              @default(true)
  guestUuid         String?              @unique
  
  // Traditional Authentication (MODIFIED)
  email             String?              @unique  // Now optional
  emailVerified     Boolean              @default(false)  // NEW
  passwordHash      String?              // Now optional
  
  // External Authentication (NEW)
  socialAccounts    SocialAccount[]
  
  // Account Management (NEW)
  accountStatus     AccountStatus        @default(ACTIVE)
  lastLoginAt       DateTime?
  
  // Existing fields (UNCHANGED)
  createdAt         DateTime             @default(now())
  updatedAt         DateTime             @updatedAt
  // ... existing relations unchanged
  
  // New Relations
  refreshTokens     RefreshToken[]
  auditLogs         UserAuditLog[]
}
```

## Migration Strategy

### Phase 1: Schema Preparation

#### Step 1: Create New Enums
```sql
-- Create new enums
CREATE TYPE "AuthProvider" AS ENUM ('GOOGLE', 'APPLE', 'FACEBOOK');
CREATE TYPE "AccountStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'DELETED');
CREATE TYPE "AuditAction" AS ENUM (
  'GUEST_ACCOUNT_CREATED',
  'EMAIL_REGISTERED', 
  'SOCIAL_ACCOUNT_LINKED',
  'LOGIN',
  'LOGOUT',
  'TOKEN_REFRESH',
  'ACCOUNT_UPGRADE',
  'PASSWORD_RESET',
  'EMAIL_VERIFIED'
);
```

#### Step 2: Create New Tables
```sql
-- Create SocialAccount table
CREATE TABLE "SocialAccount" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "provider" "AuthProvider" NOT NULL,
    "providerId" TEXT NOT NULL,
    "email" TEXT,
    "displayName" TEXT,
    "avatar" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SocialAccount_pkey" PRIMARY KEY ("id")
);

-- Create RefreshToken table
CREATE TABLE "RefreshToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "isRevoked" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RefreshToken_pkey" PRIMARY KEY ("id")
);

-- Create UserAuditLog table
CREATE TABLE "UserAuditLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "action" "AuditAction" NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserAuditLog_pkey" PRIMARY KEY ("id")
);
```

#### Step 3: Create Indexes and Constraints
```sql
-- SocialAccount indexes and constraints
CREATE UNIQUE INDEX "SocialAccount_provider_providerId_key" ON "SocialAccount"("provider", "providerId");
CREATE INDEX "SocialAccount_userId_idx" ON "SocialAccount"("userId");

-- RefreshToken indexes and constraints
CREATE UNIQUE INDEX "RefreshToken_token_key" ON "RefreshToken"("token");
CREATE INDEX "RefreshToken_userId_idx" ON "RefreshToken"("userId");
CREATE INDEX "RefreshToken_token_idx" ON "RefreshToken"("token");

-- UserAuditLog indexes
CREATE INDEX "UserAuditLog_userId_idx" ON "UserAuditLog"("userId");
CREATE INDEX "UserAuditLog_createdAt_idx" ON "UserAuditLog"("createdAt");

-- Foreign key constraints
ALTER TABLE "SocialAccount" ADD CONSTRAINT "SocialAccount_userId_fkey" 
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "RefreshToken" ADD CONSTRAINT "RefreshToken_userId_fkey" 
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "UserAuditLog" ADD CONSTRAINT "UserAuditLog_userId_fkey" 
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
```

### Phase 2: User Table Migration

#### Step 4: Add New Columns to User Table
```sql
-- Add new columns to existing User table
ALTER TABLE "User" 
ADD COLUMN "isGuest" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "guestUuid" TEXT,
ADD COLUMN "emailVerified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "accountStatus" "AccountStatus" NOT NULL DEFAULT 'ACTIVE',
ADD COLUMN "lastLoginAt" TIMESTAMP(3);

-- Make email and passwordHash optional for guest accounts
ALTER TABLE "User" ALTER COLUMN "email" DROP NOT NULL;
ALTER TABLE "User" ALTER COLUMN "passwordHash" DROP NOT NULL;

-- Add unique constraint for guestUuid
CREATE UNIQUE INDEX "User_guestUuid_key" ON "User"("guestUuid");
```

#### Step 5: Migrate Existing Data
```sql
-- Mark existing users as non-guest registered users
UPDATE "User" 
SET 
    "isGuest" = false,
    "emailVerified" = true,  -- Assume existing users are verified
    "accountStatus" = 'ACTIVE',
    "lastLoginAt" = "updatedAt"  -- Use updatedAt as approximation
WHERE "email" IS NOT NULL;

-- Create audit log entries for existing users
INSERT INTO "UserAuditLog" ("userId", "action", "createdAt")
SELECT "id", 'EMAIL_REGISTERED', "createdAt"
FROM "User" 
WHERE "isGuest" = false;
```

### Phase 3: Data Validation

#### Step 6: Validate Migration
```sql
-- Check that all users have either email or guestUuid
SELECT COUNT(*) as invalid_users
FROM "User" 
WHERE ("email" IS NULL AND "guestUuid" IS NULL) 
   OR ("isGuest" = true AND "email" IS NOT NULL AND "guestUuid" IS NULL);

-- Verify existing users are properly marked
SELECT 
    COUNT(*) as total_users,
    SUM(CASE WHEN "isGuest" = true THEN 1 ELSE 0 END) as guest_users,
    SUM(CASE WHEN "isGuest" = false THEN 1 ELSE 0 END) as registered_users
FROM "User";

-- Check for orphaned records
SELECT 'SocialAccount' as table_name, COUNT(*) as orphaned
FROM "SocialAccount" s
LEFT JOIN "User" u ON s."userId" = u."id"
WHERE u."id" IS NULL

UNION ALL

SELECT 'RefreshToken' as table_name, COUNT(*) as orphaned
FROM "RefreshToken" r
LEFT JOIN "User" u ON r."userId" = u."id"
WHERE u."id" IS NULL;
```

## Prisma Schema Update

### Step 7: Update schema.prisma
```prisma
// Updated Prisma schema
model User {
  id                String               @id @default(cuid())
  
  // Guest Account Support
  isGuest           Boolean              @default(true)
  guestUuid         String?              @unique
  
  // Traditional Authentication
  email             String?              @unique
  emailVerified     Boolean              @default(false)
  passwordHash      String?
  
  // External Authentication
  socialAccounts    SocialAccount[]
  
  // Account Management
  accountStatus     AccountStatus        @default(ACTIVE)
  createdAt         DateTime             @default(now())
  updatedAt         DateTime             @updatedAt
  lastLoginAt       DateTime?
  
  // Existing Relations (unchanged)
  profile           UserGenreProfile?
  latitude          Float?
  longitude         Float?
  feedbacks         Feedback[]
  EventComment      EventComment[]
  etas              ETA[]
  
  // New Relations
  refreshTokens     RefreshToken[]
  auditLogs         UserAuditLog[]
}

model SocialAccount {
  id           String       @id @default(cuid())
  userId       String
  provider     AuthProvider
  providerId   String
  email        String?
  displayName  String?
  avatar       String?
  createdAt    DateTime     @default(now())
  updatedAt    DateTime     @updatedAt
  
  user         User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@unique([provider, providerId])
  @@index([userId])
}

model RefreshToken {
  id          String    @id @default(cuid())
  userId      String
  token       String    @unique
  expiresAt   DateTime
  isRevoked   Boolean   @default(false)
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  
  user        User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@index([userId])
  @@index([token])
}

model UserAuditLog {
  id        String         @id @default(cuid())
  userId    String
  action    AuditAction
  ipAddress String?
  userAgent String?
  metadata  Json?
  createdAt DateTime       @default(now())
  
  user      User           @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@index([userId])
  @@index([createdAt])
}

enum AuthProvider {
  GOOGLE
  APPLE
  FACEBOOK
}

enum AccountStatus {
  ACTIVE
  SUSPENDED
  DELETED
}

enum AuditAction {
  GUEST_ACCOUNT_CREATED
  EMAIL_REGISTERED
  SOCIAL_ACCOUNT_LINKED
  LOGIN
  LOGOUT
  TOKEN_REFRESH
  ACCOUNT_UPGRADE
  PASSWORD_RESET
  EMAIL_VERIFIED
}
```

### Step 8: Generate and Apply Migration
```bash
# Generate the migration
npx prisma migrate dev --name add-guest-account-support

# Apply to production (when ready)
npx prisma migrate deploy
```

## Rollback Strategy

### Emergency Rollback (if needed)
```sql
-- Remove new columns (DESTRUCTIVE - will lose guest account data)
ALTER TABLE "User" 
DROP COLUMN "isGuest",
DROP COLUMN "guestUuid", 
DROP COLUMN "emailVerified",
DROP COLUMN "accountStatus",
DROP COLUMN "lastLoginAt";

-- Make email and passwordHash required again
ALTER TABLE "User" ALTER COLUMN "email" SET NOT NULL;
ALTER TABLE "User" ALTER COLUMN "passwordHash" SET NOT NULL;

-- Drop new tables
DROP TABLE "UserAuditLog";
DROP TABLE "RefreshToken";
DROP TABLE "SocialAccount";

-- Drop new enums
DROP TYPE "AuditAction";
DROP TYPE "AccountStatus";
DROP TYPE "AuthProvider";
```

## Testing Migration

### Pre-Migration Tests
```bash
# Backup database
pg_dump $DATABASE_URL > backup_pre_migration.sql

# Count existing users
psql $DATABASE_URL -c "SELECT COUNT(*) FROM \"User\";"

# Verify data integrity
psql $DATABASE_URL -c "SELECT COUNT(*) FROM \"User\" WHERE \"email\" IS NULL OR \"passwordHash\" IS NULL;"
```

### Post-Migration Tests
```bash
# Verify migration completed
psql $DATABASE_URL -c "SELECT COUNT(*) FROM \"User\" WHERE \"isGuest\" = false;"

# Check new tables exist
psql $DATABASE_URL -c "\dt" | grep -E "(SocialAccount|RefreshToken|UserAuditLog)"

# Test creating a guest user
psql $DATABASE_URL -c "INSERT INTO \"User\" (\"id\", \"guestUuid\", \"isGuest\") VALUES ('test-guest-1', 'uuid-test-123', true);"

# Clean up test data
psql $DATABASE_URL -c "DELETE FROM \"User\" WHERE \"id\" = 'test-guest-1';"
```

## Performance Considerations

### Indexing Strategy
- **User.guestUuid**: Unique index for fast guest lookups
- **RefreshToken.token**: Index for token validation
- **UserAuditLog.createdAt**: Index for audit queries and cleanup
- **SocialAccount.provider + providerId**: Composite unique index

### Query Optimization
```sql
-- Optimize user authentication queries
EXPLAIN ANALYZE SELECT * FROM "User" WHERE "email" = 'test@example.com' AND "isGuest" = false;

-- Optimize guest account queries  
EXPLAIN ANALYZE SELECT * FROM "User" WHERE "guestUuid" = 'uuid-123' AND "isGuest" = true;

-- Optimize token validation
EXPLAIN ANALYZE SELECT u.* FROM "User" u 
JOIN "RefreshToken" rt ON u."id" = rt."userId" 
WHERE rt."token" = 'token-hash' AND rt."isRevoked" = false AND rt."expiresAt" > NOW();
```

## Monitoring and Alerts

### Post-Migration Monitoring
```sql
-- Monitor migration health
SELECT 
    'Total Users' as metric,
    COUNT(*) as value
FROM "User"

UNION ALL

SELECT 
    'Guest Users' as metric,
    COUNT(*) as value
FROM "User" 
WHERE "isGuest" = true

UNION ALL

SELECT 
    'Invalid Users' as metric,
    COUNT(*) as value
FROM "User" 
WHERE ("email" IS NULL AND "guestUuid" IS NULL);
```

### Set Up Alerts
- Monitor for users with neither email nor guestUuid
- Alert on failed token validations
- Monitor audit log growth rate
- Track guest account creation rate

## Troubleshooting

### Common Issues

#### 1. Migration Fails Due to Existing Null Values
```sql
-- Check for problematic records
SELECT * FROM "User" WHERE "email" IS NULL;

-- Clean up if necessary (BE VERY CAREFUL)
DELETE FROM "User" WHERE "email" IS NULL AND "createdAt" < NOW() - INTERVAL '1 day';
```

#### 2. Foreign Key Constraint Violations
```sql
-- Check for orphaned records before adding constraints
SELECT COUNT(*) FROM "Feedback" f
LEFT JOIN "User" u ON f."userId" = u."id"
WHERE u."id" IS NULL;
```

#### 3. Performance Issues After Migration
```sql
-- Analyze table statistics
ANALYZE "User";
ANALYZE "SocialAccount"; 
ANALYZE "RefreshToken";
ANALYZE "UserAuditLog";

-- Check for missing indexes
SELECT schemaname, tablename, attname, n_distinct, correlation 
FROM pg_stats 
WHERE tablename IN ('User', 'SocialAccount', 'RefreshToken', 'UserAuditLog');
```

This migration guide ensures a safe and comprehensive upgrade to the enhanced authentication system while maintaining data integrity and system availability.