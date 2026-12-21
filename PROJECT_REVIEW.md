# Swara project review and implementation

## Inspection

The existing Vite/React frontend used three role portals, a shared dashboard layout, Axios services, JWT session storage and protected routes. Login and registration shared one large component. The Admin portal contained seven page components in a single file, and the Student portal contained four. The existing FastAPI application is `backend/main.py`, with `app` as its ASGI instance. Its routers use SQLAlchemy models, PostgreSQL and Alembic. The backend already included role checks, staff approval, complaint routing, notifications and an Admin seed script.

The existing theme uses Frost Aqua, Ocean Teal and Peach Coral. The landing and authentication designs were retained. No complaint records were inserted.

## Findings and changes

- No process was listening on host port 8000 during inspection. Starting `main:app` with Uvicorn succeeded. The application already had `/`, `/docs`, `/openapi.json` and `/api/health`. The historical reason the server was absent could not be established.
- PostgreSQL is reachable from the host. The sandbox could not reach the local ports, so host-side checks were needed. `/api/health/database` now checks connectivity separately and returns 503 on failure. The root response no longer implies that a database connection has been checked.
- The seed previously updated an existing account and password. It now leaves a matching Admin unchanged and refuses identity conflicts.
- Role pages now live in individual modules. Each role has its own layout and navigation configuration, using the shared dashboard shell. Landing, login and registration views were moved into page folders. Portal loading is deferred until needed.
- Dashboard charts now use counts and monthly aggregates from actual complaints and ticket history. Empty charts show an explanatory state without fabricated slices. Staff resolution trends count each ticket in its first resolved month.
- Added lightweight page transitions and reduced-motion support. The existing palette and responsive sidebar styles remain in use.
- Backend-only seed configuration was updated with the requested initial credentials. Development reset-token exposure was disabled in the local environment and default configuration.

## Running locally

From the `Swara` directory in PowerShell, with PostgreSQL running and `backend/.env` configured

```powershell
Set-Location backend
.\venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
```

Alternatively, ` .\venv\Scripts\python.exe run_backend.py` uses `API_HOST` and `API_PORT` if configured. To install dependencies in a fresh environment, create a virtual environment and install `requirements.txt` first.

In a second terminal from `Swara`

```powershell
Set-Location frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```

