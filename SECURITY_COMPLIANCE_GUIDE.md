# Security & GDPR Compliance Guide - Enhanced Authentication System

## Overview

This document provides comprehensive security implementation guidelines and GDPR compliance measures for the enhanced authentication system, ensuring the highest standards of data protection and user privacy.

## Security Architecture

### Threat Model

#### Identified Threats
1. **Token Theft**: Malicious access to JWT tokens
2. **Session Hijacking**: Unauthorized session takeover
3. **Man-in-the-Middle Attacks**: Interception of authentication data
4. **Brute Force Attacks**: Systematic password/token guessing
5. **Data Breaches**: Unauthorized access to user data
6. **Account Enumeration**: Discovery of valid user accounts
7. **Social Engineering**: Manipulation of social authentication flows

#### Attack Vectors
- Network interception (MITM)
- Mobile device compromise
- Malicious apps with storage access
- API endpoint abuse
- Social authentication manipulation
- Database injection attacks

### Security Controls Implementation

#### 1. Transport Layer Security

```typescript
// Enhanced CORS and Security Headers Configuration
// src/main.ts (Updated)
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    httpsOptions: process.env.NODE_ENV === 'production' ? {
      // SSL certificate configuration for production
      key: process.env.SSL_PRIVATE_KEY,
      cert: process.env.SSL_CERTIFICATE,
    } : undefined,
  });
  
  // Security headers
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "https:"],
        connectSrc: ["'self'", "https://api.google.com", "https://appleid.apple.com"],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        mediaSrc: ["'self'"],
        frameSrc: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: { policy: "require-corp" },
    crossOriginOpenerPolicy: { policy: "same-origin" },
    crossOriginResourcePolicy: { policy: "same-site" },
    dnsPrefetchControl: { allow: false },
    frameguard: { action: "deny" },
    hidePoweredBy: true,
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true
    },
    ieNoOpen: true,
    noSniff: true,
    originAgentCluster: true,
    permittedCrossDomainPolicies: false,
    referrerPolicy: { policy: "no-referrer" },
    xssFilter: true,
  }));
  
  // Rate limiting
  app.use('/api/auth', rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: process.env.NODE_ENV === 'production' ? 5 : 100, // Limit each IP
    message: 'Too many authentication attempts, please try again later',
    standardHeaders: true,
    legacyHeaders: false,
  }));
  
  // Enhanced CORS
  app.enableCors({
    origin: process.env.NODE_ENV === 'production' 
      ? process.env.ALLOWED_ORIGINS?.split(',') || []
      : true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    credentials: true,
    maxAge: 86400, // 24 hours
    optionsSuccessStatus: 200,
  });
  
  // Request size limits
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ limit: '10mb', extended: true }));
  
  // Global prefix
  app.setGlobalPrefix('api', {
    exclude: ['health'],
  });
  
  const port = process.env.PORT || 3000;
  await app.listen(port);
  
  Logger.log(`🚀 Application is running on: https://localhost:${port}`, 'Bootstrap');
}
bootstrap();
```

#### 2. JWT Security Configuration

```typescript
// Enhanced JWT Configuration
// src/auth/auth.module.ts (Security focused)
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

@Module({
  imports: [
    PassportModule.register({ 
      defaultStrategy: 'jwt',
      property: 'user',
      session: false 
    }),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const secret = configService.get<string>('JWT_SECRET');
        
        // Validate JWT secret strength
        if (!secret || secret.length < 32) {
          throw new Error('JWT_SECRET must be at least 32 characters long');
        }
        
        return {
          secret: secret,
          signOptions: { 
            expiresIn: '15m',
            issuer: 'ade-swipe-app',
            audience: 'ade-swipe-app',
            algorithm: 'HS256',
            notBefore: '0s',
          },
          verifyOptions: {
            issuer: 'ade-swipe-app',
            audience: 'ade-swipe-app',
            algorithms: ['HS256'],
            clockTolerance: 30, // 30 seconds clock skew tolerance
          }
        };
      },
    }),
  ],
  // ... rest of module configuration
})
export class AuthModule {}
```

#### 3. Database Security

```sql
-- Enhanced Database Security Configuration
-- Run these commands on your PostgreSQL instance

