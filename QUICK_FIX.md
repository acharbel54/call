# 🚀 Quick Fix - Database Setup

## The Issue
The database tables don't exist yet, so authentication fails.

## ✅ Quick Solution

### Step 1: Set Up Database Tables
1. **Go to your Supabase Dashboard**: https://supabase.com/dashboard
2. **Open your project** (the one with URL: `https://zyocbdeoklixntkbwabd.supabase.co`)
3. **Click "SQL Editor"** in the left sidebar
4. **Copy and paste** the entire content of `SUPABASE_SETUP.sql` into the SQL editor
5. **Click "Run"** to execute the SQL

### Step 2: Test the Login
1. **Frontend is running**: http://localhost:5173 ✅
2. **Backend is running**: http://localhost:3001 ✅
3. **Try logging in** with:
   - **Admin**: `awa.diop@callcenter.sn` / `password123`
   - **Agent**: `mamadou.ndiaye@callcenter.sn` / `password123`

## 🎯 What the SQL Does

- ✅ Creates all necessary tables (`agents`, `calls`, `user_sessions`, etc.)
- ✅ Adds 5 Senegalese agents with proper data
- ✅ Inserts sample call history
- ✅ Sets up indexes for performance
- ✅ Creates helper functions for phone numbers and demo reset

## 🔐 Login Credentials

After running the SQL, you can login with:

### Admin Account
- **Email**: `awa.diop@callcenter.sn`
- **Password**: `password123`
- **Role**: Administrator
- **Can**: Create agents, view all data, manage system

### Agent Accounts
- **Mamadou**: `mamadou.ndiaye@callcenter.sn` / `password123` (Sales)
- **Fatou**: `fatou.fall@callcenter.sn` / `password123` (Support)
- **Ousmane**: `ousmane.seck@callcenter.sn` / `password123` (Support)
- **Aminata**: `aminata.ba@callcenter.sn` / `password123` (Accounting)

## 🎉 After Setup

Once the SQL is run, you'll have:
- ✅ Full authentication system working
- ✅ Senegalese agents with proper names and phone numbers
- ✅ Role-based access (Admin vs Agent)
- ✅ Call simulation with automatic routing
- ✅ French interface with Senegalese context

**Just run the SQL and you're ready to go!** 🚀