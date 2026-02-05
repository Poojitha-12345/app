# Galaxy Granite Factory - Slab Tracking & Dispatch System PRD

## Original Problem Statement
Build a simple, fast, and reliable slab tracking and dispatch system for a large granite manufacturing unit (Galaxy Granite Factory) producing around 5,00,000 sq ft per month, operating with daily loading in a dusty and wet factory environment.

## User Choices
- JWT-based custom authentication with roles (operator, supervisor, admin)
- QR codes auto-generated when registering a slab (printable)
- Archive to MongoDB collections + Excel/CSV export
- User-friendly and easy access UI for factory workers
- No SMS integration for now (deferred)

## User Personas
1. **Factory Operators**: Register slabs at cutting stage, dispatch slabs to trucks
2. **Supervisors**: Monitor daily dispatch, manage slab inventory, delete slabs if needed
3. **Admin**: Full access including user management and archive creation

## Core Requirements
- Each slab identified by unique Slab ID (format: GG-YY-X-NNNNNN)
- Quality color coding: Green = Commercial, Red = Low Commercial
- Mobile-first UI with large touch targets for factory environment
- Minimal clicks to complete any action
- Excel/CSV export capability
- Monthly data archiving

## Architecture

### Backend (FastAPI + MongoDB)
- `/app/backend/server.py` - Main API server
- Authentication: JWT tokens with 24-hour expiry
- Database: MongoDB with collections for users, slabs, dispatches, archives

### Frontend (React + Tailwind + Shadcn UI)
- `/app/frontend/src/` - React application
- Mobile-first responsive design
- Industrial brutalist theme with high contrast

## What's Been Implemented (Feb 5, 2026)

### Backend APIs
- ✅ `/api/auth/login` - JWT authentication
- ✅ `/api/auth/register` - Create new users (admin only)
- ✅ `/api/auth/users` - List/delete users
- ✅ `/api/slabs` - CRUD operations for slabs
- ✅ `/api/slabs/count` - Get inventory stats
- ✅ `/api/slabs/bulk-import` - Bulk CSV import (NEW)
- ✅ `/api/dispatch` - Create and list dispatches
- ✅ `/api/dispatch/summary` - Daily dispatch summary
- ✅ `/api/analytics/inventory` - Inventory analytics (NEW)
- ✅ `/api/analytics/dispatch-trend` - Dispatch trend analytics (NEW)
- ✅ `/api/export/slabs` - Export slabs to CSV format
- ✅ `/api/export/dispatches` - Export dispatches to CSV format
- ✅ `/api/archive` - Monthly archive management
- ✅ `/api/parties` - Get unique party names
- ✅ `/api/vehicles` - Get unique vehicle numbers

### Frontend Pages
- ✅ Login Page - Industrial themed with background image
- ✅ Dashboard - Stats cards, quick actions, today's summary
- ✅ Slab Registration - Auto-generate ID, dimensions, quality selection, QR code
- ✅ Loading/Dispatch - **Camera QR scanning (NEW)**, manual mode, search slab, dispatch
- ✅ Daily Summary - Quality breakup, vehicle-wise, party-wise stats
- ✅ **Inventory Dashboard (NEW)** - Status/quality pie charts, dispatch trends, top parties/vehicles
- ✅ **Bulk Import (NEW)** - CSV upload, validation, preview, batch import
- ✅ Reports - Date range selection, CSV export
- ✅ Archives - Create monthly archive, view/download
- ✅ User Management - Create/delete users (admin only)

### Features
- ✅ Mobile-first responsive design
- ✅ Bottom navigation for mobile
- ✅ Large touch targets (48px minimum)
- ✅ Quality color coding (Green/Red)
- ✅ QR code generation with print functionality
- ✅ **Camera-based QR scanning (NEW)**
- ✅ **Bulk CSV import with validation (NEW)**
- ✅ **Interactive charts and analytics (NEW)**
- ✅ Auto-capture of dispatch date/time
- ✅ Role-based access control
- ✅ Toast notifications

## Prioritized Backlog

### P0 (Critical) - DONE
- [x] User authentication
- [x] Slab registration
- [x] Dispatch recording
- [x] Daily summary

### P1 (Important)
- [ ] QR code scanning with camera (currently manual entry only)
- [ ] SMS notifications for dispatch alerts
- [ ] Bulk slab registration via CSV import

### P2 (Nice to Have)
- [ ] Dashboard analytics charts
- [ ] Slab photo capture
- [ ] GPS location tracking for vehicles
- [ ] Multi-language support (Hindi)

## Credentials
- **Admin Login**: username: `admin`, password: `admin123`
- **API Base URL**: From `REACT_APP_BACKEND_URL` in `/app/frontend/.env`

## Next Tasks
1. Implement actual QR scanning using device camera
2. Add SMS notifications for dispatch alerts
3. Add bulk import functionality for slabs
4. Implement dashboard charts using Recharts