-- Enable Row Level Security
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "RefreshToken" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SocialAccount" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "UserAuditLog" ENABLE ROW LEVEL SECURITY;

-- Create security policies
-- Users can only access their own data
CREATE POLICY user_isolation_policy ON "User"
    FOR ALL 
    USING (id = current_setting('app.current_user_id', true)::text);

-- Refresh tokens can only be accessed by the owner
CREATE POLICY refresh_token_isolation_policy ON "RefreshToken"
    FOR ALL 
    USING (userId = current_setting('app.current_user_id', true)::text);

-- Social accounts can only be accessed by the owner
CREATE POLICY social_account_isolation_policy ON "SocialAccount"
    FOR ALL 
    USING (userId = current_setting('app.current_user_id', true)::text);

-- Audit logs can only be read by the owner
CREATE POLICY audit_log_isolation_policy ON "UserAuditLog"
    FOR SELECT 
    USING (userId = current_setting('app.current_user_id', true)::text);

-- Create a dedicated application role
CREATE ROLE ade_app_role;

-- Grant minimal necessary permissions
GRANT CONNECT ON DATABASE your_database TO ade_app_role;
GRANT USAGE ON SCHEMA public TO ade_app_role;

-- Table-specific permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON "User" TO ade_app_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON "RefreshToken" TO ade_app_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON "SocialAccount" TO ade_app_role;
GRANT SELECT, INSERT ON "UserAuditLog" TO ade_app_role;

-- Grant sequence permissions for auto-incrementing fields
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO ade_app_role;

-- Revoke public access
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC;
```

#### 4. Enhanced Password Security

```typescript
// Enhanced Password Security Service
// src/auth/services/password.service.ts
import * as bcrypt from 'bcrypt';
import * as zxcvbn from 'zxcvbn';
import { BadRequestException } from '@nestjs/common';

export class PasswordService {
  private static readonly SALT_ROUNDS = 12;
  private static readonly MIN_STRENGTH_SCORE = 3; // zxcvbn score 0-4

  static async hashPassword(password: string): Promise<string> {
    // Validate password strength
    this.validatePasswordStrength(password);
    
    // Generate salt and hash
    const saltRounds = this.SALT_ROUNDS;
    return await bcrypt.hash(password, saltRounds);
  }

  static async verifyPassword(password: string, hash: string): Promise<boolean> {
    try {
      return await bcrypt.compare(password, hash);
    } catch (error) {
      // Log security event
      console.error('Password verification error:', error);
      return false;
    }
  }

  static validatePasswordStrength(password: string): void {
    // Basic length check
    if (password.length < 8) {
      throw new BadRequestException('Password must be at least 8 characters long');
    }
    
    if (password.length > 128) {
      throw new BadRequestException('Password must be less than 128 characters');
    }

    // Use zxcvbn for advanced password strength analysis
    const result = zxcvbn(password);
    
    if (result.score < this.MIN_STRENGTH_SCORE) {
      throw new BadRequestException(
        `Password is too weak. ${result.feedback.warning} ${result.feedback.suggestions.join(' ')}`
      );
    }

    // Check for common patterns
    const commonPatterns = [
      /(.)\1{2,}/, // Repeated characters
      /123456789/, // Sequential numbers
      /abcdefgh/, // Sequential letters
      /password/i, // Common word
      /qwerty/i, // Keyboard pattern
    ];

    for (const pattern of commonPatterns) {
      if (pattern.test(password)) {
        throw new BadRequestException('Password contains common patterns and is not secure');
      }
    }
  }

