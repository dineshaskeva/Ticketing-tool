# AskEva Ticketing Tool

A multi-tenant SaaS technical support ticketing UI built with **React 18**, **Vite**, **Ant Design 6**, plain CSS (`src/global.css`), **Framer Motion**, **React Router v6**, **Redux Toolkit**, **Recharts**, and **@dnd-kit**.

> **Frontend-only demo:** All data lives in Redux Toolkit slices seeded with demo data and persisted to browser storage (`localStorage` for workspace/ticket data across refreshes + `sessionStorage` for the active session, with a **Reset demo data** button on `/login`).

---

## Setup & Running Locally

```bash
npm install
npm run dev
```

*(If opening from the outer folder `d:\Ticketing Tools`, first `cd frontend`.)*

Open `http://localhost:5173` (or `http://localhost:5173/login`) in your browser.

### Project structure

```
src/
├── assets          images + assets.js
├── components
│   ├── elements    shared UI pieces (Button, Modal, DataTable, ...)
│   ├── layout      AppLayout, SideBar, NavBar, PortalLayout
│   ├── modals      every pop-up modal, one folder per feature
│   └── tabs
├── data            all demo and page data
├── hooks
├── pages           one folder per feature, never per role
├── redux
│   ├── apis        RTK Query base API
│   ├── slices      state and actions
│   └── store.js
├── routes          TicketingRouter (all pages and role access), Guard (403 page)
├── services
├── store           everything for localStorage: storageService (keys, read / write), persistence
├── theme           theme.js + theme.jsx (light / dark mode)
└── utils           helpers; utils/entities exports the data
```

**UI components:** built on Ant Design. Import `Button`, `Input`, `Select`, `Form`, `Table`, `Modal`, ... from
`@/components/elements`, not raw `<button>`, `<input>` or `<table>` tags. Colours come from `src/global.css`
(`:root` and `html.dark`), and `src/theme/theme.js` passes them to Ant Design.

**Styles:** layout classes are in `src/global.css`, and they win over Ant Design's own styles.
Reuse the shared classes (`row`, `text-small`, `text-muted`, ...) before adding a new page class.

**Role-based access:** `src/routes/TicketingRouter.jsx` lists every page with the roles that can open it, and
`src/components/layout/navigation.js` holds each role's menu. To give a role a page, add the role there.

### Scripts
- `npm run dev` — Start Vite development server
- `npm run build` — Build production bundle (`dist/`)
- `npm run lint` — Run oxlint across `src/`
- `npm run preview` — Preview production build locally

---

## Deploying to Vercel (SPA Deep Links)

This repository includes [vercel.json](./vercel.json) at the project root with an SPA fallback rewrite:

```json
{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

This ensures direct navigation and page refreshes on deep links such as `/login`, `/admin/settings`, `/manager/kanban`, and `/track/ASK-101` resolve cleanly to `index.html` and React Router.

---

## Demo Logins (All Roles & Agent Tiers)

Any non-empty password works on `/login`, or use the **Quick demo login** row / bottom-sidebar **Demo Role Switcher**.

| Role / Tier | Internal Role | Name | Email | Tenant / Scope |
| --- | --- | --- | --- | --- |
| **Superadmin** | `superadmin` | Aarav Mehta | `superadmin@askeva.in` | AskEva Platform |
| **Support Administrator** | `admin` | Priya Sharma | `priya@nexoratech.in` | Nexora Tech |
| **Manager** | `manager` | Rohan Kulkarni | `rohan@nexoratech.in` | Nexora Tech |
| **Agent (High Permission)** | `tl` | Ravi Deshmukh | `ravi@nexoratech.in` | Nexora Tech |
| **Agent L1 (High Priority)** | `agent` (`L1`) | Karthik Subramanian | `karthik@nexoratech.in` | Nexora Tech |
| **Agent L2 (Med / Low)** | `agent` (`L2`) | Arjun Verma | `arjun@nexoratech.in` | Nexora Tech |
| **Customer** | `customer` | Aditi Chatterjee | `aditi@brightretail.in` | Nexora Tech (BrightRetail) |

*(Secondary demo tenant `Verve Logistics` is also seeded with `vikram@vervelogistics.in` and isolated tickets/users.)*

---

## Feature Checklist

### Architecture & RBAC
- [x] Multi-tenant isolation (`currentUser.companyId`) across tickets, accounts, customers, users, finances, approvals, macros, KB articles, and notifications
- [x] Role-guarded routes (`Guard`) and `<RequirePermission>` hiding unauthorized controls
- [x] Live per-company permission toggles in Superadmin **Access Control**
- [x] Strict billing privacy: Admins never see AskEva pricing, invoices, or purchase amounts

### Ticketing, Routing, SLA & Developer Workflow
- [x] Auto-incrementing `#ASK-xxx` ticket IDs with priority-to-tier auto-routing (`High -> L1`, `Medium/Low -> L2`) among online agents within capacity limits
- [x] 7-stage Kanban & state machine: `New`, `To Do`, `In Progress`, `On Hold`, `With Developer` (`Approval Pending` / `With Developer`), `Review`, `Complete`, plus `Escalated` flags
- [x] SLA tracking (`High` 4h, `Medium` 24h, `Low` 48h) with pause/resume on `On Hold`, automatic `<20%` SLA at-risk escalation, and audit entries logged under **Askeva Automation**
- [x] Editable automated notifications (`created`, `started`, `sentToDev`, `review`, `reminder24h`, `autoCompleted`, `feedbackThankYou`) and sticky-status customer reply re-opening
- [x] Developer handoff with Blueprint notes/logs/steps gate -> High-Permission approval + developer assignment -> mock Jira key (`ASK-JRA-xx`) -> `Dev Complete` back to `ownerAgentId`
- [x] Customer Review verification: **Approve Fix** (`-> Complete` + optional 5-star CSAT) or **Not Fixed** (mandatory reason -> `In Progress`, `reopenCount + 1`), plus 24h reminder & 48h auto-complete

### Workspaces & Settings
- [x] **Customer Portal**: 3-step Raise Ticket wizard with live Knowledge Base deflection, My Tickets, Track Ticket stepper + Review verification, Feedback & Help Center
- [x] **Tickets & Kanban**: List, Kanban, Countdown, and Priority work modes, Saved Views (`My Open`, `Unassigned`, `Overdue`, `On Hold`), Ticket Peek (`P`), collision indicator, live timer + manual time entries, and one-click Macros
- [x] **Ticket Settings (7 Modules)**: Business Hours & Holidays (multi-set split shifts + holidays), SLA Policies (50%/80%/breach), Ticket Form & Channels, Automatic Notifications (7 templates), Assignment & Escalation Rules, Workflow Settings, Quick Replies & Macros
- [x] **Admin, Manager/TL, Agent & Superadmin Dashboards**: Live Agent Board with availability dots (`Online`/`Away`/`Busy`/`Offline`), CSAT widget, Jira Settings, Company & Platform Finance (INR + CSV), Leads Kanban, and Audit Log
