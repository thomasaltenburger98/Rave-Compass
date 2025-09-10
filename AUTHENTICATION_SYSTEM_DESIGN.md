# ADE Swipe Festival App - Enhanced Authentication System Design

## Executive Summary

This document outlines the technical architecture and implementation plan for upgrading the ADE Swipe Festival App's authentication system to include guest account functionality with GDPR-compliant UUID-based user creation, secure token management, and account upgrade capabilities.

## Current System Analysis

### Existing Architecture
- **Backend**: NestJS with Prisma ORM and PostgreSQL
- **Frontend**: React Native with Expo Router
- **Database**: PostgreSQL with existing User model
- **Authentication**: Basic JWT with email/password signup/login
- **State Management**: Zustand stores, AsyncStorage for onboarding
- **Security**: Basic CORS configuration, JWT tokens with 7-day expiration

### Current User Model
```prisma
model User {
  id           String            @id @default(cuid())
  email        String            @unique
  passwordHash String
  createdAt    DateTime          @default(now())
  updatedAt    DateTime          @updatedAt
  profile      UserGenreProfile?
  latitude     Float?
  longitude    Float?
  feedbacks    Feedback[]
  EventComment EventComment[]
  etas         ETA[]
}
```

## Enhanced Authentication System Requirements

### Core Features
1. **Guest Account Creation**: Automatic UUID-based guest accounts after onboarding
2. **Secure Token Management**: Access + Refresh token system with 24-hour expiration
3. **Account Upgrade**: Guest to registered account conversion via email/social login
4. **User Linking**: Support for multiple authentication methods per user
5. **GDPR Compliance**: UUID-based identification, data minimization
6. **Enhanced Security**: HTTPS-only, secure storage, CSP, database security

## Technical Architecture

### System Overview

```mermaid
flowchart TD
    A[Mobile App] --> B[Authentication Layer]
    B --> C[JWT Token Management]
    C --> D[Secure Storage]
    B --> E[Guest Account Service]
    B --> F[User Upgrade Service]
    E --> G[PostgreSQL Database]
    F --> G
    B --> H[External Auth Providers]
    H --> I[Google OAuth]
    H --> J[Apple ID]
```

### Data Flow Diagram

```mermaid
sequenceDiagram
    participant U as User
    participant A as Mobile App
    participant AS as Auth Service
    participant DB as Database
    participant SS as Secure Storage

    Note over U,SS: Guest Account Creation Flow
    U->>A: Complete Onboarding
    A->>AS: Create Guest Account
    AS->>DB: Generate UUID User
    AS->>A: Return JWT Tokens
    A->>SS: Store Tokens Securely
    
    Note over U,SS: Account Upgrade Flow
    U->>A: Request Account Upgrade
    A->>AS: Link Social/Email Account
    AS->>DB: Update User Record
    AS->>A: Return Updated Tokens
    A->>SS: Update Stored Tokens
```

## Database Schema Design

### Enhanced User Model

```prisma
model User {
  id                String               @id @default(cuid())
  
  // Guest Account Support
  isGuest           Boolean              @default(true)
  guestUuid         String?              @unique // GDPR-compliant guest identifier
  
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
  
  // Existing Relations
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
  provider     AuthProvider // 'GOOGLE', 'APPLE', 'FACEBOOK'
  providerId   String       // External user ID from provider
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
  action    AuditAction    // 'LOGIN', 'LOGOUT', 'TOKEN_REFRESH', 'ACCOUNT_UPGRADE'
  ipAddress String?
  userAgent String?
  metadata  Json?          // Additional context data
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

## API Endpoint Specifications

### Core Authentication Endpoints

#### 1. Guest Account Creation
```typescript
POST /api/auth/guest
Content-Type: application/json

Response:
{
  accessToken: string,
  refreshToken: string,
  user: {
    id: string,
    guestUuid: string,
    isGuest: true,
    createdAt: string
  }
}
```

#### 2. Token Refresh
```typescript
POST /api/auth/refresh
Authorization: Bearer <refresh_token>

Response:
{
  accessToken: string,
  refreshToken: string,
  expiresAt: string
}
```

#### 3. Account Upgrade - Email Registration
```typescript
POST /api/auth/upgrade/email
Authorization: Bearer <access_token>
Content-Type: application/json