  static generateSecureToken(length = 32): string {
    return crypto.randomBytes(length).toString('hex');
  }
}
```

#### 5. Rate Limiting and Brute Force Protection

```typescript
// Enhanced Rate Limiting Middleware
// src/common/middleware/rate-limit.middleware.ts
import { Injectable, NestMiddleware, HttpException, HttpStatus } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { Redis } from 'ioredis';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class RateLimitMiddleware implements NestMiddleware {
  private redis: Redis;
  
  constructor(private configService: ConfigService) {
    this.redis = new Redis(this.configService.get('REDIS_URL'));
  }

  async use(req: Request, res: Response, next: NextFunction) {
    const key = `rate_limit:${this.getClientIdentifier(req)}:${req.path}`;
    const limit = this.getLimit(req.path);
    const window = this.getWindow(req.path);
    
    try {
      const current = await this.redis.incr(key);
      
      if (current === 1) {
        await this.redis.expire(key, window);
      }
      
      if (current > limit) {
        // Log suspicious activity
        console.warn(`Rate limit exceeded for ${this.getClientIdentifier(req)} on ${req.path}`);
        
        throw new HttpException(
          'Too many requests, please try again later',
          HttpStatus.TOO_MANY_REQUESTS
        );
      }
      
      // Add rate limit headers
      res.setHeader('X-RateLimit-Limit', limit);
      res.setHeader('X-RateLimit-Remaining', Math.max(0, limit - current));
      res.setHeader('X-RateLimit-Reset', new Date(Date.now() + (window * 1000)).toISOString());
      
      next();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      
      console.error('Rate limiting error:', error);
      next(); // Continue if Redis is down
    }
  }

  private getClientIdentifier(req: Request): string {
    // Use multiple identifiers for more robust rate limiting
    const ip = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || 'unknown';
    const forwarded = req.get('X-Forwarded-For');
    
    return `${ip}:${Buffer.from(userAgent).toString('base64').slice(0, 10)}`;
  }

  private getLimit(path: string): number {
    const limits: Record<string, number> = {
      '/api/auth/login': 5, // 5 attempts per window
      '/api/auth/register': 3, // 3 registrations per window
      '/api/auth/refresh': 10, // 10 refreshes per window
      '/api/auth/guest': 10, // 10 guest accounts per window
    };
    
    return limits[path] || 100; // Default limit
  }

  private getWindow(path: string): number {
    const windows: Record<string, number> = {
      '/api/auth/login': 900, // 15 minutes
      '/api/auth/register': 3600, // 1 hour
      '/api/auth/refresh': 300, // 5 minutes
      '/api/auth/guest': 3600, // 1 hour
    };
    
    return windows[path] || 60; // Default 1 minute
  }
}

// Account lockout service
@Injectable()
export class AccountLockoutService {
  constructor(private redis: Redis) {}

  async recordFailedAttempt(identifier: string): Promise<void> {
    const key = `failed_attempts:${identifier}`;
    const attempts = await this.redis.incr(key);
    
    if (attempts === 1) {
      await this.redis.expire(key, 3600); // 1 hour window
    }
    
    if (attempts >= 5) {
      await this.lockAccount(identifier, 3600); // Lock for 1 hour
    }
  }

  async isAccountLocked(identifier: string): Promise<boolean> {
    const locked = await this.redis.get(`locked:${identifier}`);
    return !!locked;
  }

  async lockAccount(identifier: string, duration: number): Promise<void> {
    await this.redis.setex(`locked:${identifier}`, duration, '1');
  }

