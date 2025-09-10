# ADE Swipe Festival App - Authentication System Design (MVP)

## Executive Summary

This document outlines the technical architecture for a simplified guest account authentication system that enables immediate user access while providing optional account upgrade capabilities.

## Core Requirements (MVP)

### Essential Features
1. **Guest Account Creation** - Automatic UUID-based account after onboarding
2. **JWT Token System** - Access + Refresh token with basic security
3. **Account Upgrade** - Guest to email/password conversion
4. **GDPR Compliance** - Basic data minimization with UUID approach

### Out of Scope for MVP
- Social authentication (Google/Apple)
- Advanced security monitoring
- Comprehensive audit logging
- Complex rate limiting

## System Overview

### Authentication Flow
```mermaid
flowchart TD
    A[User Completes Onboarding] --> B[Create Guest Account]
    B --> C[Generate JWT Tokens]
    C --> D[User Access App]
    D --> E{Want to Upgrade?}
    E -->|Yes| F[Upgrade to Email Account]
    E -->|No| G[Continue as Guest]
    F --> H[Email + Password Registration]
    H --> I[Link Existing Data]
```

## Database Schema (MVP)

### Enhanced User Model
**Core Changes:**
- Add `isGuest` boolean field (default: true)
- Add `guestUuid` string field for anonymous identification
- Make `email` and `passwordHash` optional
- Add `emailVerified` boolean field

**New Tables:**
- **RefreshToken**: Token storage and rotation
- **UserAuditLog**: Basic activity tracking (GDPR requirement)

### Key Relationships
- User → RefreshTokens (1:many)
- User → AuditLogs (1:many)

## API Architecture (MVP)

### Core Endpoints
1. **POST /api/auth/guest** - Create guest account
2. **POST /api/auth/refresh** - Refresh access token
3. **POST /api/auth/upgrade/email** - Upgrade guest to email account
4. **POST /api/auth/login** - Standard email/password login
5. **POST /api/auth/logout** - Token revocation
6. **GET /api/auth/me** - Current user info

### JWT Token Strategy
- **Access Token**: 15 minutes expiration
- **Refresh Token**: 7 days expiration
- **Auto-Refresh**: 5 minutes before expiration
- **Token Rotation**: New refresh token on each refresh

## Frontend Architecture (MVP)

### State Management
- **Zustand Store**: Centralized auth state
- **Secure Storage**: Native secure storage for tokens
- **Auto-Refresh**: HTTP interceptor for token management

### User Experience Flow
1. **Onboarding Complete** → Auto-create guest account. User can use the whole app with the guest account, except the social functionalities. 
2. **Lgoin Screen** → Show the login screen (Login.tsx) when the user is not logged in and wants to access the social-page (social.tsx). (The implementation of the social-page will come later.). The user also has the option to register a new account. 
3. **Data Continuity** → All preferences preserved. The account is the same with all its data. After registration, the user is able to login, even with another UUID (f.e. on another device). 

## Security Basics (MVP)

### Transport Security
- **HTTPS Only**: All authentication endpoints
- **Basic CORS**: Simple origin and method restrictions
- **Security Headers**: Essential headers only

### Token Security
- **Secure Storage**: Platform keychain/keystore
- **Token Rotation**: Refresh tokens rotated on use
- **Expiration**: Short-lived access tokens

### Password Security
- **Basic Validation**: Minimum 8 characters
- **Secure Hashing**: bcrypt with 12 rounds

## GDPR Compliance (MVP)

### Data Minimization
- **UUID Identification**: No device IDs stored
- **Anonymous Guest Accounts**: Minimal data collection
- **Optional Registration**: User choice for data provision

### User Rights (Basic)
- **Right to Erasure**: Account deletion possible
- **Consent**: Implicit consent for essential functionality

### Audit Requirements
- **Basic Logging**: Account creation, upgrades, login events
- **IP Anonymization**: Last octet removed
- **Retention**: 1 year maximum for audit logs

## Technical Stack (MVP)

### Backend
- **Framework**: NestJS
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: JWT with Passport.js
- **Validation**: Zod schemas

### Frontend
- **Framework**: React Native with Expo
- **State**: Zustand
- **Storage**: Expo SecureStore
- **HTTP Client**: Axios with interceptors

### Infrastructure
- **Database**: PostgreSQL (existing)
- **Deployment**: Existing infrastructure


## Future Enhancements (Post-MVP)

### Phase 2 Features
- Social authentication (Google/Apple)


This MVP design provides immediate user access while establishing a foundation for future enhancements, balancing simplicity with security and compliance requirements.