Frontend [http://127.0.0.1:5173](http://127.0.0.1:5173). Backend [http://127.0.0.1:8000](http://127.0.0.1:8000). API documentation [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs). `frontend/.env.example` documents `VITE_API_BASE_URL`. Change it if the API port changes.

## Login and registration correction

Registration checks email and USN/employee ID across accounts. Previously login also filtered by the selected role, which could hide an existing account. Email login now resolves the stored account role and verifies its password. The role selector only resolves IDs shared by multiple accounts. Duplicate registration reports whether the email or ID already exists and offers an email sign-in shortcut. Registration never changes an existing password.

Authentication regression tests use an isolated in-memory database and cover duplicate registration, role detection, incorrect passwords, staff approval and role restrictions.

To recover a forgotten password on a locally administered database, run from `backend`

```powershell
.\venv\Scripts\python.exe -m scripts.reset_password --email your-email@example.com
```

The command prompts for a new password twice without displaying it. It requires local database access, updates only the matching account and invalidates its outstanding reset codes. Existing JWT sessions remain valid until expiry. Choose a new password if one was shared in a screenshot.

## Admin initialization

The requested initial email is `admin@svce.edu.in`. The requested initial password is configured in the ignored backend `.env` file. The local database already contains this Admin, and its password does **not** match the requested initial password. The seed was run and made no changes. Use the existing password to sign in. The requested initial password applies only to a newly created account.

For a fresh database, set `INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_EMP_ID` and `INITIAL_ADMIN_PASSWORD` in `backend/.env`, then run from `backend`

```powershell
.\venv\Scripts\python.exe -m alembic upgrade head
.\venv\Scripts\python.exe -m scripts.seed_admin
```

The script hashes the password with bcrypt and does not change an existing Admin. To change a known password, open **Forgot Password?**, enter the account identifier, current password and new password twice, then select **Reset Password**. The backend verifies the current password and saves the change. Forgotten-password delivery is not configured, so recovery without the current password requires the local operator command above.

Landing-page login and Get Started buttons always open the login screen. Remembered sessions can still be used to access a dashboard directly until logout or expiry.

## Verification

| Check | Result |
| --- | --- |
| Uvicorn host startup | Successful on 127.0.0.1:8000 |
| `/`, `/docs`, `/openapi.json`, `/api/health` | HTTP 200 over local HTTP |
| `/api/health/database`, PostgreSQL `SELECT 1` | Successful on host |
| Alembic current | `b8d2f4a9c101 (head)` |
| Complaint count | 0 |
| Admin seed | Existing account retained |
| Requested Admin password login | HTTP 401, existing password differs |
| Admin and Student dashboards | HTTP 200 using locally signed test sessions for existing active users |
| Cross-role access and public Admin registration | HTTP 403 |
| Staff dashboard | No active staff account available to test |
| Frontend | Production build and ESLint passed |
| Browser | Landing, login and registration navigation rendered |
| Empty chart rendering | Doughnut, bar and trend states passed server-render checks |
| Python tests | Dashboard aggregation and two multilingual tests passed |

Read-only Admin API checks also passed for profile, complaints, staff requests, users, departments, reports and notifications. Student profile, complaints, notifications, departments, languages and AI capabilities returned 200.

The existing end-to-end test creates complaint records, so it was deliberately excluded. Live registration, complaint submission, staff actions, successful password-based login and authenticated dashboard visuals were not verified. Responsive breakpoints and animations were implemented and inspected in CSS, but not exhaustively exercised in a browser. The build reports a large shared chart bundle. Optional server-side speech models and password-reset delivery remain dependent on local configuration.

## Final structure

```text
frontend/src/
  assets/
  components/                 shared UI, charts, voice input and modals
  context/                    authentication provider and context
  hooks/useAuth.js
  layouts/                    DashboardLayout and three role layouts
  pages/
    Landing/                  LandingPage.jsx and CSS
    Authentication/
      EyeIcon.jsx
      Login/                  LoginPage.jsx and CSS
      Register/               RegisterPage.jsx
      ForgotPassword/         ForgotPassword.jsx
    student/                  StudentPortal, Dashboard, RaiseComplaint,
                              MyComplaints, TrackStatus
    staff/                    StaffPortal, staffActions, Dashboard,
                              AssignedComplaints
    admin/                    AdminPortal, Dashboard, Complaints, StaffApprovals,
                              ManageUsers, Departments, Reports, Settings
  routes/                     protected routes and role redirects
  services/                   Axios client and API services
  styles/dashboard.css
  App.jsx, main.jsx
backend/
  main.py, run_backend.py, config.py, database.py
  authentication/             password hashing, JWT and role dependencies
  models/                     SQLAlchemy models and enums
  routers/                    auth, student, staff, admin, AI, departments,
                              notifications and uploads
  schemas/                    request and response schemas
  services/                   complaint, dashboard, notification, serializer and AI services
  alembic/versions/           two existing migrations
  scripts/seed_admin.py
  tests/                      existing AI/E2E tests and dashboard metric tests
  middleware/, utils/, requirements.txt, alembic.ini, .env.example
```

## File inventory

The original working tree already contained uncommitted changes. The inventory below describes this pass. Existing unrelated changes were retained.

### Moved views

- `frontend/src/Landingpage.jsx` → `frontend/src/pages/Landing/LandingPage.jsx`
- `frontend/src/LandingPage.css` → `frontend/src/pages/Landing/LandingPage.css`
- `frontend/src/Loginpage.jsx` → `frontend/src/pages/Authentication/Login/LoginPage.jsx` (registration markup extracted)
- `frontend/src/Loginpage.css` → `frontend/src/pages/Authentication/Login/LoginPage.css`

### Modified files

- `backend/routers/auth.py`
- `backend/schemas/auth.py`
- `frontend/src/pages/Authentication/Login/LoginPage.jsx`
- `frontend/src/pages/Authentication/Register/RegisterPage.jsx`
- `README.md`
- `backend/main.py`
- `backend/config.py`
- `backend/database.py`
- `backend/.env.example`
- `backend/.env (local, ignored)`
- `backend/scripts/seed_admin.py`
- `backend/routers/admin.py`
- `backend/routers/student.py`
- `backend/routers/staff.py`
- `frontend/src/App.jsx`
- `frontend/src/context/AuthContext.jsx`
- `frontend/src/routes/ProtectedRoute.jsx`
- `frontend/src/layouts/DashboardLayout.jsx`
- `frontend/src/components/DepartmentChart.jsx`
- `frontend/src/components/ComplaintDetailModal.jsx`
- `frontend/src/components/EmptyState.jsx`
- `frontend/src/components/LoadingSpinner.jsx`
- `frontend/src/components/StatCard.jsx`
- `frontend/src/components/StatusBadge.jsx`
- `frontend/src/components/StatusTimeline.jsx`
- `frontend/src/components/NotificationList.jsx`
- `frontend/src/components/ProfileView.jsx`
- `frontend/src/styles/dashboard.css`
- `frontend/src/pages/student/StudentPortal.jsx`
- `frontend/src/pages/staff/StaffPortal.jsx`
- `frontend/src/pages/admin/AdminPortal.jsx`

### New files

- `backend/tests/test_auth_identity.py`
- `frontend/src/pages/Authentication/ForgotPassword/ForgotPassword.jsx`
- `backend/run_backend.py`
- `backend/services/dashboard_metrics.py`
- `backend/tests/test_dashboard_metrics.py`
- `frontend/src/components/ComplaintChart.jsx`
- `frontend/src/context/authState.js`
- `frontend/src/hooks/useAuth.js`
- `frontend/src/routes/roleRoutes.js`
- `frontend/src/layouts/StudentLayout.jsx`
- `frontend/src/layouts/StaffLayout.jsx`
- `frontend/src/layouts/AdminLayout.jsx`
- `frontend/src/pages/staff/staffActions.js`
- `frontend/src/pages/Authentication/EyeIcon.jsx`
- `frontend/src/pages/Authentication/Register/RegisterPage.jsx`
- `PROJECT_REVIEW.md`
- `frontend/src/pages/student/Dashboard/Dashboard.jsx`
- `frontend/src/pages/student/MyComplaints/MyComplaints.jsx`
- `frontend/src/pages/student/RaiseComplaint/RaiseComplaint.jsx`
- `frontend/src/pages/student/TrackStatus/TrackStatus.jsx`
- `frontend/src/pages/staff/AssignedComplaints/AssignedComplaints.jsx`
- `frontend/src/pages/staff/Dashboard/Dashboard.jsx`
- `frontend/src/pages/admin/Complaints/Complaints.jsx`
- `frontend/src/pages/admin/Dashboard/Dashboard.jsx`
- `frontend/src/pages/admin/Departments/Departments.jsx`
- `frontend/src/pages/admin/ManageUsers/ManageUsers.jsx`
- `frontend/src/pages/admin/Reports/Reports.jsx`
- `frontend/src/pages/admin/Settings/Settings.jsx`
- `frontend/src/pages/admin/StaffApprovals/StaffApprovals.jsx`