  async unlockAccount(identifier: string): Promise<void> {
    await Promise.all([
      this.redis.del(`locked:${identifier}`),
      this.redis.del(`failed_attempts:${identifier}`)
    ]);
  }
}
```

## GDPR Compliance Implementation

### Data Protection Principles

#### 1. Data Minimization Implementation

```typescript
// GDPR-Compliant User Data Service
// src/user/services/gdpr-user.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class GDPRUserService {
  constructor(private prisma: PrismaService) {}

  // Data export for Right to Access
  async exportUserData(userId: string): Promise<any> {
    const userData = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        socialAccounts: {
          select: {
            provider: true,
            email: true,
            displayName: true,
            createdAt: true
          }
        },
        feedbacks: {
          select: {
            action: true,
            createdAt: true,
            artist: { select: { name: true } }
          }
        },
        EventComment: {
          select: {
            comment: true,
            createdAt: true,
            event: { select: { name: true } }
          }
        },
        etas: {
          select: {
            estimatedMinutes: true,
            transportMode: true,
            createdAt: true,
            event: { select: { name: true } }
          }
        },
        auditLogs: {
          select: {
            action: true,
            createdAt: true,
            ipAddress: true
          },
          orderBy: { createdAt: 'desc' },
          take: 100 // Limit audit log export
        }
      }
    });

    if (!userData) {
      throw new Error('User not found');
    }

    // Remove sensitive internal data
    const exportData = {
      personalData: {
        id: userData.id,
        email: userData.email,
        isGuest: userData.isGuest,
        emailVerified: userData.emailVerified,
        createdAt: userData.createdAt,
        updatedAt: userData.updatedAt,
        lastLoginAt: userData.lastLoginAt
      },
      profile: userData.profile,
      socialAccounts: userData.socialAccounts,
      interactions: {
        feedbacks: userData.feedbacks,
        comments: userData.EventComment,
        locationSharing: userData.etas
      },
      activityLog: userData.auditLogs.map(log => ({
        action: log.action,
        timestamp: log.createdAt,
        ipAddress: this.anonymizeIP(log.ipAddress)
      }))
    };

    return exportData;
  }

  // Data rectification for Right to Rectification
  async updateUserData(userId: string, updateData: any): Promise<void> {
    // Validate and sanitize update data
    const allowedFields = ['email', 'emailVerified'];
    const sanitizedData = Object.keys(updateData)
      .filter(key => allowedFields.includes(key))
      .reduce((obj, key) => {
        obj[key] = updateData[key];
        return obj;
      }, {});

    if (Object.keys(sanitizedData).length === 0) {
      throw new Error('No valid fields to update');
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: sanitizedData
    });
  }

  // Data deletion for Right to Erasure
  async scheduleAccountDeletion(userId: string): Promise<Date> {
    const deletionDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

    // Mark account for deletion
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        accountStatus: 'DELETED',
        email: null, // Anonymize immediately
        passwordHash: null,
        guestUuid: null
      }
    });

    // Schedule actual deletion job
    // This would integrate with a job queue system
    this.scheduleDeleteJob(userId, deletionDate);

    return deletionDate;
  }

  // Anonymize user data (for analytics retention)
  async anonymizeUserData(userId: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        email: null,
        passwordHash: null,
        guestUuid: null,
        latitude: null,
        longitude: null
      }
    });

    // Anonymize related data
    await this.prisma.userAuditLog.updateMany({
      where: { userId },
      data: {
        ipAddress: null,
        userAgent: null,
        metadata: null
      }
    });
  }

  private anonymizeIP(ip: string | null): string | null {
    if (!ip) return null;
    
    // IPv4: mask last octet
    if (ip.includes('.')) {
      const parts = ip.split('.');
      parts[3] = '0';
      return parts.join('.');
    }
    
    // IPv6: mask last 64 bits
    if (ip.includes(':')) {
      const parts = ip.split(':');
      return parts.slice(0, 4).join(':') + '::0';
    }
    
    return ip;
  }

  private scheduleDeleteJob(userId: string, deletionDate: Date): void {
    // Implementation would depend on your job queue system
    // e.g., Bull Queue, AWS SQS, etc.
    console.log(`Scheduled deletion for user ${userId} on ${deletionDate}`);
  }
}
```

#### 2. Consent Management

```typescript
// Consent Management Service
// src/gdpr/consent.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface ConsentData {
  analytics: boolean;
  marketing: boolean;
  locationTracking: boolean;
  dataSharing: boolean;
  consentDate: Date;
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class ConsentService {
  constructor(private prisma: PrismaService) {}

  async recordConsent(userId: string, consents: ConsentData): Promise<void> {
    await this.prisma.userConsent.upsert({
      where: { userId },
      create: {
        userId,
        ...consents,
        version: '1.0' // Consent policy version
      },
      update: {
        ...consents,
        version: '1.0',
        updatedAt: new Date()
      }
    });

    // Log consent for audit trail
    await this.prisma.userAuditLog.create({
      data: {
        userId,
        action: 'CONSENT_UPDATED',
        metadata: { consents },
        ipAddress: consents.ipAddress,
        userAgent: consents.userAgent
      }
    });
  }

  async getConsent(userId: string): Promise<ConsentData | null> {
    const consent = await this.prisma.userConsent.findUnique({
      where: { userId }
    });

    return consent ? {
      analytics: consent.analytics,
      marketing: consent.marketing,
      locationTracking: consent.locationTracking,
      dataSharing: consent.dataSharing,
      consentDate: consent.createdAt
    } : null;
  }

  async withdrawConsent(userId: string, consentType: keyof ConsentData): Promise<void> {
    await this.prisma.userConsent.update({
      where: { userId },
      data: {
        [consentType]: false,
        updatedAt: new Date()
      }
    });
  }

  async hasValidConsent(userId: string, consentType: keyof ConsentData): Promise<boolean> {
    const consent = await this.prisma.userConsent.findUnique({
      where: { userId }
    });

    if (!consent) return false;

    // Check if consent is still valid (not older than 1 year)
    const oneYearAgo = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
    if (consent.updatedAt < oneYearAgo) return false;

    return consent[consentType] === true;
  }
}