Body:
{
  email: string,
  password: string
}

Response:
{
  accessToken: string,
  refreshToken: string,
  user: {
    id: string,
    email: string,
    isGuest: false,
    emailVerified: false
  }
}
```

#### 4. Account Upgrade - Social Login
```typescript
POST /api/auth/upgrade/social
Authorization: Bearer <access_token>
Content-Type: application/json

Body:
{
  provider: 'GOOGLE' | 'APPLE',
  idToken: string,
  accessToken?: string
}

Response:
{
  accessToken: string,
  refreshToken: string,
  user: {
    id: string,
    email: string,
    isGuest: false,
    socialAccounts: SocialAccount[]
  }
}
```

#### 5. Traditional Login (Existing + Enhanced)
```typescript
POST /api/auth/login
Content-Type: application/json

Body:
{
  email: string,
  password: string
}

Response:
{
  accessToken: string,
  refreshToken: string,
  user: {
    id: string,
    email: string,
    isGuest: false,
    lastLoginAt: string
  }
}
```

#### 6. Logout
```typescript
POST /api/auth/logout
Authorization: Bearer <access_token>

Response:
{
  success: true,
  message: "Logged out successfully"
}
```

### User Management Endpoints

#### 7. Current User Info
```typescript
GET /api/auth/me
Authorization: Bearer <access_token>

Response:
{
  id: string,
  email?: string,
  isGuest: boolean,
  guestUuid?: string,
  socialAccounts: SocialAccount[],
  accountStatus: string,
  createdAt: string,
  lastLoginAt?: string
}
```

#### 8. Delete Account (GDPR Compliance)
```typescript
DELETE /api/auth/account
Authorization: Bearer <access_token>

Response:
{
  success: true,
  message: "Account scheduled for deletion",
  deletionDate: string
}
```

## Frontend Implementation Approach

### State Management Architecture

#### Authentication Store (Zustand)
```typescript
interface AuthState {
  // Authentication Status
  isAuthenticated: boolean;
  isLoading: boolean;
  user: User | null;
  
  // Token Management
  accessToken: string | null;
  refreshToken: string | null;
  tokenExpiresAt: Date | null;
  
  // Guest Account
  isGuest: boolean;
  guestUuid: string | null;
  
  // Actions
  createGuestAccount: () => Promise<void>;
  upgradeToEmailAccount: (email: string, password: string) => Promise<void>;
  upgradeToSocialAccount: (provider: AuthProvider, tokens: SocialTokens) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshAccessToken: () => Promise<void>;
  
  // Internal Actions
  setTokens: (accessToken: string, refreshToken: string) => void;
  clearAuth: () => void;
  initializeAuth: () => Promise<void>;
}
```

### Secure Token Storage
```typescript
import * as SecureStore from 'expo-secure-store';

class TokenStorage {
  private static readonly ACCESS_TOKEN_KEY = 'auth_access_token';
  private static readonly REFRESH_TOKEN_KEY = 'auth_refresh_token';
  private static readonly TOKEN_EXPIRES_KEY = 'auth_token_expires';

  static async storeTokens(
    accessToken: string, 
    refreshToken: string, 
    expiresAt: Date
  ): Promise<void> {
    await Promise.all([
      SecureStore.setItemAsync(this.ACCESS_TOKEN_KEY, accessToken),
      SecureStore.setItemAsync(this.REFRESH_TOKEN_KEY, refreshToken),
      SecureStore.setItemAsync(this.TOKEN_EXPIRES_KEY, expiresAt.toISOString())
    ]);
  }

  static async getTokens(): Promise<{
    accessToken: string | null;
    refreshToken: string | null;
    expiresAt: Date | null;
  }> {
    const [accessToken, refreshToken, expiresAtStr] = await Promise.all([
      SecureStore.getItemAsync(this.ACCESS_TOKEN_KEY),
      SecureStore.getItemAsync(this.REFRESH_TOKEN_KEY),
      SecureStore.getItemAsync(this.TOKEN_EXPIRES_KEY)
    ]);

    return {
      accessToken,
      refreshToken,
      expiresAt: expiresAtStr ? new Date(expiresAtStr) : null
    };
  }

