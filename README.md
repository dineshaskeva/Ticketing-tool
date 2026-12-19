# AskEva Ticketing Tool

A multi-tenant SaaS customer support ticketing UI built with **React 18**, **Vite**, **Tailwind CSS v3**, **Framer Motion**, **React Router v6**, **Zustand**, **Recharts**, and **@dnd-kit**.

> **Frontend-only demo:** All data lives in-memory inside Zustand stores pre-populated with realistic Indian SaaS tenants, users, tickets, SLA timers, leads, and financial ledgers.

---

## Setup & Running Locally

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### Scripts
- `npm run dev` — Start Vite development server
- `npm run build` — Build production bundle (`dist/`)
- `npm run lint` — Run ESLint across `src/`
- `npm run preview` — Preview production build locally

---

## Demo Logins (All 6 Roles)

Any non-empty password works on the Login screen, or use the **Quick demo login** row / bottom-sidebar **Demo Role Switcher**.

| Role | Name | Email | Tenant / Scope |
| --- | --- | --- | --- |
| **Superadmin** | Aarav Mehta | `superadmin@askeva.in` | AskEva Platform |
| **Admin** | Priya Sharma | `priya@nexoratech.in` | Nexora Tech |
| **Manager** | Rohan Kulkarni | `rohan@nexoratech.in` | Nexora Tech |
| **Team Lead (TL)** | Ravi Deshmukh | `ravi@nexoratech.in` | Nexora Tech |
| **Agent** | Karthik Subramanian | `karthik@nexoratech.in` | Nexora Tech |
| **Customer** | Aditi Chatterjee | `aditi@brightretail.in` | Nexora Tech (BrightRetail) |

*(Secondary demo tenant `Verve Logistics` is also seeded with `vikram@vervelogistics.in` and isolated tickets/users.)*

---

## Feature Checklist

### Architecture & RBAC
- [x] Multi-tenant data scoping (`currentUser.companyId`) across all tickets, users, finances, approvals, canned replies, and notifications
- [x] 6 roles (`superadmin`, `admin`, `manager`, `tl`, `agent`, `customer`) with `ProtectedRoute` and `<RequirePermission>` hiding unauthorized UI
- [x] Live per-company permission toggles in Superadmin **Access Control** that update Admin UI immediately
- [x] Strict billing privacy: Admins never see any AskEva price, invoice, or purchase amount

### Ticketing, SLA & Jira Workflow
- [x] Auto-incrementing `#ASK-xxx` ticket IDs with automatic acknowledgement system message
- [x] Explicit status transition validation via `ticketService.canTransition(role, from, to)`
- [x] SLA tracking (`High` 4h, `Medium` 24h, `Low` 48h) with animated `SLARing` and automatic `<20%` SLA at-risk escalation + audit log entry
- [x] Moving to `in_progress` auto-sends a public customer message and notification toast
- [x] Priority change flow (Manager/TL only) with mandatory/optional reason modal, SLA reset, routing update, audit entry, and customer notification
- [x] Agent code-change approval flow -> Manager/TL Approve/Reject (reason required) -> mock **Push to Jira** (`ASK-JRA-xx`) -> Resolve with `ConfettiCheck`
- [x] Drag-and-drop Kanban board (`@dnd-kit`) with invalid drop snap-back and explanatory toast

### Portals & Dashboards
- [x] **Customer Portal**: My Tickets, Raise Ticket (`ConfettiCheck` confirmation), Track Ticket (`Stepper`, public-only chat, 5-star rating, Reopen with reason), Feedback & Suggestion Box
- [x] **Admin**: Dashboard, Team Directory (seat limits + temp password generator), Customers Directory (ticket history), Tickets, Company Finance (INR + CSV), Jira Settings, Subscription (no pricing), Help Center, Audit Log
- [x] **Manager / TL**: Dashboard (Needs Attention triage), Ticket Queue (bulk lowest-load auto-assign), Kanban, Approvals, Team, Customers, Reports (CSV export), Jira Settings, Audit Log
- [x] **Agent**: SLA-sorted My Tickets with quick `Start`, Kanban (own tickets), Canned Replies
- [x] **Superadmin**: Executive Dashboard, Companies (plan/renewal/purchase amount), Manage Admins (no Superadmin creation), Sales Leads Kanban (`Won` -> one-click company onboarding), Platform Finance (INR + CSV), Access Control Matrix