// Add to schema.prisma
/*
model UserConsent {
  id               String    @id @default(cuid())
  userId           String    @unique
  analytics        Boolean   @default(false)
  marketing        Boolean   @default(false)
  locationTracking Boolean   @default(false)
  dataSharing      Boolean   @default(false)
  version          String    // Consent policy version
  createdAt        DateTime  @default(now())
  updatedAt        DateTime  @updatedAt
  
  user             User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@index([userId])
}
*/
```

### Data Breach Response Plan

```typescript
// Security Incident Response Service
// src/security/incident-response.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';

export interface SecurityIncident {
  type: 'DATA_BREACH' | 'UNAUTHORIZED_ACCESS' | 'SUSPICIOUS_ACTIVITY' | 'TOKEN_COMPROMISE';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  affectedUsers?: string[];
  description: string;
  detectedAt: Date;
  metadata?: any;
}

@Injectable()
export class IncidentResponseService {
  private readonly logger = new Logger(IncidentResponseService.name);

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService
  ) {}

  async reportIncident(incident: SecurityIncident): Promise<void> {
    // Log the incident
    this.logger.error(`Security incident detected: ${incident.type}`, incident);

    // Store incident in database
    await this.prisma.securityIncident.create({
      data: {
        type: incident.type,
        severity: incident.severity,
        description: incident.description,
        affectedUsers: incident.affectedUsers || [],
        metadata: incident.metadata,
        detectedAt: incident.detectedAt,
        status: 'OPEN'
      }
    });

    // Immediate response actions
    await this.executeImmediateResponse(incident);

    // Notify stakeholders for high/critical incidents
    if (['HIGH', 'CRITICAL'].includes(incident.severity)) {
      await this.notifyStakeholders(incident);
    }

    // If data breach affects >250 users, trigger GDPR notification process
    if (incident.type === 'DATA_BREACH' && incident.affectedUsers && incident.affectedUsers.length > 250) {
      await this.triggerGDPRNotification(incident);
    }
  }

  private async executeImmediateResponse(incident: SecurityIncident): Promise<void> {
    switch (incident.type) {
      case 'TOKEN_COMPROMISE':
        if (incident.affectedUsers) {
          // Revoke all tokens for affected users
          await this.revokeUserTokens(incident.affectedUsers);
        }
        break;
      
      case 'UNAUTHORIZED_ACCESS':
        if (incident.affectedUsers) {
          // Lock affected accounts
          await this.lockUserAccounts(incident.affectedUsers);
        }
        break;
      
      case 'DATA_BREACH':
        // Enable enhanced monitoring
        await this.enableEnhancedMonitoring();
        break;
    }
  }

  private async revokeUserTokens(userIds: string[]): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId: { in: userIds } },
      data: { isRevoked: true }
    });
  }

  private async lockUserAccounts(userIds: string[]): Promise<void> {
    await this.prisma.user.updateMany({
      where: { id: { in: userIds } },
      data: { accountStatus: 'SUSPENDED' }
    });
  }

  private async enableEnhancedMonitoring(): Promise<void> {
    // Implementation would depend on your monitoring system
    this.logger.warn('Enhanced monitoring enabled due to security incident');
  }

  private async notifyStakeholders(incident: SecurityIncident): Promise<void> {
    // Send notifications to security team, management, etc.
    // This would integrate with your notification system (email, Slack, etc.)
    console.log(`CRITICAL SECURITY ALERT: ${incident.type} - ${incident.description}`);
  }

  private async triggerGDPRNotification(incident: SecurityIncident): Promise<void> {
    // GDPR requires notification to supervisory authority within 72 hours
    // This would integrate with your legal/compliance team
    this.logger.error('GDPR notification triggered for data breach', incident);
  }
}
```

## Mobile App Security

### Certificate Pinning

```typescript
// Certificate Pinning Implementation
// src/api/client.ts (Mobile security enhanced)
import axios from 'axios';
import { Platform } from 'react-native';