  static async clearTokens(): Promise<void> {
    await Promise.all([
      SecureStore.deleteItemAsync(this.ACCESS_TOKEN_KEY),
      SecureStore.deleteItemAsync(this.REFRESH_TOKEN_KEY),
      SecureStore.deleteItemAsync(this.TOKEN_EXPIRES_KEY)
    ]);
  }
}
```

### HTTP Interceptor with Auto-Refresh
```typescript
import axios from 'axios';
import { useAuthStore } from '@/state/useAuthStore';

// Request interceptor to add tokens
api.interceptors.request.use(
  async (config) => {
    const { accessToken, refreshAccessToken, isTokenExpired } = useAuthStore.getState();
    
    if (accessToken) {
      // Check if token is expired and refresh if needed
      if (isTokenExpired()) {
        try {
          await refreshAccessToken();
          const { accessToken: newToken } = useAuthStore.getState();
          config.headers.Authorization = `Bearer ${newToken}`;
        } catch (error) {
          // Refresh failed, user needs to re-authenticate
          useAuthStore.getState().logout();
          return Promise.reject(error);
        }
      } else {
        config.headers.Authorization = `Bearer ${accessToken}`;
      }
    }
    
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      const { refreshAccessToken, logout } = useAuthStore.getState();
      
      try {
        await refreshAccessToken();
        // Retry the original request with new token
        const originalRequest = error.config;
        const { accessToken } = useAuthStore.getState();
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api.request(originalRequest);
      } catch (refreshError) {
        logout();
        return Promise.reject(refreshError);
      }
    }
    
    return Promise.reject(error);
  }
);
```

### Integration with Onboarding Flow
```typescript
// Updated app/onboarding/sixth.tsx
const handleGetStarted = async () => {
  try {
    // Mark onboarding as completed
    await AsyncStorage.setItem('onboarding_completed', 'true');
    
    // Create guest account
    const { createGuestAccount } = useAuthStore.getState();
    await createGuestAccount();
    
    // Navigate to main app
    router.replace('/(tabs)/swipe');
  } catch (error) {
    console.error('Error completing onboarding:', error);
    // Handle error appropriately
  }
};
```

## Security Considerations and Best Practices

### Transport Security
- **HTTPS Only**: All authentication endpoints must use HTTPS
- **Certificate Pinning**: Implement SSL/TLS certificate pinning for production
- **HSTS Headers**: HTTP Strict Transport Security headers

### Token Security
- **JWT Configuration**:
  - Access tokens: 15 minutes expiration
  - Refresh tokens: 7 days expiration, stored securely
  - Automatic refresh 5 minutes before expiration
- **Token Rotation**: Refresh tokens are rotated on each use
- **Token Revocation**: Implement token blacklisting for logout

### Database Security
```sql
-- Row Level Security for user data
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;

CREATE POLICY user_own_data ON "User"
  FOR ALL 
  USING (id = current_setting('app.current_user_id')::text);

