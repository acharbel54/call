# 🔐 Authentication Setup Guide

This guide explains how to set up the full-featured Senegalese call center with authentication.

## ✅ What's New

### 🔐 **Authentication System**
- JWT-based authentication with secure password hashing
- Role-based access control (Admin/Agent)
- Session management with automatic cleanup
- Login/logout functionality

### 👥 **Enhanced Agent Management**
- Full agent profiles with Senegalese context
- Department assignments (Sales, Support, Accounting)
- Agent status management (Available, Busy, Paused, Unavailable)
- Call history and statistics per agent

### 🎯 **Role-Based Features**
- **Admins**: Full dashboard access, can create new agents, view all calls
- **Agents**: Personal dashboard, own call history, status management

## 🚀 Quick Start

### 1. **Database Setup**
Run the new migration to add authentication tables:
```sql
-- This adds authentication fields to agents table and creates sessions table
-- File: supabase/migrations/20260201100000_add_authentication.sql
```

### 2. **Environment Configuration**
Update your `.env` file with JWT configuration:
```env
JWT_SECRET=your-super-secret-jwt-key-change-in-production-senegal-call-center-2024
JWT_EXPIRES_IN=24h
```

### 3. **Start the Application**
```bash
npm run start
# or
start.bat
```

## 👤 Default Login Credentials

### Admin Account
- **Email**: `awa.diop@callcenter.sn`
- **Password**: `password123`
- **Role**: Administrator
- **Department**: Sales
- **Extension**: 101

### Agent Account
- **Email**: `mamadou.ndiaye@callcenter.sn`
- **Password**: `password123`
- **Role**: Agent
- **Department**: Sales
- **Extension**: 102

### Other Agents
- **Fatou Fall**: `fatou.fall@callcenter.sn` (Support, 103)
- **Ousmane Seck**: `ousmane.seck@callcenter.sn` (Support, 104)
- **Aminata Ba**: `aminata.ba@callcenter.sn` (Accounting, 105)

All use password: `password123`

## 🎯 Features by Role

### 🔧 **Admin Features**
- **Full Dashboard**: View all agents, calls, and statistics
- **Agent Management**: Create new agents with the "Nouvel Agent" button
- **Call Simulation**: Test the system with simulated calls
- **System Control**: Reset simulations, manage queues

### 👤 **Agent Features**
- **Personal Dashboard**: View own calls and queue assignments
- **Status Management**: Change availability status with reasons
- **Call History**: View personal call statistics and history
- **Profile Management**: Update personal information

## 🔄 User Flow

### 1. **Login Process**
1. User enters email and password
2. System validates credentials and generates JWT token
3. Token stored in localStorage for session persistence
4. User redirected to appropriate dashboard based on role

### 2. **Dashboard Access**
- **Navigation**: Switch between "Tableau de Bord" and "Mon Profil"
- **Real-time Updates**: Live call data via Socket.io
- **Status Indicator**: Current agent status shown in header

### 3. **Agent Status Management**
- Click "Statut" button to change availability
- Options: Available, Paused (with reason), Unavailable
- Status changes reflected immediately in dashboard

## 🔐 Security Features

### **Password Security**
- Passwords hashed with bcrypt (12 salt rounds)
- No plain text passwords stored in database
- Secure password validation

### **JWT Security**
- Tokens expire after 24 hours (configurable)
- Secure token generation with strong secret
- Automatic session cleanup for expired tokens

### **Role-Based Access**
- API endpoints protected with authentication middleware
- Admin-only endpoints for sensitive operations
- Data filtering based on user role and permissions

## 🛠️ API Endpoints

### **Authentication**
- `POST /api/login` - User login
- `POST /api/logout` - User logout
- `GET /api/me` - Get current user profile

### **Agent Management**
- `POST /api/register` - Create new agent (admin only)
- `POST /api/agent/status` - Update agent status
- `GET /api/agent/calls` - Get agent call history

### **Call Management**
- `POST /api/calls/:callId/notes` - Add call notes
- `GET /api/dashboard` - Get dashboard data (role-filtered)

## 🎨 UI Components

### **Login Component**
- Clean, professional login form
- Demo login buttons for quick access
- Senegalese branding and context
- Dark/light theme support

### **Agent Profile Component**
- Comprehensive agent statistics
- Call history with filtering
- Status management modal
- Personal information display

### **Enhanced Dashboard**
- Role-based feature visibility
- Admin controls for agent creation
- Real-time status indicators
- French localization

## 🔧 Development Notes

### **Database Schema**
- Enhanced `agents` table with authentication fields
- New `user_sessions` table for JWT management
- New `call_notes` table for call documentation
- Proper indexes for performance

### **Security Middleware**
- `authenticateToken()` - Validates JWT tokens
- `requireAdmin()` - Restricts admin-only endpoints
- Automatic session cleanup every hour

### **Frontend State Management**
- JWT token stored in localStorage
- Agent info cached for quick access
- Automatic token validation on app start
- Graceful logout on token expiration

## 🎯 Next Steps

### **Possible Enhancements**
1. **Password Reset**: Email-based password recovery
2. **Two-Factor Authentication**: SMS or app-based 2FA
3. **Advanced Reporting**: Detailed analytics and reports
4. **Real-time Notifications**: Push notifications for calls
5. **Mobile App**: React Native mobile application

### **Production Deployment**
1. **Environment Security**: Strong JWT secrets, secure database
2. **HTTPS/WSS**: Secure connections for production
3. **Rate Limiting**: Protect against brute force attacks
4. **Monitoring**: Log authentication events and failures
5. **Backup Strategy**: Regular database backups

## 🎉 Ready to Use!

Your Senegalese call center now has a complete authentication system with:
- ✅ Secure login/logout
- ✅ Role-based access control
- ✅ Agent profile management
- ✅ Enhanced dashboard features
- ✅ French localization
- ✅ Senegalese context (names, phone numbers, etc.)

**Login and start managing your call center!** 🚀