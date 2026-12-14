# CampusFix

A smart campus issue reporting and tracking platform built with the MERN stack.

## Problem
Students report broken equipment, leaks or Wi-Fi faults verbally and cannot see whether anything happens.

## Solution
One place to report a problem, support an existing report instead of duplicating it, and follow it until staff resolve it.

## Features
- **Students:** register, report with up to 3 photos, track a timeline, comment, support, reopen, notifications
- **Admins:** dashboard, filters, assignment, priority, status, internal notes, departments, staff accounts, analytics, reopen window
- **Staff:** assigned tasks, start work, notes, resolve with description and photos
- **Duplicate detection:** deterministic (same category and building, compatible room, word overlap). It is not AI.

## How CampusFix works

Three roles work on the same complaint. Each action updates one record in MongoDB, so everyone sees the same status.

| Role | Responsibility | Account created by |
|---|---|---|
| Student | Reports problems and checks the fix | Self-registration |
| Admin | Reviews, prioritises and assigns | Set up in the database |
| Maintenance staff | Does the repair | Admin |

### Overall flow

```mermaid
flowchart TD
    A[Student reports an issue] --> B{Similar open issue?}
    B -- Yes --> C[Student supports it]
    B -- "No, or report anyway" --> D[Submitted]
    D --> E[Admin reviews]
    E -- Invalid --> R[Rejected with reason]
    E --> F[Admin assigns department and staff: Assigned]
    F --> G[Staff starts work: In Progress]
    G --> H[Staff adds resolution: Resolved]
    H --> I{Fixed?}
    I -- Yes --> J[Done]
    I -- "No, within 7 days" --> K[Reopened]
    K --> G
```

### Student workflow
1. Register, then log in.
2. Open **Report issue** and enter the title, description, category, location and up to 3 photos.
3. CampusFix checks for a similar open complaint at the same place. The student can support it or report a new one.
4. A ticket ID such as `CF-2026-00001` is created.
5. Follow the status and timeline under **My complaints**, and reply in the comments.
6. If a resolved problem is not fixed, reopen it with a reason within 7 days (the admin can change this period).

### Admin workflow
1. See new complaints on the **Dashboard** or under **Complaints**.
2. Open a complaint and set it to **Under Review**, or reject it with a reason.
3. Set the priority.
4. Choose the department and staff member, then save the assignment.
5. Send public replies to the student, or add internal notes that students cannot see.
6. Monitor overdue complaints and analytics.
7. Manage departments, staff accounts and the reopen period.

### Maintenance staff workflow
1. Log in and see assigned complaints under **My tasks**.
2. Open a task to read the description, location and photos.
3. Click **Start Work**.
4. Add work notes if needed.
5. Describe the fix, optionally upload photos, and click **Mark as Resolved**.

Staff can only open complaints assigned to them.

### How the roles are connected

| Action | Status afterwards | Who is notified |
|---|---|---|
| Student submits | Submitted | Student, admins |
| Admin reviews | Under Review | Student |
| Admin assigns staff | Assigned | Student, staff member |
| Admin changes priority | Unchanged | Assigned staff member |
| Staff starts work | In Progress | Student |
| Staff resolves | Resolved | Student |
| Admin rejects | Rejected | Student |
| Student reopens | Reopened | Student, admins, assigned staff |
| Student comments | Unchanged | Admins |
| Admin replies | Unchanged | Student |
| 5th student supports | Unchanged | Admins |

### Priority and due time

| Priority | Due after |
|---|---|
| Critical | 1 day |
| High | 3 days |
| Medium (default) | 7 days |
| Low | 14 days |

A complaint that is still open after its due time is shown as overdue.

### Modules

| Module | What it does |
|---|---|
| Authentication | Registration, login, role-based access |
| Complaints | Report, track, comment, reopen |
| Duplicate detection and support | Reduces repeat tickets |
| Assignment and resolution | Moves work from admin to staff |
| Departments and users | Admin manages teams and accounts |
| Notifications | Tells each role what changed |
| Analytics | Charts by category, status, month and department |

## Technologies
React, Vite, React Router, Tailwind CSS, React Hook Form, Zod, Axios, Recharts, Sonner, Lucide, Node.js, Express, MongoDB, Mongoose, JWT, bcryptjs, Multer, Cloudinary (optional), Helmet, Vitest, Supertest.

## Architecture
```
React (client) --/api--> Express: routes > middleware > controllers > services > Mongoose > MongoDB
```
- The session is a JWT in an HttpOnly, SameSite=Lax cookie. The dev server (and Vercel rewrite) proxies `/api`, so it stays same-origin.
- Roles are read from the database on every request.
- Comments, supports and notifications are separate collections.
- Notifications use polling (20 s).