-- Audit logging
CREATE OR REPLACE FUNCTION log_user_audit()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO "UserAuditLog" (
    "userId", "action", "ipAddress", "userAgent", "metadata", "createdAt"
  ) VALUES (
    NEW.id,
    TG_OP::text,
    current_setting('app.client_ip', true),
    current_setting('app.user_agent', true),
    jsonb_build_object('old', OLD, 'new', NEW),
    NOW()
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

### CORS and CSP Configuration
```typescript
// Enhanced CORS configuration
app.enableCors({
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://your-domain.com'] 
    : true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  maxAge: 86400 // 24 hours
});

// Content Security Policy headers
app.use((req, res, next) => {
  res.setHeader('Content-Security-Policy', 
    "default-src 'self'; " +
    "script-src 'self'; " +
    "style-src 'self' 'unsafe-inline'; " +
    "img-src 'self' data: https:; " +
    "connect-src 'self' https://api.your-domain.com;"
  );
  next();
});
```

## GDPR Compliance Measures

### Data Minimization
- **Guest Accounts**: Only store necessary UUIDs, no personal data
- **Anonymous Analytics**: Use aggregated, non-identifiable data
- **Data Retention**: Implement automatic data cleanup policies

### User Rights Implementation
```typescript
// Right to Access
@Get('gdpr/data-export')
@UseGuards(JwtAuthGuard)
async exportUserData(@Request() req) {
  const userId = req.user.userId;
  return await this.userService.exportAllUserData(userId);
}

// Right to Erasure
@Delete('gdpr/delete-account')
@UseGuards(JwtAuthGuard)
async deleteUserAccount(@Request() req) {
  const userId = req.user.userId;
  return await this.userService.scheduleAccountDeletion(userId);
}

// Right to Rectification
@Put('gdpr/update-data')
@UseGuards(JwtAuthGuard)
async updateUserData(@Request() req, @Body() updateData: UpdateUserDto) {
  const userId = req.user.userId;
  return await this.userService.updateUserData(userId, updateData);
}
```

### Privacy by Design
- **Default Privacy Settings**: Guest accounts have minimal data collection
- **Consent Management**: Explicit consent for data collection beyond UUID
- **Data Processing Logs**: Audit trail for all data processing activities

## Implementation Timeline

### Phase 1: Backend Infrastructure (Week 1-2)
- [ ] Database schema migration
- [ ] Enhanced User model with guest support
- [ ] Refresh token infrastructure
- [ ] Guest account creation endpoint
- [ ] Token refresh mechanism

### Phase 2: Authentication Endpoints (Week 2-3)
- [ ] Account upgrade endpoints (email/social)
- [ ] Enhanced login/logout flows
- [ ] User management endpoints
- [ ] GDPR compliance endpoints

### Phase 3: Frontend Integration (Week 3-4)
- [ ] Authentication store implementation
- [ ] Secure token storage
- [ ] HTTP interceptors with auto-refresh
- [ ] Onboarding integration
- [ ] Account upgrade UI components

### Phase 4: Security & Compliance (Week 4-5)
- [ ] Security headers and CORS configuration
- [ ] Database security policies
- [ ] Audit logging implementation
- [ ] GDPR compliance verification
- [ ] Security testing and penetration testing

### Phase 5: Testing & Deployment (Week 5-6)
- [ ] Unit tests for all authentication flows
- [ ] Integration tests for token management
- [ ] End-to-end testing
- [ ] Performance testing
- [ ] Production deployment

## Risk Assessment and Mitigation

### Technical Risks
1. **Token Management Complexity**: Implement comprehensive testing and monitoring
2. **Migration Challenges**: Gradual rollout with backward compatibility
3. **Performance Impact**: Optimize database queries and implement caching

### Security Risks
1. **Token Theft**: Implement token rotation and secure storage
2. **Session Hijacking**: Use HTTPS only and implement IP validation
3. **Data Breaches**: Encrypt sensitive data and implement access controls

### Compliance Risks
1. **GDPR Violations**: Regular compliance audits and legal review
2. **Data Retention**: Implement automated data cleanup policies
3. **User Consent**: Clear consent mechanisms and opt-out options

## Monitoring and Observability

### Key Metrics
- Authentication success/failure rates
- Token refresh frequency
- Guest account creation rates
- Account upgrade conversion rates
- Security incident alerts

### Logging Strategy
```typescript
// Structured logging for authentication events
logger.info('Guest account created', {
  userId: user.id,
  guestUuid: user.guestUuid,
  timestamp: new Date().toISOString(),
  ipAddress: req.ip,
  userAgent: req.get('User-Agent')
});

logger.warn('Failed login attempt', {
  email: loginDto.email,
  ipAddress: req.ip,
  timestamp: new Date().toISOString(),
  reason: 'Invalid credentials'
});
```

## Conclusion

This enhanced authentication system provides a robust foundation for the ADE Swipe Festival App with improved security, GDPR compliance, and user experience. The implementation follows industry best practices while maintaining compatibility with the existing system architecture.

The guest account functionality enables immediate user engagement while providing a smooth upgrade path to registered accounts. The dual-token system ensures security while maintaining user sessions, and the comprehensive audit logging supports compliance requirements.

Regular security reviews and compliance audits should be conducted to ensure the system remains secure and compliant as it evolves.