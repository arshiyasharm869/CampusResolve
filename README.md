# 🎓 CampusResolve

**Academic Query Resolution Portal.** Your campus concerns. One clear resolution.

CampusResolve lets students raise academic, exam, fee, hostel and IT queries online, see which department is handling them, and follow every step from **Pending** to **Resolved**. Administrators get a console to manage, reply to, assign and escalate queries.

🔗 **Live demo:** https://arshiyasharm869.github.io/CampusResolve/

---

## ✨ Features

### Students
- Sign up and sign in with a university email
- Submit a query with category, department, priority and an optional attachment
- Track status: Pending → In Progress → Resolved
- Reply to departments in one thread, and reopen a query with a reason
- Notification center with unread badge
- Search, filter and sort all of your queries

### Administrators
- Dashboard with live statistics and charts (status, daily submissions, category, priority, department workload)
- Search and filter all queries, then export them to CSV
- Reply, change status, assign a department and set priority
- Escalated queries are highlighted for urgent attention
- Activity history for every query

### General
- Light and dark theme
- Fully responsive layout
- No backend needed: data is saved in the browser (localStorage)

---

## 🔑 Demo accounts

| Role | Email | Password |
|------|-------|----------|
| Student | `student@campus.edu` | `student123` |
| Administrator | `admin@campus.edu` | `admin123` |

New students can also create an account from the **Sign up** page.

---

## 🗂️ Project structure

```
CampusResolve/
├── index.html   # all pages of the website (login, dashboards, queries, notifications...)
├── style.css    # complete styling, including dark theme
└── script.js    # app logic: auth, storage, queries, dashboards, notifications, routing
```

All pages live inside `index.html` and are shown one at a time by `script.js`, for example `index.html#/student-dashboard`.

---

## 🚀 Run locally

1. Download or clone this repository.
2. Open `index.html` in any modern browser.

That's it. No installation or server required.

---

## 🛠️ Built with

- HTML5
- CSS3 (custom properties for theming)
- Vanilla JavaScript (no frameworks or libraries)
- Browser LocalStorage for data

---

##