## Folder structure
```
client/src  components, layouts, pages, hooks, context, services, utils, validations
server      config, controllers, middleware, models, routes, services, utils, validators, tests
```

## Database
| Collection | Purpose |
|---|---|
| users | students, staff, admin |
| issues | complaint, location, assignment, status history |
| comments | public replies and internal notes |
| supports | unique per (issue, student) |
| departments, notifications, counters, settings | supporting data |

## API
All responses: `{ success, message, data }`.

| Area | Endpoints |
|---|---|
| Auth | POST `/api/auth/register`, `/login`, `/logout`; GET `/me` |
| Issues | POST `/api/issues`, `/issues/check-duplicates`; GET `/issues/my`, `/issues/stats`, `/issues/:id`; PATCH `/issues/:id/reopen`; POST `/issues/:id/comments`; POST/DELETE `/issues/:id/support` |
| Admin | GET `/api/admin/dashboard`, `/analytics`, `/issues`, `/users`, `/settings`; POST `/users`, `/issues/:id/notes`; PATCH `/issues/:id/status`, `/priority`, `/assign`, `/users/:id`, `/settings` |
| Staff | GET `/api/staff/issues`; PATCH `/issues/:id/status`; POST `/issues/:id/notes`, `/resolve` |
| Departments | GET, POST `/api/departments`; PATCH, DELETE `/:id` (deactivates) |
| Notifications | GET `/api/notifications`; PATCH `/read-all`, `/:id/read` |
| Profile | GET, PATCH `/api/users/profile`; PATCH `/users/change-password` |

## Setup
Needs Node.js 22.12+ and MongoDB (Atlas or local).

```bash
npm run install:all
cp server/.env.example server/.env    # then set MONGO_URI and JWT_SECRET
npm run seed                          # demo data. ERASES the target database
npm run server                        # terminal 1
npm run client                        # terminal 2, open http://localhost:5173
```

## Demo accounts (development only)
Password for all: `Demo@1234`

| Role | Email |
|---|---|
| Admin | admin@campusfix.test |
| Student | student1@campusfix.test (also 2, 3) |
| Staff | ravi@campusfix.test, sunita@campusfix.test, imran@campusfix.test |

## Screenshots
![Landing](docs/screenshots/landing.png)
![Student dashboard](docs/screenshots/student.png)
![Duplicate detection](docs/screenshots/duplicate.png)
![Admin dashboard](docs/screenshots/admin.png)
![Analytics](docs/screenshots/analytics.png)

## Testing
`npm test` runs API workflow tests against `mongodb://127.0.0.1:27017/campusfix_test`.
With Atlas, set `TEST_MONGO_URI` to a separate database whose name contains `test`; it is dropped.

## Deployment
1. **Atlas:** create a cluster and copy the connection string.
2. **Render:** root `server`, build `npm install`, start `npm start`. Set `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET` (32+ characters), `CLIENT_URL` (the Vercel URL, no trailing slash), `CLOUDINARY_URL`.
3. **Vercel:** root `client`. Put your Render URL in `client/vercel.json`.

Do not run the seed script in production. To create the first admin, register an account and change its `role` to `admin` in Atlas.

## Known limitations
- No forgot-password flow or email notifications
- No bulk actions
- Duplicate matching misses differently worded reports and different spellings of a building
- Updates arrive by polling, not instantly
- Without Cloudinary, images are stored on local disk and are lost on hosts such as Render's free tier
- Uploaded image URLs are unguessable but not access-controlled
- Cloudinary and the deployment steps have not been tested
- Frontend has no automated tests
- Logging out signs the user out on all devices
- CSRF protection relies on the SameSite cookie and an Origin check, with no separate CSRF token
- Reassigning a complaint does not notify the previous staff member

## Future improvements
Email notifications, location dropdowns, real-time updates, access-controlled images.

## AI development experience

### Code0

| Task given to Code0 | How it helped | What I verified | Changes made | Result |
|---|---|---|---|---|
| Explain the complaint flow and the files involved | Traced the student, admin and staff steps to their files | Read `server/controllers/work.js`; Under Review is optional | None (explanation only) | Understood how all roles share one Issue record |
| Match "Blk" and "Bldg" in duplicate detection | Proposed the fix and a test, and waited for approval | Ran `npm test`; the new test passes | Updated `duplicates.js` and `api.test.js` | Short forms of building names now match |
| Review authentication and role checks | Found that logout did not revoke the JWT, and that requests without an Origin header are accepted | Ran `npm test` (11 passed) | Logout now revokes the token and a test was added | Old cookies are rejected after logout |

### Other AI assistance
The initial implementation was generated with Claude, which was also used for setup help and for checking Code0's changes.