// Certificate pinning for production
const certificatePinning = {
  hostname: 'api.ade-swipe.com',
  sslPinning: {
    certs: ['sha256/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='], // Your certificate hash
  }
};

export const secureAPI = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    'User-Agent': `ADE-Swipe-App/${Constants.expoConfig.version} (${Platform.OS})`,
  },
  // Add certificate pinning in production
  ...(process.env.NODE_ENV === 'production' && Platform.OS !== 'web' && {
    httpsAgent: certificatePinning
  })
});
```

### Secure Storage Best Practices

```typescript
// Enhanced Secure Storage
// src/auth/services/tokenStorage.ts (Security enhanced)
import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';
import CryptoJS from 'crypto-js';

export class SecureTokenStorage {
  private static readonly ENCRYPTION_KEY = 'your-app-specific-key';

  static async storeTokens(
    accessToken: string,
    refreshToken: string,
    expiresAt: Date
  ): Promise<void> {
    try {
      // Check for biometric authentication availability
      const biometricAvailable = await LocalAuthentication.hasHardwareAsync();
      
      const secureOptions: SecureStore.SecureStoreOptions = {
        keychainService: 'ade-swipe-keychain',
        sharedPreferencesName: 'ade-swipe-prefs',
        requireAuthentication: biometricAvailable,
        authenticatePrompt: 'Authenticate to access your account',
        ...(Platform.OS === 'ios' && {
          accessControl: SecureStore.ACCESS_CONTROL.BIOMETRY_CURRENT_SET_OR_DEVICE_PASSCODE,
          touchID: true,
          showModal: true,
          kSecAccessControl: 'kSecAccessControlBiometryAny'
        })
      };

      // Encrypt tokens before storage (defense in depth)
      const encryptedAccessToken = CryptoJS.AES.encrypt(accessToken, this.ENCRYPTION_KEY).toString();
      const encryptedRefreshToken = CryptoJS.AES.encrypt(refreshToken, this.ENCRYPTION_KEY).toString();

      await Promise.all([
        SecureStore.setItemAsync('access_token', encryptedAccessToken, secureOptions),
        SecureStore.setItemAsync('refresh_token', encryptedRefreshToken, secureOptions),
        SecureStore.setItemAsync('token_expires', expiresAt.toISOString(), secureOptions)
      ]);
      
    } catch (error) {
      console.error('Secure token storage failed:', error);
      throw new Error('Failed to securely store authentication tokens');
    }
  }

  static async getTokens(): Promise<{
    accessToken: string | null;
    refreshToken: string | null;
    expiresAt: Date | null;
  }> {
    try {
      const secureOptions: SecureStore.SecureStoreOptions = {
        keychainService: 'ade-swipe-keychain',
        sharedPreferencesName: 'ade-swipe-prefs',
        authenticatePrompt: 'Authenticate to access your account'
      };

      const [encryptedAccessToken, encryptedRefreshToken, expiresAtStr] = await Promise.all([
        SecureStore.getItemAsync('access_token', secureOptions),
        SecureStore.getItemAsync('refresh_token', secureOptions),
        SecureStore.getItemAsync('token_expires', secureOptions)
      ]);

      // Decrypt tokens
      let accessToken = null;
      let refreshToken = null;

      if (encryptedAccessToken) {
        try {
          const decryptedBytes = CryptoJS.AES.decrypt(encryptedAccessToken, this.ENCRYPTION_KEY);
          accessToken = decryptedBytes.toString(CryptoJS.enc.Utf8);
        } catch (decryptError) {
          console.error('Token decryption failed:', decryptError);
          // Clear potentially corrupted tokens
          await this.clearTokens();
        }
      }

      if (encryptedRefreshToken) {
        try {
          const decryptedBytes = CryptoJS.AES.decrypt(encryptedRefreshToken, this.ENCRYPTION_KEY);
          refreshToken = decryptedBytes.toString(CryptoJS.enc.Utf8);
        } catch (decryptError) {
          console.error('Token decryption failed:', decryptError);
          await this.clearTokens();
        }
      }

      return {
        accessToken,
        refreshToken,
        expiresAt: expiresAtStr ? new Date(expiresAtStr) : null
      };
    } catch (error) {
      console.error('Token retrieval failed:', error);
      return { accessToken: null, refreshToken: null, expiresAt: null };
    }
  }
}
```

## Monitoring and Alerting

### Security Monitoring Dashboard

```typescript
// Security Metrics Service
// src/monitoring/security-metrics.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class SecurityMetricsService {
  constructor(private prisma: PrismaService) {}

  @Cron(CronExpression.EVERY_5_MINUTES)
  async collectSecurityMetrics(): Promise<void> {
    const metrics = await this.getSecurityMetrics();
    
    // Send to monitoring system (e.g., Datadog, New Relic, etc.)
    console.log('Security Metrics:', metrics);
    
    // Check for alerts
    await this.checkSecurityAlerts(metrics);
  }

  async getSecurityMetrics(): Promise<any> {
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const [
      failedLogins,
      successfulLogins,
      tokenRefreshes,
      suspiciousActivity,
      accountCreations,
      accountUpgrades
    ] = await Promise.all([
      this.prisma.userAuditLog.count({
        where: {
          action: 'LOGIN_FAILED',
          createdAt: { gte: oneHourAgo }
        }
      }),
      this.prisma.userAuditLog.count({
        where: {
          action: 'LOGIN',
          createdAt: { gte: oneHourAgo }
        }
      }),
      this.prisma.userAuditLog.count({
        where: {
          action: 'TOKEN_REFRESH',
          createdAt: { gte: oneHourAgo }
        }
      }),
      this.prisma.userAuditLog.count({
        where: {
          action: 'SUSPICIOUS_ACTIVITY',
          createdAt: { gte: oneHourAgo }
        }
      }),
      this.prisma.userAuditLog.count({
        where: {
          action: 'GUEST_ACCOUNT_CREATED',
          createdAt: { gte: oneDayAgo }
        }
      }),
      this.prisma.userAuditLog.count({
        where: {
          action: 'ACCOUNT_UPGRADE',
          createdAt: { gte: oneDayAgo }
        }
      })
    ]);

    return {
      timestamp: now.toISOString(),
      authentication: {
        failedLogins,
        successfulLogins,
        loginSuccessRate: successfulLogins / (successfulLogins + failedLogins) || 0
      },
      tokens: {
        refreshes: tokenRefreshes,
        refreshRate: tokenRefreshes / (successfulLogins || 1)
      },
      security: {
        suspiciousActivity,
        alertLevel: this.calculateAlertLevel(suspiciousActivity, failedLogins)
      },
      growth: {
        newAccounts: accountCreations,
        upgrades: accountUpgrades,
        upgradeRate: accountUpgrades / (accountCreations || 1)
      }
    };
  }

  private calculateAlertLevel(suspicious: number, failed: number): 'LOW' | 'MEDIUM' | 'HIGH' {
    if (suspicious > 10 || failed > 50) return 'HIGH';
    if (suspicious > 5 || failed > 20) return 'MEDIUM';
    return 'LOW';
  }

  private async checkSecurityAlerts(metrics: any): Promise<void> {
    // Alert on high failure rates
    if (metrics.authentication.loginSuccessRate < 0.7) {
      console.warn('HIGH ALERT: Login success rate below 70%');
    }

    // Alert on suspicious activity
    if (metrics.security.alertLevel === 'HIGH') {
      console.error('CRITICAL ALERT: High level of suspicious activity detected');
    }

    // Alert on unusual token refresh patterns
    if (metrics.tokens.refreshRate > 5) {
      console.warn('MEDIUM ALERT: Unusual token refresh patterns detected');
    }
  }
}
```

This comprehensive security and compliance guide ensures the enhanced authentication system meets the highest standards of data protection and regulatory compliance while maintaining robust security against modern threats.