/* ===== theme.js ===== */
/* =========================================================
   theme.js
   ---------------------------------------------------------
   Light / dark theme. This tiny file is loaded in the <head>
   of every page (before the CSS is drawn) so the saved theme
   is applied immediately and the page never "flashes" white.
   The choice is saved in LocalStorage under 'cr_theme'.
   ========================================================= */

const Theme = {
  KEY: 'cr_theme',

  current() {
    return localStorage.getItem(this.KEY) === 'dark' ? 'dark' : 'light';
  },

  // Sets <html data-theme="light|dark">; the CSS does the rest.
  apply(theme) {
    document.documentElement.setAttribute('data-theme', theme);
  },

  toggle() {
    const next = this.current() === 'dark' ? 'light' : 'dark';
    localStorage.setItem(this.KEY, next);
    this.apply(next);
    return next;
  }
};

Theme.apply(Theme.current());

/* ===== storage.js ===== */
/* =========================================================
   storage.js
   ---------------------------------------------------------
   The file that talks to LocalStorage for all app data.
   Every other file calls Store.get() / Store.set().
   (The one exception is theme.js, which saves only the
   light/dark choice and must run before this file loads.)
   It also creates the demo data the first time the app opens
   and can reset that demo data for the admin.
   ========================================================= */

const Store = {
  // All LocalStorage keys used by the app, kept in one place.
  KEYS: {
    users: 'cr_users',
    queries: 'cr_queries',
    history: 'cr_history',
    notifications: 'cr_notifications',
    session: 'cr_session',
    counter: 'cr_counter',
    seeded: 'cr_seeded'
  },

  // Read a value and turn the saved text back into an object/array.
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (error) {
      console.error('Could not read ' + key, error);
      return fallback;
    }
  },

  // Save a value as JSON text. Returns false if the browser storage is full.
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error('Could not save ' + key, error);
      return false;
    }
  },

  remove(key) {
    localStorage.removeItem(key);
  },

  // Called on every page load. Creates demo data only once.
  init() {
    if (!this.get(this.KEYS.seeded, false)) {
      this.seed();
    }
    this.renameAdmin();
  },

  /* Earlier versions saved the admin under a personal name.
     The admin is now always shown as "Administrator", so older saved
     data (user, session, comments and history) is updated once. */
  renameAdmin() {
    const NAME = 'Administrator';
    const users = this.get(this.KEYS.users, []);
    const admin = users.find(u => u.role === 'admin');
    if (!admin || admin.name === NAME) return;

    admin.name = NAME;
    this.set(this.KEYS.users, users);

    const history = this.get(this.KEYS.history, []);
    history.forEach(h => { if (h.actorRole === 'admin') h.actorName = NAME; });
    this.set(this.KEYS.history, history);

    const queries = this.get(this.KEYS.queries, []);
    queries.forEach(q => q.comments.forEach(c => { if (c.authorRole === 'admin') c.authorName = NAME; }));
    this.set(this.KEYS.queries, queries);

    const session = this.get(this.KEYS.session, null);
    if (session && session.role === 'admin') {
      session.name = NAME;
      this.set(this.KEYS.session, session);
    }
  },

  /* Deletes all queries, history and notifications and creates fresh demo data.
     Student accounts made through Sign up are kept, so nobody is locked out. */
  reset() {
    const registered = this.get(this.KEYS.users, []).filter(u => u.registered);
    [this.KEYS.users, this.KEYS.queries, this.KEYS.history,
     this.KEYS.notifications, this.KEYS.counter, this.KEYS.seeded]
      .forEach(key => this.remove(key));
    this.seed();
    this.set(this.KEYS.users, this.get(this.KEYS.users, []).concat(registered));
  },

  /* ---------- Demo data ---------- */
  seed() {
    const HOUR = 60 * 60 * 1000;
    const DAY = 24 * HOUR;
    const now = Date.now();
    const year = new Date().getFullYear();

    const users = [
      { id: 'U1', name: 'Aarav Mehta', email: 'student@campus.edu', password: 'student123',
        role: 'student', regNo: 'CS2023041', program: 'B.Tech Computer Science · Year 3' },
      { id: 'U2', name: 'Administrator', email: 'admin@campus.edu', password: 'admin123',
        role: 'admin', title: 'Student Services Administrator' }
    ];
    const admin = users[1];

    // Students who appear in the demo queries (only Aarav can log in).
    const students = {
      aarav: { name: 'Aarav Mehta', regNo: 'CS2023041', email: 'student@campus.edu' },
      sneha: { name: 'Sneha Iyer', regNo: 'EC2022017', email: 'sneha.iyer@campus.edu' },
      rohan: { name: 'Rohan Das', regNo: 'ME2024008', email: 'rohan.das@campus.edu' },
      fatima: { name: 'Fatima Khan', regNo: 'BB2023112', email: 'fatima.khan@campus.edu' },
      kabir: { name: 'Kabir Singh', regNo: 'CS2022090', email: 'kabir.singh@campus.edu' },
      ananya: { name: 'Ananya Rao', regNo: 'EE2023055', email: 'ananya.rao@campus.edu' }
    };

    // A small text file used as a realistic demo attachment.
    const receiptText = 'Payment confirmation\nTransaction ID: TXN88213409\nAmount: 48,500.00\n' +
      'Purpose: Semester 5 tuition fee\nStatus: SUCCESS (bank)\nReceipt: not generated on portal';
    const receiptAttachment = {
      name: 'payment-confirmation.txt',
      type: 'text/plain',
      size: receiptText.length,
      dataUrl: 'data:text/plain;base64,' + btoa(receiptText)
    };

    // h = hours after the query was created.
    const specs = [
      { who: 'aarav', daysAgo: 20, title: 'Elective course change request for semester 6',
        category: 'Academics', department: 'Academic Affairs', priority: 'Low', status: 'Resolved',
        description: 'I registered for "Cloud Computing" as my open elective by mistake. I would like to change it to "Machine Learning Foundations" before the add/drop window closes. My faculty advisor has already approved the change by email.',
        inProgressH: 5, resolvedH: 96,
        comments: [
          { by: 'admin', h: 6, text: 'We have received the advisor approval. The change will be processed once the department confirms seat availability in Machine Learning Foundations.' },
          { by: 'admin', h: 95, text: 'Seat confirmed. Your elective has been changed and will show in your timetable from Monday.' },
          { by: 'student', h: 100, text: 'I can see it in my timetable now. Thank you!' }
        ] },
      { who: 'rohan', daysAgo: 15, title: 'Mess food quality complaint – Block A hostel',
        category: 'Hostel', department: 'Hostel Administration', priority: 'Medium', status: 'Resolved',
        description: 'For the past week the dinner served in the Block A mess has been undercooked on most days. Several students have reported stomach issues. We request an inspection of the kitchen and the menu.',
        inProgressH: 3, resolvedH: 70,
        comments: [ { by: 'admin', h: 4, text: 'The hostel warden and the mess committee will inspect the kitchen this week.' },
                    { by: 'admin', h: 69, text: 'Inspection done. The catering vendor has been warned and a student food committee will now taste-check meals daily.' } ] },
      { who: 'aarav', daysAgo: 12, title: 'Fee receipt not generated after online payment',
        category: 'Fees and Finance', department: 'Accounts Department', priority: 'Urgent', status: 'Resolved',
        description: 'I paid my semester 5 tuition fee through the online portal. The amount was debited from my bank account, but the portal still shows "Payment pending" and no receipt was generated. I have attached the bank confirmation.',
        attachment: receiptAttachment, inProgressH: 2, resolvedH: 50,
        comments: [
          { by: 'admin', h: 3, text: 'Thank you for the transaction details. We are checking with the payment gateway for this transaction ID.' },
          { by: 'student', h: 26, text: 'Is there any update? The library is asking for a fee receipt for my card renewal.' },
          { by: 'admin', h: 49, text: 'The payment has been reconciled. Your receipt is now available under Fees → Receipts on the student portal.' }
        ] },
      { who: 'rohan', daysAgo: 10, title: 'Bonafide certificate needed for internship',
        category: 'Other', department: 'Academic Affairs', priority: 'Medium', status: 'Resolved',
        description: 'I need a bonafide certificate to submit to the company where I have been selected for a summer internship. The deadline for submission is next week.',
        inProgressH: 4, resolvedH: 26,
        comments: [ { by: 'admin', h: 25, text: 'Your certificate is signed and ready. Please collect it from the Academic Affairs counter (Room 104).' } ] },
      { who: 'aarav', daysAgo: 9, title: 'Attendance shortage shown despite approved medical leave',
        category: 'Attendance', department: 'Academic Affairs', priority: 'High', status: 'Pending',
        description: 'My attendance in Operating Systems shows 68%, but I was on approved medical leave for 6 days in October. The medical certificate was submitted to the class coordinator. With the leave counted, my attendance would be above 80%.',
        escalateH: 170, escalateReason: 'There has been no response for a week and the exam eligibility list will be published this Friday.',
        comments: [] },
      { who: 'ananya', daysAgo: 8, title: 'University email account password reset',
        category: 'Technical Support', department: 'IT Support', priority: 'Low', status: 'Resolved',
        description: 'I am locked out of my university email after too many wrong password attempts. The self-service reset link is not sending the OTP to my registered phone number.',
        inProgressH: 2, resolvedH: 6,
        comments: [ { by: 'admin', h: 5, text: 'Your account has been unlocked and a temporary password has been sent to your personal email.' } ] },
      { who: 'ananya', daysAgo: 7, title: 'Merit scholarship documents verification',
        category: 'Scholarships', department: 'Student Welfare', priority: 'Medium', status: 'In Progress',
        description: 'I submitted all documents for the merit scholarship on time, but my application still shows "Documents under verification". I want to confirm whether anything else is required from my side.',
        inProgressH: 20,
        comments: [ { by: 'admin', h: 21, text: 'Your documents are complete. Verification is pending with the scholarship committee meeting scheduled this week.' } ] },
      { who: 'aarav', daysAgo: 6, title: 'Internal assessment marks missing for Data Structures',
        category: 'Examination', department: 'Examination Department', priority: 'High', status: 'In Progress',
        description: 'My internal assessment 2 marks for Data Structures (CS301) are not shown on the results page, while all my classmates can see theirs. I attended the test on 14th and submitted the answer sheet.',
        inProgressH: 8,
        comments: [
          { by: 'admin', h: 9, text: 'We have forwarded your case to the course coordinator to verify the answer sheet records.' },
          { by: 'student', h: 30, text: 'Thank you. My roll number is 41 in section B, in case it helps.' },
          { by: 'admin', h: 52, text: 'The answer sheet has been found. Marks will be uploaded after the coordinator signs the correction form.' }
        ] },
      { who: 'rohan', daysAgo: 5, title: 'Unable to access LMS course materials',
        category: 'Technical Support', department: 'IT Support', priority: 'Medium', status: 'Resolved',
        description: 'Since the LMS update, I get an "Access denied" error when opening course materials for Thermodynamics and Fluid Mechanics.',
        inProgressH: 2, resolvedH: 12,
        comments: [ { by: 'admin', h: 11, text: 'Your course enrolment was not synced after the update. It has been fixed; please log out and log in again.' } ] },
      { who: 'kabir', daysAgo: 4, title: 'Library fine charged incorrectly',
        category: 'Fees and Finance', department: 'Accounts Department', priority: 'Low', status: 'Pending',
        description: 'A library fine of 350 has been added to my account for a book that I returned on time. I have the return slip with the date stamp.',
        comments: [] },
      { who: 'aarav', daysAgo: 3, title: 'Wi-Fi not working in Block C hostel rooms',
        category: 'Technical Support', department: 'IT Support', priority: 'Medium', status: 'In Progress',
        description: 'The Wi-Fi in rooms C-201 to C-215 has been disconnecting every few minutes for three days. This is affecting online lab submissions.',
        inProgressH: 5,
        comments: [ { by: 'admin', h: 6, text: 'A technician has been assigned. The access point on the 2nd floor will be replaced.' } ] },
      { who: 'sneha', daysAgo: 2, title: 'Hostel room maintenance – broken window latch',
        category: 'Hostel', department: 'Hostel Administration', priority: 'High', status: 'In Progress',
        description: 'The window latch in room G-112 is broken and the window cannot be closed. It lets in rain and is a safety issue at night.',
        inProgressH: 3, comments: [] },
      { who: 'kabir', daysAgo: 1.5, title: 'Exam hall ticket shows wrong subject code',
        category: 'Examination', department: 'Examination Department', priority: 'Urgent', status: 'In Progress',
        description: 'My hall ticket lists CS405 (Compiler Design) instead of CS407 (Distributed Systems), which is the elective I am registered for. The exam starts next week.',
        inProgressH: 4, escalateH: 30, escalateReason: 'The exam begins in 5 days and a corrected hall ticket is required for entry.',
        comments: [ { by: 'admin', h: 5, text: 'We are verifying your elective registration with the department.' } ] },
      { who: 'aarav', daysAgo: 1, title: 'Scholarship disbursement status for this semester',
        category: 'Scholarships', department: 'Student Welfare', priority: 'Medium', status: 'Pending',
        description: 'My state scholarship for the current semester was approved two months ago, but the amount has not been credited yet. Could you please share the expected disbursement date?',
        comments: [] },
      { who: 'fatima', daysAgo: 0.6, title: 'Timetable clash between two electives',
        category: 'Academics', department: 'Academic Affairs', priority: 'Medium', status: 'Pending',
        description: 'Business Analytics and Digital Marketing are both scheduled on Tuesday at 11:00. Both are electives I am registered for this semester.',
        comments: [] },
      { who: 'fatima', daysAgo: 0.2, title: 'Re-evaluation request for Financial Accounting paper',
        category: 'Examination', department: 'Examination Department', priority: 'High', status: 'Pending',
        description: 'I would like to apply for re-evaluation of my Financial Accounting (BB204) end-semester paper. I expected a significantly higher score based on my answers.',
        comments: [] }
    ];

    const queries = [];
    const history = [];
    const notifications = [];
    let count = 0;

    const addHistory = (queryId, action, detail, actor, at) => {
      history.push({ id: 'H' + (history.length + 1), queryId, action, detail,
        actorName: actor.name, actorRole: actor.role, at });
    };
    const addNote = (to, queryId, title, message, at) => {
      notifications.push({ id: 'N' + (notifications.length + 1), to, queryId, title, message,
        read: now - at > 4 * DAY, createdAt: at });
    };

    specs.forEach(spec => {
      count += 1;
      const student = Object.assign({ role: 'student' }, students[spec.who]);
      const created = now - spec.daysAgo * DAY;
      const at = h => created + h * HOUR;
      const id = 'CR-' + year + '-' + String(count).padStart(4, '0');
      const isDemoStudent = student.email === 'student@campus.edu';

      const query = {
        id, title: spec.title, category: spec.category, department: spec.department,
        priority: spec.priority, status: 'Pending', description: spec.description,
        studentName: student.name, regNo: student.regNo, studentEmail: student.email,
        attachment: spec.attachment || null, comments: [],
        escalated: false, escalationReason: '', reopenCount: 0,
        createdAt: created, updatedAt: created, resolvedAt: null
      };

      addHistory(id, 'Query submitted', 'Sent to ' + spec.department + ' with ' + spec.priority + ' priority', student, created);
      addNote('admin', id, 'New query received', student.name + ' submitted "' + spec.title + '"', created);

      // Build a list of events and apply them in time order.
      const events = [];
      if (spec.inProgressH) events.push({ type: 'progress', at: at(spec.inProgressH) });
      if (spec.resolvedH) events.push({ type: 'resolved', at: at(spec.resolvedH) });
      if (spec.escalateH) events.push({ type: 'escalate', at: at(spec.escalateH) });
      spec.comments.forEach(c => events.push({ type: 'comment', at: at(c.h), comment: c }));
      events.sort((a, b) => a.at - b.at);

      events.forEach(ev => {
        if (ev.type === 'progress') {
          query.status = 'In Progress';
          addHistory(id, 'Status changed', 'Pending → In Progress', admin, ev.at);
          if (isDemoStudent) addNote(student.email, id, 'Query in progress', id + ' is now being handled by ' + spec.department + '.', ev.at);
        }
        if (ev.type === 'resolved') {
          query.status = 'Resolved';
          query.resolvedAt = ev.at;
          addHistory(id, 'Status changed', 'In Progress → Resolved', admin, ev.at);
          if (isDemoStudent) addNote(student.email, id, 'Query resolved', id + ' has been marked as resolved.', ev.at);
        }
        if (ev.type === 'escalate') {
          query.escalated = true;
          query.escalationReason = spec.escalateReason;
          addHistory(id, 'Query escalated', spec.escalateReason, student, ev.at);
          addNote('admin', id, 'Query escalated', student.name + ' escalated ' + id + ': ' + spec.escalateReason, ev.at);
        }
        if (ev.type === 'comment') {
          const author = ev.comment.by === 'admin' ? admin : student;
          query.comments.push({ id: 'C' + id + '-' + (query.comments.length + 1), authorName: author.name,
            authorRole: author.role, text: ev.comment.text, createdAt: ev.at });
          addHistory(id, author.role === 'admin' ? 'Admin replied' : 'Student commented', ev.comment.text, author, ev.at);
          if (author.role === 'admin' && isDemoStudent) {
            addNote(student.email, id, 'New reply from ' + spec.department, ev.comment.text, ev.at);
          } else if (author.role === 'student') {
            addNote('admin', id, 'New comment from student', student.name + ' on ' + id + ': ' + ev.comment.text, ev.at);
          }
        }
        query.updatedAt = Math.max(query.updatedAt, ev.at);
      });

      queries.push(query);
    });

    // A welcome message for the demo student.
    addNote('student@campus.edu', null, 'Welcome to CampusResolve',
      'Submit a query, follow its progress and talk to departments – all in one place.', now - 21 * DAY);

    this.set(this.KEYS.users, users);
    this.set(this.KEYS.queries, queries);
    this.set(this.KEYS.history, history);
    this.set(this.KEYS.notifications, notifications);
    this.set(this.KEYS.counter, count);
    this.set(this.KEYS.seeded, true);
  }
};

/* ===== auth.js ===== */
/* =========================================================
   auth.js
   ---------------------------------------------------------
   Demo login / logout and page protection.
   The logged-in user is saved in LocalStorage as the "session",
   so the user stays logged in after a page refresh.
   NOTE: This is a front-end demo. A real system would check
   passwords on a secure server, never in the browser.
   ========================================================= */

const Auth = {
  // Returns { ok: true, user } or { ok: false, message }.
  login(email, password) {
    const cleanEmail = email.trim().toLowerCase();
    const users = Store.get(Store.KEYS.users, []);
    const user = users.find(u => u.email === cleanEmail);

    if (!user) {
      return { ok: false, message: 'No account found with this email address.' };
    }
    if (user.password !== password) {
      return { ok: false, message: 'Incorrect password. Please try again.' };
    }

    // Save only what the pages need (never the password).
    const session = {
      id: user.id, name: user.name, email: user.email, role: user.role,
      regNo: user.regNo || '', program: user.program || '', title: user.title || '',
      loginAt: Date.now()
    };
    Store.set(Store.KEYS.session, session);
    return { ok: true, user: session };
  },

  /* ---------- Sign up (students only) ---------- */
  // Checks the sign-up form. Returns { fieldName: 'error message' }; empty = valid.
  validateSignup(data) {
    const errors = {};
    const users = Store.get(Store.KEYS.users, []);
    const email = data.email.trim().toLowerCase();
    const regNo = data.regNo.trim().toUpperCase();

    if (!/^[A-Za-z][A-Za-z .'-]{2,59}$/.test(data.name.trim())) {
      errors.name = 'Enter your full name using letters only (at least 3 characters).';
    }
    if (!/^[A-Za-z]{2,4}[0-9]{4,8}$/.test(regNo)) {
      errors.regNo = 'Use a format like CS2023041 (2–4 letters followed by numbers).';
    } else if (users.some(u => u.regNo === regNo)) {
      errors.regNo = 'An account with this registration number already exists.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Enter a valid email address.';
    } else if (users.some(u => u.email === email)) {
      errors.email = 'This email is already registered. Please sign in instead.';
    }
    if (data.password.length < 6 || !/[A-Za-z]/.test(data.password) || !/[0-9]/.test(data.password)) {
      errors.password = 'Use at least 6 characters with at least one letter and one number.';
    }
    if (data.confirm !== data.password) {
      errors.confirm = 'The passwords do not match.';
    }
    return errors;
  },

  /* Creates a new STUDENT account and logs the user in.
     Nobody can register as an admin – the role is always 'student'. */
  register(data) {
    const errors = this.validateSignup(data);
    if (Object.keys(errors).length) return { ok: false, errors };

    const users = Store.get(Store.KEYS.users, []);
    users.push({
      id: 'S' + Date.now(),
      name: data.name.trim().replace(/\s+/g, ' '),
      email: data.email.trim().toLowerCase(),
      password: data.password,
      role: 'student',
      regNo: data.regNo.trim().toUpperCase(),
      registered: true // marks accounts created through Sign up
    });
    if (!Store.set(Store.KEYS.users, users)) {
      return { ok: false, errors: { form: 'Browser storage is full. The account could not be created.' } };
    }
    Notifications.add(data.email.trim().toLowerCase(), null, 'Welcome to CampusResolve',
      'Your account is ready. Submit a query and follow it from Pending to Resolved.');
    return this.login(data.email, data.password);
  },

  logout() {
    Store.remove(Store.KEYS.session);
    Nav.go('#/index');
  },

  // The user who is logged in right now, or null.
  current() {
    return Store.get(Store.KEYS.session, null);
  },

  // The first page each role should see after login.
  homeFor(user) {
    return user.role === 'admin' ? '#/admin-dashboard' : '#/student-dashboard';
  },

  /* Protects a page. role can be 'student', 'admin' or 'any'.
     Returns the user if allowed, otherwise redirects and returns null. */
  guard(role) {
    const user = this.current();
    if (!user) {
      Nav.replace('#/index');
      return null;
    }
    if (role !== 'any' && user.role !== role) {
      Nav.replace(this.homeFor(user));
      return null;
    }
    return user;
  },

  /* ---------- Login page (#/index) ---------- */
  initLoginPage() {
    // Already logged in? Go straight to the dashboard.
    const existing = this.current();
    if (existing) {
      Nav.replace(this.homeFor(existing));
      return;
    }

    const form = document.getElementById('login-form');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const errorBox = document.getElementById('login-error');
    const toggle = document.getElementById('toggle-password');

    const showError = message => {
      errorBox.innerHTML = App.icon('alert') + '<span>' + App.escape(message) + '</span>';
      errorBox.hidden = false;
    };

    // Show / hide password
    toggle.innerHTML = App.icon('eye');
    toggle.addEventListener('click', () => {
      const hidden = passwordInput.type === 'password';
      passwordInput.type = hidden ? 'text' : 'password';
      toggle.innerHTML = App.icon(hidden ? 'eyeOff' : 'eye');
      toggle.setAttribute('aria-label', hidden ? 'Hide password' : 'Show password');
    });

    // "Use demo account" buttons fill in the form.
    const demo = {
      student: { email: 'student@campus.edu', password: 'student123' },
      admin: { email: 'admin@campus.edu', password: 'admin123' }
    };
    document.querySelectorAll('[data-demo]').forEach(button => {
      button.addEventListener('click', () => {
        const account = demo[button.dataset.demo];
        emailInput.value = account.email;
        passwordInput.value = account.password;
        errorBox.hidden = true;
        document.querySelectorAll('[data-demo]').forEach(b => b.classList.toggle('selected', b === button));
        form.querySelector('button[type="submit"]').focus();
      });
    });

    form.addEventListener('submit', event => {
      event.preventDefault();
      errorBox.hidden = true;
      const email = emailInput.value;
      const password = passwordInput.value;

      if (!email.trim() || !password) {
        showError('Please enter both your email and password.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        showError('Please enter a valid email address.');
        return;
      }

      const result = this.login(email, password);
      if (!result.ok) {
        showError(result.message);
        return;
      }
      Nav.go(this.homeFor(result.user));
    });
  },

  /* ---------- Sign up page (#/signup) ---------- */
  initSignupPage() {
    const existing = this.current();
    if (existing) {
      Nav.replace(this.homeFor(existing));
      return;
    }

    const form = document.getElementById('signup-form');
    const fields = {
      name: document.getElementById('su-name'),
      regNo: document.getElementById('su-reg'),
      email: document.getElementById('su-email'),
      password: document.getElementById('su-password'),
      confirm: document.getElementById('su-confirm')
    };
    const formError = document.getElementById('signup-error');

    const setError = (name, message) => {
      document.querySelector('[data-error-for="' + name + '"]').textContent = message;
      fields[name].classList.toggle('invalid', !!message);
    };

    // Clear a field's error as soon as the user types in it.
    Object.keys(fields).forEach(name => {
      fields[name].addEventListener('input', () => setError(name, ''));
    });

    // Show / hide both password boxes together
    const toggle = document.getElementById('toggle-signup-password');
    toggle.innerHTML = App.icon('eye');
    toggle.addEventListener('click', () => {
      const hidden = fields.password.type === 'password';
      fields.password.type = fields.confirm.type = hidden ? 'text' : 'password';
      toggle.innerHTML = App.icon(hidden ? 'eyeOff' : 'eye');
      toggle.setAttribute('aria-label', hidden ? 'Hide password' : 'Show password');
    });

    // Live password strength hint
    const strength = document.getElementById('password-strength');
    fields.password.addEventListener('input', () => {
      const p = fields.password.value;
      let score = 0;
      if (p.length >= 6) score++;
      if (p.length >= 10) score++;
      if (/[A-Za-z]/.test(p) && /[0-9]/.test(p)) score++;
      if (/[^A-Za-z0-9]/.test(p) || (/[a-z]/.test(p) && /[A-Z]/.test(p))) score++;
      const labels = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
      strength.dataset.score = p ? score : '';
      strength.querySelector('span').textContent = p ? labels[score] : '';
    });

    form.addEventListener('submit', event => {
      event.preventDefault();
      formError.hidden = true;
      const data = {};
      Object.keys(fields).forEach(name => { data[name] = fields[name].value; });

      const result = this.register(data);
      if (!result.ok) {
        const errors = result.errors || { form: result.message };
        Object.keys(fields).forEach(name => setError(name, errors[name] || ''));
        if (errors.form) {
          formError.innerHTML = App.icon('alert') + '<span>' + App.escape(errors.form) + '</span>';
          formError.hidden = false;
        }
        const first = Object.keys(fields).find(name => errors[name]);
        if (first) fields[first].focus();
        return;
      }
      Nav.go(this.homeFor(result.user));
    });
  }
};

/* ===== history.js ===== */
/* =========================================================
   history.js
   ---------------------------------------------------------
   Activity history (audit trail). Every important action on a
   query – submitted, status changed, comment, escalation… –
   is saved here with who did it and when.
   ========================================================= */

const HistoryLog = {
  all() {
    return Store.get(Store.KEYS.history, []);
  },

  // Save one activity entry.
  add(queryId, action, detail, actor) {
    const list = this.all();
    list.push({
      id: 'H' + Date.now() + Math.floor(Math.random() * 1000),
      queryId,
      action,
      detail: detail || '',
      actorName: actor.name,
      actorRole: actor.role,
      at: Date.now()
    });
    Store.set(Store.KEYS.history, list);
  },

  // All entries for one query, oldest first (for the timeline).
  forQuery(queryId) {
    return this.all()
      .filter(h => h.queryId === queryId)
      .sort((a, b) => a.at - b.at);
  },

  // Latest entries, newest first. Optional filter function.
  recent(limit, filterFn) {
    let list = this.all();
    if (filterFn) list = list.filter(filterFn);
    return list.sort((a, b) => b.at - a.at).slice(0, limit);
  },

  // Picks an icon name for each kind of action (used by the timeline).
  iconFor(action) {
    if (action.indexOf('submitted') > -1) return 'plus';
    if (action.indexOf('Status') > -1) return 'refresh';
    if (action.indexOf('escalated') > -1) return 'alert';
    if (action.indexOf('reopened') > -1) return 'rotate';
    if (action.indexOf('Department') > -1) return 'building';
    if (action.indexOf('Priority') > -1) return 'flag';
    return 'message';
  },

  // Builds the HTML for a vertical timeline.
  renderTimeline(entries, showQueryId) {
    if (!entries.length) {
      return '<p class="muted small">No activity yet.</p>';
    }
    return '<ol class="timeline">' + entries.map(h => `
      <li class="timeline-item tl-${this.iconFor(h.action)}">
        <span class="timeline-icon">${App.icon(this.iconFor(h.action))}</span>
        <div class="timeline-body">
          <div class="timeline-head">
            <strong>${App.escape(h.action)}</strong>
            ${showQueryId ? `<a class="id-link" href="#/query-details?id=${encodeURIComponent(h.queryId)}">${App.escape(h.queryId)}</a>` : ''}
          </div>
          ${h.detail ? `<p class="timeline-detail">${App.escape(App.truncate(h.detail, 160))}</p>` : ''}
          <span class="timeline-meta">${App.escape(h.actorName)} · ${h.actorRole === 'admin' ? '' : 'Student · '}<time title="${App.formatDate(h.at)}">${App.timeAgo(h.at)}</time></span>
        </div>
      </li>`).join('') + '</ol>';
  }
};

/* ===== notifications.js ===== */
/* =========================================================
   notifications.js
   ---------------------------------------------------------
   In-app notification center.
   A notification has a receiver "to":
     - a student's email  -> only that student sees it
     - the word 'admin'   -> every admin sees it
   ========================================================= */

const Notifications = {
  all() {
    return Store.get(Store.KEYS.notifications, []);
  },

  saveAll(list) {
    Store.set(Store.KEYS.notifications, list);
  },

  add(to, queryId, title, message) {
    const list = this.all();
    list.push({
      id: 'N' + Date.now() + Math.floor(Math.random() * 1000),
      to, queryId, title, message,
      read: false,
      createdAt: Date.now()
    });
    this.saveAll(list);
  },

  // The receiver key for a logged-in user.
  keyFor(user) {
    return user.role === 'admin' ? 'admin' : user.email;
  },

  // Notifications for this user, newest first.
  forUser(user) {
    const key = this.keyFor(user);
    return this.all()
      .filter(n => n.to === key)
      .sort((a, b) => b.createdAt - a.createdAt);
  },

  unreadCount(user) {
    return this.forUser(user).filter(n => !n.read).length;
  },

  markRead(id) {
    const list = this.all();
    const item = list.find(n => n.id === id);
    if (item) {
      item.read = true;
      this.saveAll(list);
    }
  },

  markAllRead(user) {
    const key = this.keyFor(user);
    const list = this.all();
    list.forEach(n => { if (n.to === key) n.read = true; });
    this.saveAll(list);
  },

  remove(id) {
    this.saveAll(this.all().filter(n => n.id !== id));
  },

  clearAll(user) {
    const key = this.keyFor(user);
    this.saveAll(this.all().filter(n => n.to !== key));
  },

  // HTML for one notification row (used by the bell dropdown and the page).
  renderItem(n, withActions) {
    const link = n.queryId ? '#/query-details?id=' + encodeURIComponent(n.queryId) : '';
    return `
      <div class="notif-item ${n.read ? '' : 'unread'}" data-id="${n.id}" data-link="${link}">
        <span class="notif-dot" aria-hidden="true"></span>
        <div class="notif-text">
          <strong>${App.escape(n.title)}</strong>
          <p>${App.escape(App.truncate(n.message, 140))}</p>
          <span class="notif-meta">${n.queryId ? App.escape(n.queryId) + ' · ' : ''}<time title="${App.formatDate(n.createdAt)}">${App.timeAgo(n.createdAt)}</time></span>
        </div>
        ${withActions ? `
          <div class="notif-actions">
            ${n.read ? '' : `<button class="icon-btn" data-action="read" title="Mark as read" aria-label="Mark as read">${App.icon('check')}</button>`}
            <button class="icon-btn" data-action="delete" title="Delete" aria-label="Delete notification">${App.icon('trash')}</button>
          </div>` : ''}
      </div>`;
  },

  /* ---------- Notification Center page ---------- */
  initPage(user) {
    let filter = 'all';
    const listEl = document.getElementById('notif-list');
    const summaryEl = document.getElementById('notif-summary');

    const render = () => {
      const all = this.forUser(user);
      const unread = all.filter(n => !n.read).length;
      const shown = filter === 'unread' ? all.filter(n => !n.read) : all;
      summaryEl.textContent = all.length + ' notifications · ' + unread + ' unread';
      document.getElementById('tab-count-all').textContent = all.length;
      document.getElementById('tab-count-unread').textContent = unread;
      document.getElementById('mark-all-btn').disabled = unread === 0;
      document.getElementById('clear-all-btn').disabled = all.length === 0;

      listEl.innerHTML = shown.length
        ? shown.map(n => this.renderItem(n, true)).join('')
        : App.emptyState('bell', filter === 'unread' ? 'You are all caught up' : 'No notifications yet',
            filter === 'unread' ? 'There are no unread notifications.' : 'Updates about your queries will appear here.');
      App.refreshBell();
    };

    document.querySelectorAll('[data-notif-filter]').forEach(tab => {
      tab.addEventListener('click', () => {
        filter = tab.dataset.notifFilter;
        document.querySelectorAll('[data-notif-filter]').forEach(t => t.classList.toggle('active', t === tab));
        render();
      });
    });

    document.getElementById('mark-all-btn').addEventListener('click', () => {
      this.markAllRead(user);
      App.toast('All notifications marked as read', 'success');
      render();
    });

    document.getElementById('clear-all-btn').addEventListener('click', () => {
      App.confirm({
        title: 'Clear all notifications?',
        message: 'This removes every notification from your notification center. Your queries are not affected.',
        confirmText: 'Clear all',
        danger: true
      }).then(ok => {
        if (!ok) return;
        this.clearAll(user);
        App.toast('Notifications cleared', 'success');
        render();
      });
    });

    // One click listener for the whole list (event delegation).
    listEl.addEventListener('click', event => {
      const row = event.target.closest('.notif-item');
      if (!row) return;
      const button = event.target.closest('button[data-action]');
      if (button) {
        if (button.dataset.action === 'read') this.markRead(row.dataset.id);
        if (button.dataset.action === 'delete') {
          this.remove(row.dataset.id);
          App.toast('Notification deleted', 'success');
        }
        render();
        return;
      }
      this.markRead(row.dataset.id);
      if (row.dataset.link) Nav.go(row.dataset.link);
      else render();
    });

    render();
  }
};

/* ===== queries.js ===== */
/* =========================================================
   queries.js
   ---------------------------------------------------------
   Everything about a query (ticket): create, read, update,
   comment, escalate, reopen, search, filter, sort and count.
   Each change also writes to the history and sends a
   notification to the other side (student <-> admin).
   ========================================================= */

const Queries = {
  // Fixed lists used by forms, filters and charts.
  CATEGORIES: ['Academics', 'Examination', 'Attendance', 'Fees and Finance',
    'Hostel', 'Technical Support', 'Scholarships', 'Other'],
  DEPARTMENTS: ['Academic Affairs', 'Examination Department', 'Accounts Department',
    'Student Welfare', 'Hostel Administration', 'IT Support'],
  PRIORITIES: ['Low', 'Medium', 'High', 'Urgent'],
  STATUSES: ['Pending', 'In Progress', 'Resolved'],

  // Suggested department for each category (student can still change it).
  CATEGORY_DEPARTMENT: {
    'Academics': 'Academic Affairs',
    'Examination': 'Examination Department',
    'Attendance': 'Academic Affairs',
    'Fees and Finance': 'Accounts Department',
    'Hostel': 'Hostel Administration',
    'Technical Support': 'IT Support',
    'Scholarships': 'Student Welfare',
    'Other': 'Student Welfare'
  },

  MAX_FILE_SIZE: 1024 * 1024, // 1 MB (LocalStorage only holds about 5 MB in total)
  ALLOWED_EXTENSIONS: ['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx', 'txt'],

  /* ---------- Reading ---------- */
  all() {
    return Store.get(Store.KEYS.queries, []);
  },

  saveAll(list) {
    return Store.set(Store.KEYS.queries, list);
  },

  byId(id) {
    return this.all().find(q => q.id === id) || null;
  },

  forStudent(email) {
    return this.all().filter(q => q.studentEmail === email);
  },

  // Creates a unique ID like CR-2026-0017 using a saved counter.
  generateId() {
    const year = new Date().getFullYear();
    const existing = this.all().map(q => q.id);
    let counter = Store.get(Store.KEYS.counter, 0);
    let id;
    do {
      counter += 1;
      id = 'CR-' + year + '-' + String(counter).padStart(4, '0');
    } while (existing.indexOf(id) > -1);
    Store.set(Store.KEYS.counter, counter);
    return id;
  },

  /* ---------- Validation ---------- */
  // Returns an object of { fieldName: 'error message' }. Empty object = valid.
  validate(data) {
    const errors = {};
    if (data.studentName.trim().length < 3) errors.studentName = 'Please enter your full name (at least 3 characters).';
    if (!/^[A-Za-z]{2,4}[0-9]{4,8}$/.test(data.regNo.trim())) errors.regNo = 'Use a format like CS2023041 (2–4 letters followed by numbers).';
    if (data.title.trim().length < 10) errors.title = 'The title should be at least 10 characters.';
    if (data.title.trim().length > 100) errors.title = 'The title can be at most 100 characters.';
    if (this.CATEGORIES.indexOf(data.category) === -1) errors.category = 'Please choose a category.';
    if (this.DEPARTMENTS.indexOf(data.department) === -1) errors.department = 'Please choose a department.';
    if (this.PRIORITIES.indexOf(data.priority) === -1) errors.priority = 'Please choose a priority.';
    if (data.description.trim().length < 30) errors.description = 'Please describe the issue in at least 30 characters.';
    if (data.description.trim().length > 1500) errors.description = 'The description can be at most 1500 characters.';
    return errors;
  },

  // Checks a File object chosen in the form. Returns an error message or ''.
  validateFile(file) {
    const ext = file.name.split('.').pop().toLowerCase();
    if (this.ALLOWED_EXTENSIONS.indexOf(ext) === -1) {
      return 'Only PDF, JPG, PNG, DOC, DOCX or TXT files are allowed.';
    }
    if (file.size > this.MAX_FILE_SIZE) {
      return 'The file is ' + App.formatSize(file.size) + '. The maximum size is 1 MB.';
    }
    return '';
  },

  /* ---------- Creating ---------- */
  // Returns { ok: true, query } or { ok: false, message }.
  create(data, user) {
    const list = this.all();
    const now = Date.now();
    const query = {
      id: this.generateId(),
      title: data.title.trim(),
      category: data.category,
      department: data.department,
      priority: data.priority,
      status: 'Pending',
      description: data.description.trim(),
      studentName: data.studentName.trim(),
      regNo: data.regNo.trim().toUpperCase(),
      studentEmail: user.email,
      attachment: data.attachment || null,
      comments: [],
      escalated: false,
      escalationReason: '',
      reopenCount: 0,
      createdAt: now,
      updatedAt: now,
      resolvedAt: null
    };
    list.push(query);

    if (!this.saveAll(list)) {
      return { ok: false, message: 'Browser storage is full. Try a smaller attachment or ask the admin to reset demo data.' };
    }

    HistoryLog.add(query.id, 'Query submitted', 'Sent to ' + query.department + ' with ' + query.priority + ' priority', user);
    Notifications.add('admin', query.id, 'New query received', query.studentName + ' submitted "' + query.title + '"');
    Notifications.add(user.email, query.id, 'Query submitted', 'Your query ' + query.id + ' was received by ' + query.department + '.');
    return { ok: true, query };
  },

  /* ---------- Updating ---------- */
  // Small helper: finds the query, lets "changeFn" edit it, then saves.
  update(id, changeFn) {
    const list = this.all();
    const query = list.find(q => q.id === id);
    if (!query) return null;
    changeFn(query);
    query.updatedAt = Date.now();
    this.saveAll(list);
    return query;
  },

  // Sends a notification to the "other side" of the conversation.
  notifyOtherSide(query, actor, title, message) {
    if (actor.role === 'admin') {
      Notifications.add(query.studentEmail, query.id, title, message);
    } else {
      Notifications.add('admin', query.id, title, message);
    }
  },

  changeStatus(id, newStatus, actor) {
    const old = this.byId(id);
    if (!old || old.status === newStatus || this.STATUSES.indexOf(newStatus) === -1) return null;
    const query = this.update(id, q => {
      q.status = newStatus;
      if (newStatus === 'Resolved') {
        q.resolvedAt = Date.now();
        q.escalated = false; // an escalation ends when the issue is resolved
      } else {
        q.resolvedAt = null;
      }
    });
    HistoryLog.add(id, 'Status changed', old.status + ' → ' + newStatus, actor);
    const messages = {
      'Pending': id + ' was moved back to Pending.',
      'In Progress': id + ' is now being handled by ' + query.department + '.',
      'Resolved': id + ' has been marked as resolved.'
    };
    this.notifyOtherSide(query, actor, 'Query ' + newStatus.toLowerCase(), messages[newStatus]);
    return query;
  },

  assignDepartment(id, department, actor) {
    const old = this.byId(id);
    if (!old || old.department === department) return null;
    const query = this.update(id, q => { q.department = department; });
    HistoryLog.add(id, 'Department assigned', old.department + ' → ' + department, actor);
    this.notifyOtherSide(query, actor, 'Department updated', id + ' is now assigned to ' + department + '.');
    return query;
  },

  changePriority(id, priority, actor) {
    const old = this.byId(id);
    if (!old || old.priority === priority) return null;
    const query = this.update(id, q => { q.priority = priority; });
    HistoryLog.add(id, 'Priority changed', old.priority + ' → ' + priority, actor);
    this.notifyOtherSide(query, actor, 'Priority updated', id + ' priority changed to ' + priority + '.');
    return query;
  },

  addComment(id, text, actor) {
    const clean = text.trim();
    if (!clean) return null;
    const query = this.update(id, q => {
      q.comments.push({
        id: 'C' + Date.now(),
        authorName: actor.name,
        authorRole: actor.role,
        text: clean,
        createdAt: Date.now()
      });
    });
    if (!query) return null;
    HistoryLog.add(id, actor.role === 'admin' ? 'Admin replied' : 'Student commented', clean, actor);
    if (actor.role === 'admin') {
      this.notifyOtherSide(query, actor, 'New reply from ' + query.department, clean);
    } else {
      this.notifyOtherSide(query, actor, 'New comment from student', actor.name + ' on ' + id + ': ' + clean);
    }
    return query;
  },

  escalate(id, reason, actor) {
    const old = this.byId(id);
    if (!old || old.escalated || old.status === 'Resolved' || !reason.trim()) return null;
    // An escalated issue needs attention, so a Low/Medium priority is raised to High.
    const raisePriority = old.priority === 'Low' || old.priority === 'Medium';
    const query = this.update(id, q => {
      q.escalated = true;
      q.escalationReason = reason.trim();
      if (raisePriority) q.priority = 'High';
    });
    HistoryLog.add(id, 'Query escalated', reason.trim(), actor);
    if (raisePriority) {
      HistoryLog.add(id, 'Priority changed', old.priority + ' → High (automatic on escalation)', actor);
    }
    this.notifyOtherSide(query, actor, 'Query escalated',
      (actor.role === 'admin' ? 'Admin' : actor.name) + ' escalated ' + id + ': ' + reason.trim());
    return query;
  },

  reopen(id, reason, actor) {
    const old = this.byId(id);
    if (!old || old.status !== 'Resolved' || !reason.trim()) return null;
    const query = this.update(id, q => {
      q.status = 'Pending';
      q.resolvedAt = null;
      q.reopenCount += 1;
    });
    HistoryLog.add(id, 'Query reopened', reason.trim(), actor);
    this.notifyOtherSide(query, actor, 'Query reopened', id + ' was reopened: ' + reason.trim());
    return query;
  },

  /* ---------- Counting ---------- */
  stats(list) {
    return {
      total: list.length,
      pending: list.filter(q => q.status === 'Pending').length,
      inProgress: list.filter(q => q.status === 'In Progress').length,
      resolved: list.filter(q => q.status === 'Resolved').length,
      escalated: list.filter(q => q.escalated).length
    };
  },

  // Counts how many queries have each value of a field, e.g. countBy(list, 'category', CATEGORIES).
  countBy(list, field, keys) {
    return keys.map(key => ({ label: key, value: list.filter(q => q[field] === key).length }));
  },

  /* ---------- Search, filter and sort ---------- */
  // options: { search, status, category, department, priority, escalated, sort }
  filterAndSort(list, options) {
    const text = (options.search || '').trim().toLowerCase();
    let result = list.filter(q => {
      if (text) {
        const haystack = [q.id, q.title, q.description, q.category, q.department, q.studentName, q.regNo]
          .join(' ').toLowerCase();
        if (haystack.indexOf(text) === -1) return false;
      }
      if (options.status === 'Escalated') {
        if (!q.escalated) return false;
      } else if (options.status && q.status !== options.status) {
        return false;
      }
      if (options.category && q.category !== options.category) return false;
      if (options.department && q.department !== options.department) return false;
      if (options.priority && q.priority !== options.priority) return false;
      return true;
    });

    const priorityRank = { Urgent: 4, High: 3, Medium: 2, Low: 1 };
    const sorters = {
      newest: (a, b) => b.createdAt - a.createdAt,
      oldest: (a, b) => a.createdAt - b.createdAt,
      updated: (a, b) => b.updatedAt - a.updatedAt,
      priority: (a, b) => (priorityRank[b.priority] - priorityRank[a.priority]) || (b.createdAt - a.createdAt)
    };
    result.sort(sorters[options.sort] || sorters.newest);
    return result;
  }
};

/* ===== student.js ===== */
/* =========================================================
   student.js
   ---------------------------------------------------------
   Pages used by students:
     - Student Dashboard   (#/student-dashboard)
     - Submit Query        (#/submit-query)
     - My Queries          (#/my-queries)
   ========================================================= */

const Student = {
  /* ---------- Shared pieces ---------- */
  statCards(stats) {
    const percent = value => stats.total ? Math.round(value / stats.total * 100) + '% of all queries' : 'No queries yet';
    const cards = [
      { label: 'Total queries', value: stats.total, icon: 'inbox', cls: 'stat-total', note: 'All time', href: '#/my-queries' },
      { label: 'Pending', value: stats.pending, icon: 'hourglass', cls: 'stat-pending', note: percent(stats.pending), href: '#/my-queries?status=Pending' },
      { label: 'In progress', value: stats.inProgress, icon: 'loader', cls: 'stat-progress', note: percent(stats.inProgress), href: '#/my-queries?status=In%20Progress' },
      { label: 'Resolved', value: stats.resolved, icon: 'checkCircle', cls: 'stat-resolved', note: percent(stats.resolved), href: '#/my-queries?status=Resolved' }
    ];
    return cards.map(card => `
      <a class="stat-card ${card.cls}" href="${card.href}">
        <span class="stat-icon">${App.icon(card.icon)}</span>
        <span class="stat-label">${card.label}</span>
        <strong class="stat-value">${card.value}</strong>
        <span class="stat-note">${card.note}</span>
      </a>`).join('');
  },

  // A compact row used in the dashboard "Recent queries" list.
  queryListItem(q) {
    return `
      <a class="query-item" href="#/query-details?id=${encodeURIComponent(q.id)}">
        <div class="query-item-main">
          <span class="query-id">${App.escape(q.id)}</span>
          <strong>${App.escape(q.title)}</strong>
          <span class="query-item-meta">${App.withTag(q)}<span>Updated ${App.timeAgo(q.updatedAt)}</span></span>
        </div>
        <div class="query-item-side">
          ${App.escalatedBadge(q)}
          ${App.statusBadge(q.status)}
        </div>
      </a>`;
  },

  /* ---------- Dashboard ---------- */
  // Runs once when the dashboard opens: draws everything and sets up clicks.
  initDashboard(user) {
    this.renderDashboardLists(user);
    document.getElementById('dash-notifs').addEventListener('click', event => {
      const row = event.target.closest('.notif-item');
      if (!row) return;
      Notifications.markRead(row.dataset.id);
      if (row.dataset.link) Nav.go(row.dataset.link);
      else { row.classList.remove('unread'); App.refreshBell(); }
    });
  },

  /* Reads the latest data from LocalStorage and redraws the dashboard.
     Also called by App.watchOtherTabs() when the admin changes something. */
  renderDashboardLists(user) {
    const mine = Queries.forStudent(user.email);
    const stats = Queries.stats(mine);
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

    document.getElementById('greeting').textContent = greeting + ', ' + user.name.split(' ')[0];
    const open = stats.pending + stats.inProgress;
    document.getElementById('greeting-sub').textContent = open
      ? 'You have ' + open + ' open ' + (open === 1 ? 'query' : 'queries') + '. Here is where everything stands today.'
      : 'All your queries are resolved. Submit a new one whenever you need help.';

    document.getElementById('student-stats').innerHTML = this.statCards(stats);

    // Recent queries (latest updated first)
    const recent = Queries.filterAndSort(mine, { sort: 'updated' }).slice(0, 5);
    document.getElementById('recent-queries').innerHTML = recent.length
      ? recent.map(q => this.queryListItem(q)).join('')
      : App.emptyState('inbox', 'No queries yet', 'When you submit a query, it will appear here so you can track it.',
          '<a class="btn btn-primary" href="#/submit-query">' + App.icon('plus') + 'Submit your first query</a>');

    // Resolution progress bar
    const rate = stats.total ? Math.round(stats.resolved / stats.total * 100) : 0;
    document.getElementById('resolution-rate').textContent = rate + '%';
    document.getElementById('resolution-bar').style.width = rate + '%';
    document.getElementById('resolution-text').textContent =
      stats.resolved + ' of ' + stats.total + ' queries resolved' + (stats.escalated ? ' · ' + stats.escalated + ' escalated' : '');

    // Latest notifications
    const notes = Notifications.forUser(user).slice(0, 4);
    const notesEl = document.getElementById('dash-notifs');
    notesEl.innerHTML = notes.length
      ? notes.map(n => Notifications.renderItem(n, false)).join('')
      : '<p class="muted small">No notifications yet.</p>';

    // Recent activity on my queries
    const myIds = mine.map(q => q.id);
    const activity = HistoryLog.recent(6, h => myIds.indexOf(h.queryId) > -1);
    document.getElementById('dash-activity').innerHTML = HistoryLog.renderTimeline(activity, true);
  },

  /* ---------- Submit Query ---------- */
  initSubmit(user) {
    const form = document.getElementById('query-form');
    const fields = {
      studentName: document.getElementById('f-name'),
      regNo: document.getElementById('f-reg'),
      title: document.getElementById('f-title'),
      category: document.getElementById('f-category'),
      department: document.getElementById('f-department'),
      description: document.getElementById('f-description')
    };
    const fileInput = document.getElementById('f-file');
    const fileChip = document.getElementById('file-chip');
    const dropZone = document.getElementById('drop-zone');
    let attachment = null; // { name, type, size, dataUrl }

    App.fillSelect(fields.category, Queries.CATEGORIES, 'Select a category');
    App.fillSelect(fields.department, Queries.DEPARTMENTS, 'Select a department');

    // Fill in what we already know about the student.
    const prefill = () => {
      fields.studentName.value = user.name;
      fields.regNo.value = user.regNo;
    };
    prefill();

    // Choosing a category suggests the right department.
    fields.category.addEventListener('change', () => {
      const suggested = Queries.CATEGORY_DEPARTMENT[fields.category.value];
      if (suggested) {
        fields.department.value = suggested;
        document.getElementById('dept-hint').textContent = 'Suggested for ' + fields.category.value + '. You can change it.';
        clearError('department');
      }
    });

    // Live character counters
    const counter = (input, id, max) => {
      const el = document.getElementById(id);
      const update = () => { el.textContent = input.value.length + ' / ' + max; };
      input.addEventListener('input', update);
      update();
      return update;
    };
    const updateTitleCount = counter(fields.title, 'title-count', 100);
    const updateDescCount = counter(fields.description, 'desc-count', 1500);

    const setError = (name, message) => {
      const el = document.querySelector('[data-error-for="' + name + '"]');
      if (el) el.textContent = message;
      if (fields[name]) fields[name].classList.add('invalid');
      if (name === 'priority') document.getElementById('priority-group').classList.add('invalid');
    };
    const clearError = name => {
      const el = document.querySelector('[data-error-for="' + name + '"]');
      if (el) el.textContent = '';
      if (fields[name]) fields[name].classList.remove('invalid');
      if (name === 'priority') document.getElementById('priority-group').classList.remove('invalid');
    };

    Object.keys(fields).forEach(name => {
      fields[name].addEventListener('input', () => clearError(name));
      fields[name].addEventListener('change', () => clearError(name));
    });
    form.querySelectorAll('input[name="priority"]').forEach(radio => {
      radio.addEventListener('change', () => clearError('priority'));
    });

    /* File attachment: validate type and size, then read it as a data URL
       so it can be stored in LocalStorage and downloaded later. */
    const showFile = () => {
      if (!attachment) {
        fileChip.hidden = true;
        dropZone.hidden = false;
        return;
      }
      fileChip.hidden = false;
      dropZone.hidden = true;
      fileChip.innerHTML = `
        <span class="file-chip-icon">${App.icon('file')}</span>
        <span class="file-chip-text"><strong>${App.escape(attachment.name)}</strong><small>${App.formatSize(attachment.size)}</small></span>
        <button type="button" class="icon-btn" id="remove-file" aria-label="Remove file" title="Remove file">${App.icon('x')}</button>`;
      document.getElementById('remove-file').addEventListener('click', () => {
        attachment = null;
        fileInput.value = '';
        showFile();
      });
    };

    const handleFile = file => {
      clearError('attachment');
      dropZone.classList.remove('invalid');
      if (!file) return;
      const error = Queries.validateFile(file);
      if (error) {
        document.querySelector('[data-error-for="attachment"]').textContent = error;
        dropZone.classList.add('invalid');
        fileInput.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        attachment = { name: file.name, type: file.type || 'application/octet-stream', size: file.size, dataUrl: reader.result };
        showFile();
      };
      reader.onerror = () => {
        document.querySelector('[data-error-for="attachment"]').textContent = 'The file could not be read. Please try another file.';
      };
      reader.readAsDataURL(file);
    };

    fileInput.addEventListener('change', () => handleFile(fileInput.files[0]));
    // Drag and drop support
    ['dragenter', 'dragover'].forEach(type => dropZone.addEventListener(type, event => {
      event.preventDefault();
      dropZone.classList.add('dragging');
    }));
    ['dragleave', 'drop'].forEach(type => dropZone.addEventListener(type, event => {
      event.preventDefault();
      dropZone.classList.remove('dragging');
    }));
    dropZone.addEventListener('drop', event => handleFile(event.dataTransfer.files[0]));

    const resetForm = () => {
      form.reset();
      prefill();
      attachment = null;
      showFile();
      Object.keys(fields).forEach(clearError);
      clearError('priority');
      clearError('attachment');
      dropZone.classList.remove('invalid');
      document.getElementById('dept-hint').textContent = 'Picked automatically from the category.';
      updateTitleCount();
      updateDescCount();
    };
    document.getElementById('reset-form-btn').addEventListener('click', resetForm);

    form.addEventListener('submit', event => {
      event.preventDefault();
      const priorityRadio = form.querySelector('input[name="priority"]:checked');
      const data = {
        studentName: fields.studentName.value,
        regNo: fields.regNo.value,
        title: fields.title.value,
        category: fields.category.value,
        department: fields.department.value,
        priority: priorityRadio ? priorityRadio.value : '',
        description: fields.description.value,
        attachment
      };

      Object.keys(fields).forEach(clearError);
      clearError('priority');
      const errors = Queries.validate(data);
      Object.keys(errors).forEach(name => setError(name, errors[name]));
      if (Object.keys(errors).length) {
        const firstName = Object.keys(errors)[0];
        const first = fields[firstName] || document.getElementById('priority-group');
        first.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (first.focus) first.focus({ preventScroll: true });
        App.toast('Please fix the highlighted fields', 'error');
        return;
      }

      const result = Queries.create(data, user);
      if (!result.ok) {
        App.toast(result.message, 'error');
        return;
      }

      // Show the success screen with the new query ID.
      document.getElementById('form-card').hidden = true;
      document.getElementById('submit-aside').hidden = true;
      const success = document.getElementById('submit-success');
      success.hidden = false;
      document.getElementById('success-id').textContent = result.query.id;
      document.getElementById('success-dept').textContent = result.query.department;
      document.getElementById('success-view').href = '#/query-details?id=' + encodeURIComponent(result.query.id);
      App.refreshBell();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    document.getElementById('submit-another').addEventListener('click', () => {
      resetForm();
      document.getElementById('submit-success').hidden = true;
      document.getElementById('form-card').hidden = false;
      document.getElementById('submit-aside').hidden = false;
      fields.title.focus();
    });
  },

  /* ---------- My Queries ---------- */
  initMyQueries(user) {
    const controls = {
      search: document.getElementById('mq-search'),
      status: document.getElementById('mq-status'),
      category: document.getElementById('mq-category'),
      priority: document.getElementById('mq-priority'),
      sort: document.getElementById('mq-sort')
    };
    App.fillSelect(controls.category, Queries.CATEGORIES, 'All categories');
    App.fillSelect(controls.priority, Queries.PRIORITIES, 'All priorities');

    // Values can come from the URL, e.g. #/my-queries?status=Pending or ?q=wifi
    controls.search.value = App.getParam('q');
    const statusParam = App.getParam('status');
    if (statusParam) controls.status.value = statusParam;

    const render = () => {
      const mine = Queries.forStudent(user.email);
      const options = {
        search: controls.search.value,
        status: controls.status.value,
        category: controls.category.value,
        priority: controls.priority.value,
        sort: controls.sort.value
      };
      const list = Queries.filterAndSort(mine, options);
      const filtersOn = options.search || options.status || options.category || options.priority;
      document.getElementById('mq-clear').hidden = !filtersOn;
      document.getElementById('mq-count').textContent =
        'Showing ' + list.length + ' of ' + mine.length + (mine.length === 1 ? ' query' : ' queries');

      const results = document.getElementById('mq-results');
      if (!mine.length) {
        results.innerHTML = App.emptyState('inbox', 'You have not submitted any queries', 'Submit a query and track it here from start to finish.',
          '<a class="btn btn-primary" href="#/submit-query">' + App.icon('plus') + 'Submit a query</a>');
        return;
      }
      if (!list.length) {
        results.innerHTML = App.emptyState('search', 'No matching queries', 'Try a different keyword or clear the filters.');
        return;
      }
      results.innerHTML = `
        <table class="data-table">
          <thead><tr>
            <th>Query</th><th>Category</th><th>Department</th><th>Priority</th><th>Status</th><th>Last update</th><th class="sr-only">Open</th>
          </tr></thead>
          <tbody>
            ${list.map(q => `
              <tr data-href="#/query-details?id=${encodeURIComponent(q.id)}" tabindex="0">
                <td data-label="Query">
                  <span class="query-id">${App.escape(q.id)}</span>
                  <strong class="cell-title">${App.escape(q.title)}</strong>
                  <span class="cell-sub">Submitted ${App.formatDay(q.createdAt)}${q.comments.length ? ' · ' + q.comments.length + (q.comments.length === 1 ? ' comment' : ' comments') : ''}</span>
                </td>
                <td data-label="Category">${App.escape(q.category)}</td>
                <td data-label="Department">${App.escape(q.department)}</td>
                <td data-label="Priority">${App.priorityBadge(q.priority)}</td>
                <td data-label="Status"><div class="badge-stack">${App.statusBadge(q.status)}${App.escalatedBadge(q)}</div></td>
                <td data-label="Last update"><time title="${App.formatDate(q.updatedAt)}">${App.timeAgo(q.updatedAt)}</time></td>
                <td class="cell-arrow">${App.icon('chevron')}</td>
              </tr>`).join('')}
          </tbody>
        </table>`;
    };

    controls.search.addEventListener('input', render);
    ['status', 'category', 'priority', 'sort'].forEach(key => controls[key].addEventListener('change', render));
    document.getElementById('mq-clear').addEventListener('click', () => {
      controls.search.value = '';
      controls.status.value = '';
      controls.category.value = '';
      controls.priority.value = '';
      render();
    });
    App.makeRowsClickable(document.getElementById('mq-results'));
    render();
  }
};

/* ===== admin.js ===== */
/* =========================================================
   admin.js
   ---------------------------------------------------------
   Pages used by the admin:
     - Admin Dashboard  (#/admin-dashboard): statistics,
       charts and lists, all calculated from the stored queries
     - All Queries      (#/admin-queries): search, filter,
       sort and export every query
   Charts are drawn with plain HTML/CSS and SVG – no library.
   ========================================================= */

const Admin = {
  // Colours for the three statuses (also used in the legend).
  STATUS_COLORS: { 'Pending': '#f59e0b', 'In Progress': '#3b6fe0', 'Resolved': '#10b981' },

  /* ---------- Dashboard ---------- */
  // Runs once when the dashboard opens: draws everything and sets up clicks.
  initDashboard(user) {
    this.renderDashboard(user);
    App.makeRowsClickable(document.getElementById('chart-department'));

    document.getElementById('reset-demo-btn').addEventListener('click', () => {
      App.confirm({
        title: 'Reset all demo data?',
        message: 'Every query, comment, notification and history entry will be deleted and the original demo data will be restored. Student accounts created through Sign up are kept. This cannot be undone.',
        confirmText: 'Reset demo data',
        danger: true,
        icon: 'database'
      }).then(ok => {
        if (!ok) return;
        Store.reset();
        App.toast('Demo data has been reset', 'success');
        setTimeout(() => Nav.reload(), 600);
      });
    });
  },

  /* Reads the latest data from LocalStorage and redraws every number,
     chart and list. Also called by App.watchOtherTabs() when data changes. */
  renderDashboard(user) {
    const all = Queries.all();
    const stats = Queries.stats(all);

    document.getElementById('admin-greeting').textContent = 'Welcome back, ' + user.name;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const newToday = all.filter(q => q.createdAt >= today.getTime()).length;
    document.getElementById('admin-greeting-sub').textContent =
      newToday + (newToday === 1 ? ' new query' : ' new queries') + ' today · ' +
      (stats.pending + stats.inProgress) + ' open across ' + Queries.DEPARTMENTS.length + ' departments';

    document.getElementById('admin-stats').innerHTML = this.kpiCards(all, stats);
    this.statusDonut(document.getElementById('chart-status'), stats);
    this.trendChart(document.getElementById('chart-trend'), all);
    this.barList(document.getElementById('chart-category'), Queries.countBy(all, 'category', Queries.CATEGORIES), 'queries');
    const open = all.filter(q => q.status !== 'Resolved');
    this.barList(document.getElementById('chart-priority'),
      Queries.countBy(open, 'priority', Queries.PRIORITIES.slice().reverse()), 'open queries', 'bar-priority');
    this.departmentTable(document.getElementById('chart-department'), all);
    this.attentionList(document.getElementById('attention-list'), open);
    this.recentSubmissions(document.getElementById('recent-submissions'), all);
    document.getElementById('admin-activity').innerHTML = HistoryLog.renderTimeline(HistoryLog.recent(7), true);
  },

  // The 5 newest queries, each showing which department it is with right now.
  recentSubmissions(container, all) {
    const latest = Queries.filterAndSort(all, { sort: 'newest' }).slice(0, 5);
    container.innerHTML = latest.length ? latest.map(q => `
      <a class="query-item" href="#/query-details?id=${encodeURIComponent(q.id)}">
        <div class="query-item-main">
          <span class="query-id">${App.escape(q.id)}</span>
          <strong>${App.escape(q.title)}</strong>
          <span class="query-item-meta">${App.withTag(q)}<span>${App.escape(q.studentName)} · ${App.timeAgo(q.createdAt)}</span></span>
        </div>
        <div class="query-item-side">${App.escalatedBadge(q)}${App.statusBadge(q.status)}</div>
      </a>`).join('')
      : App.emptyState('inbox', 'No queries yet', 'New submissions from students will appear here.');
  },

  kpiCards(all, stats) {
    const resolved = all.filter(q => q.status === 'Resolved' && q.resolvedAt);
    const avgMs = resolved.length
      ? resolved.reduce((sum, q) => sum + (q.resolvedAt - q.createdAt), 0) / resolved.length
      : 0;
    const rate = stats.total ? Math.round(stats.resolved / stats.total * 100) : 0;
    const cards = [
      { label: 'Total queries', value: stats.total, icon: 'inbox', cls: 'stat-total', note: 'All departments', href: '#/admin-queries' },
      { label: 'Pending', value: stats.pending, icon: 'hourglass', cls: 'stat-pending', note: 'Waiting for action', href: '#/admin-queries?status=Pending' },
      { label: 'In progress', value: stats.inProgress, icon: 'loader', cls: 'stat-progress', note: 'Being handled', href: '#/admin-queries?status=In%20Progress' },
      { label: 'Resolved', value: stats.resolved, icon: 'checkCircle', cls: 'stat-resolved', note: rate + '% resolution rate', href: '#/admin-queries?status=Resolved' },
      { label: 'Escalated', value: stats.escalated, icon: 'alert', cls: 'stat-escalated', note: 'Need urgent attention', href: '#/admin-queries?status=Escalated' },
      { label: 'Avg. resolution', value: resolved.length ? App.formatDuration(avgMs) : '–', icon: 'clock', cls: 'stat-time', note: 'Based on ' + resolved.length + ' resolved', href: '#/admin-queries?status=Resolved' }
    ];
    return cards.map(card => `
      <a class="stat-card ${card.cls}" href="${card.href}">
        <span class="stat-icon">${App.icon(card.icon)}</span>
        <span class="stat-label">${card.label}</span>
        <strong class="stat-value">${card.value}</strong>
        <span class="stat-note">${card.note}</span>
      </a>`).join('');
  },

  // Donut chart using SVG circles. The circle's circumference is 100,
  // so each segment's length equals its percentage.
  statusDonut(container, stats) {
    const parts = [
      { label: 'Pending', value: stats.pending },
      { label: 'In Progress', value: stats.inProgress },
      { label: 'Resolved', value: stats.resolved }
    ];
    const total = stats.total;
    let offset = 0;
    const gap = total && parts.filter(p => p.value).length > 1 ? 0.8 : 0;
    const segments = parts.map(part => {
      const pct = total ? part.value / total * 100 : 0;
      const length = Math.max(pct - gap, 0);
      const svg = pct ? `<circle class="donut-seg" r="15.915" cx="21" cy="21" fill="none"
          stroke="${this.STATUS_COLORS[part.label]}" stroke-width="5"
          stroke-dasharray="${length} ${100 - length}" stroke-dashoffset="${25 - offset}"
          data-tip="${part.label}: ${part.value} (${Math.round(pct)}%)"></circle>` : '';
      offset += pct;
      return svg;
    }).join('');

    container.innerHTML = `
      <div class="donut-wrap">
        <div class="donut">
          <svg viewBox="0 0 42 42" role="img" aria-label="Queries by status">
            <circle r="15.915" cx="21" cy="21" fill="none" style="stroke: var(--track)" stroke-width="5"></circle>
            ${segments}
          </svg>
          <div class="donut-center"><strong>${total}</strong><span>queries</span></div>
        </div>
        <ul class="legend">
          ${parts.map(part => `
            <li>
              <span class="legend-swatch" style="background:${this.STATUS_COLORS[part.label]}"></span>
              <span class="legend-label">${part.label}</span>
              <strong>${part.value}</strong>
              <span class="legend-pct">${total ? Math.round(part.value / total * 100) : 0}%</span>
            </li>`).join('')}
        </ul>
      </div>`;
  },

  // Column chart: queries submitted on each of the last 14 days.
  trendChart(container, all) {
    const DAY = 24 * 60 * 60 * 1000;
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const days = [];
    for (let i = 13; i >= 0; i--) {
      const dayStart = start.getTime() - i * DAY;
      days.push({
        date: new Date(dayStart),
        value: all.filter(q => q.createdAt >= dayStart && q.createdAt < dayStart + DAY).length
      });
    }
    // Round the top of the scale up to an even number so the middle line is a whole number.
    const max = Math.max(2, Math.ceil(Math.max(...days.map(d => d.value)) / 2) * 2);
    const total = days.reduce((sum, d) => sum + d.value, 0);
    document.getElementById('trend-total').textContent = total + ' submitted in the last 14 days';

    container.innerHTML = `
      <div class="columns" role="img" aria-label="Queries submitted per day for the last 14 days">
        <div class="columns-grid"><span>${max}</span><span>${max / 2}</span><span>0</span></div>
        <div class="columns-bars">
          ${days.map((d, index) => {
            const label = d.date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
            return `
              <div class="column" data-tip="${label}: ${d.value} ${d.value === 1 ? 'query' : 'queries'}">
                <div class="column-track"><div class="column-bar ${d.value ? '' : 'zero'}" style="height:${d.value / max * 100}%"></div></div>
                <span class="column-label ${index % 2 ? 'odd' : ''}">${index === 13 ? 'Today' : d.date.getDate()}</span>
              </div>`;
          }).join('')}
        </div>
      </div>`;
  },

  // Horizontal bar list (one colour, labels and values written next to each bar).
  barList(container, items, unit, extraClass) {
    const max = Math.max(1, ...items.map(i => i.value));
    container.innerHTML = `<ul class="bar-list ${extraClass || ''}">` + items.map(item => `
      <li data-tip="${App.escape(item.label)}: ${item.value} ${unit}">
        <span class="bar-label">${App.escape(item.label)}</span>
        <span class="bar-track"><span class="bar-fill ${extraClass ? 'p-' + item.label.toLowerCase() : ''}" style="width:${item.value / max * 100}%"></span></span>
        <strong class="bar-value">${item.value}</strong>
      </li>`).join('') + '</ul>';
  },

  departmentTable(container, all) {
    const rows = Queries.DEPARTMENTS.map(dept => {
      const list = all.filter(q => q.department === dept);
      const resolved = list.filter(q => q.status === 'Resolved' && q.resolvedAt);
      const avg = resolved.length ? resolved.reduce((s, q) => s + (q.resolvedAt - q.createdAt), 0) / resolved.length : 0;
      return {
        dept,
        total: list.length,
        open: list.filter(q => q.status !== 'Resolved').length,
        resolved: list.filter(q => q.status === 'Resolved').length,
        escalated: list.filter(q => q.escalated).length,
        avg: resolved.length ? App.formatDuration(avg) : '–'
      };
    }).sort((a, b) => b.open - a.open || b.total - a.total);
    const maxOpen = Math.max(1, ...rows.map(r => r.open));

    // (Row clicks are set up once in initDashboard.)
    container.innerHTML = `
      <table class="data-table compact dept-table">
        <thead><tr><th>Department</th><th>Open</th><th>Resolved</th><th>Escalated</th><th>Avg. time</th></tr></thead>
        <tbody>
          ${rows.map(r => `
            <tr data-href="#/admin-queries?department=${encodeURIComponent(r.dept)}" tabindex="0">
              <td data-label="Department"><strong>${App.escape(r.dept)}</strong>
                <span class="mini-bar" data-tip="${r.open} open of ${r.total} total"><span style="width:${r.open / maxOpen * 100}%"></span></span></td>
              <td data-label="Open">${r.open}</td>
              <td data-label="Resolved">${r.resolved}</td>
              <td data-label="Escalated">${r.escalated ? '<span class="text-danger">' + r.escalated + '</span>' : '0'}</td>
              <td data-label="Avg. time">${r.avg}</td>
            </tr>`).join('')}
        </tbody>
      </table>`;
  },

  // Open queries that are escalated or Urgent/High priority, oldest first.
  attentionList(container, open) {
    const rank = { Urgent: 3, High: 2, Medium: 1, Low: 0 };
    const list = open
      .filter(q => q.escalated || q.priority === 'Urgent' || q.priority === 'High')
      .sort((a, b) => (b.escalated - a.escalated) || (rank[b.priority] - rank[a.priority]) || (a.createdAt - b.createdAt))
      .slice(0, 5);
    container.innerHTML = list.length ? list.map(q => `
      <a class="query-item" href="#/query-details?id=${encodeURIComponent(q.id)}">
        <div class="query-item-main">
          <span class="query-id">${App.escape(q.id)}</span>
          <strong>${App.escape(q.title)}</strong>
          <span class="query-item-meta">${App.withTag(q)}<span>${App.escape(q.studentName)} · open for ${App.formatDuration(Date.now() - q.createdAt)}</span></span>
        </div>
        <div class="query-item-side">${App.escalatedBadge(q)}${App.priorityBadge(q.priority)}</div>
      </a>`).join('')
      : App.emptyState('checkCircle', 'Nothing urgent', 'There are no escalated or high-priority open queries.');
  },

  /* ---------- All Queries page ---------- */
  initQueries() {
    const controls = {
      search: document.getElementById('aq-search'),
      category: document.getElementById('aq-category'),
      department: document.getElementById('aq-department'),
      priority: document.getElementById('aq-priority'),
      sort: document.getElementById('aq-sort')
    };
    App.fillSelect(controls.category, Queries.CATEGORIES, 'All categories');
    App.fillSelect(controls.department, Queries.DEPARTMENTS, 'All departments');
    App.fillSelect(controls.priority, Queries.PRIORITIES, 'All priorities');

    let status = App.getParam('status');
    controls.search.value = App.getParam('q');
    controls.department.value = App.getParam('department');
    let currentList = [];

    const tabs = document.getElementById('aq-tabs');
    const renderTabs = all => {
      const stats = Queries.stats(all);
      const items = [
        { value: '', label: 'All', count: stats.total },
        { value: 'Pending', label: 'Pending', count: stats.pending },
        { value: 'In Progress', label: 'In progress', count: stats.inProgress },
        { value: 'Resolved', label: 'Resolved', count: stats.resolved },
        { value: 'Escalated', label: 'Escalated', count: stats.escalated }
      ];
      tabs.innerHTML = items.map(t => `
        <button class="tab ${t.value === status ? 'active' : ''}" data-status="${t.value}" role="tab" aria-selected="${t.value === status}">
          ${t.label}<span>${t.count}</span>
        </button>`).join('');
    };

    const render = () => {
      const all = Queries.all();
      renderTabs(all);
      currentList = Queries.filterAndSort(all, {
        search: controls.search.value,
        status,
        category: controls.category.value,
        department: controls.department.value,
        priority: controls.priority.value,
        sort: controls.sort.value
      });
      const filtersOn = controls.search.value || status || controls.category.value || controls.department.value || controls.priority.value;
      document.getElementById('aq-clear').hidden = !filtersOn;
      document.getElementById('aq-count').textContent = 'Showing ' + currentList.length + ' of ' + all.length + ' queries';
      document.getElementById('aq-export').disabled = currentList.length === 0;

      const results = document.getElementById('aq-results');
      if (!currentList.length) {
        results.innerHTML = App.emptyState('search', 'No matching queries', 'Try another keyword or clear the filters.');
        return;
      }
      results.innerHTML = `
        <table class="data-table">
          <thead><tr>
            <th>Query</th><th>Student</th><th>Department</th><th>Priority</th><th>Status</th><th>Updated</th><th class="sr-only">Open</th>
          </tr></thead>
          <tbody>
            ${currentList.map(q => `
              <tr data-href="#/query-details?id=${encodeURIComponent(q.id)}" tabindex="0">
                <td data-label="Query">
                  <span class="query-id">${App.escape(q.id)}</span>
                  <strong class="cell-title">${App.escape(q.title)}</strong>
                  <span class="cell-sub">${App.escape(q.category)} · ${App.formatDay(q.createdAt)}</span>
                </td>
                <td data-label="Student"><span class="cell-strong">${App.escape(q.studentName)}</span><span class="cell-sub">${App.escape(q.regNo)}</span></td>
                <td data-label="Department">${App.escape(q.department)}</td>
                <td data-label="Priority">${App.priorityBadge(q.priority)}</td>
                <td data-label="Status"><div class="badge-stack">${App.statusBadge(q.status)}${App.escalatedBadge(q)}</div></td>
                <td data-label="Updated"><time title="${App.formatDate(q.updatedAt)}">${App.timeAgo(q.updatedAt)}</time></td>
                <td class="cell-arrow">${App.icon('chevron')}</td>
              </tr>`).join('')}
          </tbody>
        </table>`;
    };

    tabs.addEventListener('click', event => {
      const tab = event.target.closest('.tab');
      if (!tab) return;
      status = tab.dataset.status;
      render();
    });
    controls.search.addEventListener('input', render);
    ['category', 'department', 'priority', 'sort'].forEach(key => controls[key].addEventListener('change', render));
    document.getElementById('aq-clear').addEventListener('click', () => {
      status = '';
      controls.search.value = '';
      controls.category.value = '';
      controls.department.value = '';
      controls.priority.value = '';
      render();
    });
    document.getElementById('aq-export').addEventListener('click', () => this.exportCsv(currentList));
    App.makeRowsClickable(document.getElementById('aq-results'));
    render();
  },

  // Downloads the currently shown queries as a CSV file (opens in Excel).
  exportCsv(list) {
    const header = ['Query ID', 'Title', 'Student', 'Reg. No', 'Category', 'Department', 'Priority',
      'Status', 'Escalated', 'Created', 'Last updated', 'Comments'];
    const cell = value => '"' + String(value).replace(/"/g, '""') + '"';
    const rows = list.map(q => [q.id, q.title, q.studentName, q.regNo, q.category, q.department, q.priority,
      q.status, q.escalated ? 'Yes' : 'No', App.formatDate(q.createdAt), App.formatDate(q.updatedAt), q.comments.length]);
    const csv = [header].concat(rows).map(row => row.map(cell).join(',')).join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    link.download = 'campusresolve-queries-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    App.toast('Exported ' + list.length + ' queries to CSV', 'success');
  }
};

/* ===== details.js ===== */
/* =========================================================
   details.js
   ---------------------------------------------------------
   The Query Details page (#/query-details?id=CR-2026-0001).
   Used by BOTH roles:
     - Student: tracker, comments, escalate, reopen
     - Admin:   everything above + manage panel (status,
                department, priority, resolve, escalate, reopen)
   ========================================================= */

const Details = {
  init(user) {
    this.user = user;
    this.id = App.getParam('id');
    this.render();
  },

  // Students may only open their own queries.
  canView(query) {
    return query && (this.user.role === 'admin' || query.studentEmail === this.user.email);
  },

  render() {
    const query = Queries.byId(this.id);
    const root = document.getElementById('details-root');
    const back = this.user.role === 'admin' ? '#/admin-queries' : '#/my-queries';

    if (!this.canView(query)) {
      root.innerHTML = App.emptyState('search', 'Query not found',
        'This query does not exist or you do not have access to it.',
        `<a class="btn btn-primary" href="${back}">${App.icon('arrowLeft')}Back to queries</a>`);
      return;
    }
    document.title = query.id + ' · CampusResolve';
    const isAdmin = this.user.role === 'admin';

    root.innerHTML = `
      <a class="back-link" href="${back}">${App.icon('arrowLeft')}Back to ${isAdmin ? 'all queries' : 'my queries'}</a>

      <section class="details-header card">
        <div class="details-title">
          <div class="details-badges">
            <span class="query-id">${App.escape(query.id)}</span>
            ${App.statusBadge(query.status)}
            ${App.priorityBadge(query.priority)}
            ${App.escalatedBadge(query)}
            ${query.reopenCount ? `<span class="badge badge-neutral">${App.icon('rotate')}Reopened ×${query.reopenCount}</span>` : ''}
          </div>
          <h1>${App.escape(query.title)}</h1>
          <p class="muted">Submitted by <strong>${App.escape(query.studentName)}</strong> (${App.escape(query.regNo)}) on ${App.formatDate(query.createdAt)}</p>
        </div>
        <div class="details-actions" id="student-actions"></div>
      </section>

      ${query.escalated ? `
        <div class="alert alert-danger">
          ${App.icon('alert')}
          <div><strong>This query has been escalated</strong><p>${App.escape(query.escalationReason)}</p></div>
        </div>` : ''}

      <section class="card tracker-card">
        <h2 class="card-title">Progress tracker</h2>
        ${this.tracker(query)}
      </section>

      <div class="details-grid">
        <div class="details-main">
          <section class="card">
            <h2 class="card-title">Query details</h2>
            <dl class="meta-grid">
              <div><dt>Category</dt><dd>${App.escape(query.category)}</dd></div>
              <div><dt>Department</dt><dd>${App.escape(query.department)}</dd></div>
              <div><dt>Priority</dt><dd>${App.escape(query.priority)}</dd></div>
              <div><dt>Last updated</dt><dd>${App.formatDate(query.updatedAt)}</dd></div>
            </dl>
            <h3 class="sub-title">Description</h3>
            <p class="description">${App.escape(query.description)}</p>
            ${this.attachmentBlock(query)}
          </section>

          <section class="card">
            <h2 class="card-title">Conversation <span class="count-pill">${query.comments.length}</span></h2>
            <div class="comments" id="comments">${this.comments(query)}</div>
            <form class="comment-form" id="comment-form">
              <span class="avatar avatar-sm">${App.initials(this.user.name)}</span>
              <div class="comment-input">
                <textarea id="comment-text" rows="3" maxlength="1000"
                  placeholder="${isAdmin ? 'Write a reply to the student…' : 'Add a comment or more information for the department…'}"></textarea>
                <div class="comment-form-foot">
                  <span class="field-error" id="comment-error"></span>
                  <button class="btn btn-primary btn-sm" type="submit">${App.icon('send')}${isAdmin ? 'Send reply' : 'Post comment'}</button>
                </div>
              </div>
            </form>
          </section>
        </div>

        <aside class="details-side">
          ${isAdmin ? this.adminPanel(query) : ''}
          <section class="card">
            <h2 class="card-title">Activity history</h2>
            ${HistoryLog.renderTimeline(HistoryLog.forQuery(query.id), false)}
          </section>
        </aside>
      </div>`;

    this.renderActionButtons(query);
    this.bindEvents(query);
  },

  /* Pending -> In Progress -> Resolved, with the time each step was reached. */
  tracker(query) {
    const history = HistoryLog.forQuery(query.id);
    const lastTime = text => {
      const found = history.filter(h => h.action === 'Status changed' && h.detail.indexOf('→ ' + text) > -1).pop();
      return found ? found.at : null;
    };
    const order = Queries.STATUSES;
    const current = order.indexOf(query.status);
    const steps = [
      { label: 'Pending', text: 'Query received', time: query.createdAt },
      { label: 'In Progress', text: 'Department is working on it', time: lastTime('In Progress') },
      { label: 'Resolved', text: 'Issue resolved', time: query.resolvedAt }
    ];
    return `
      <ol class="tracker" data-step="${current}">
        ${steps.map((step, index) => {
          // A step is "done" when we have passed it (a Resolved query has every step done).
          let state = 'upcoming';
          if (index < current || query.status === 'Resolved') state = 'done';
          else if (index === current) state = 'current';
          const showTime = state !== 'upcoming' && step.time;
          return `
            <li class="tracker-step ${state}">
              <span class="tracker-dot">${state === 'upcoming' ? index + 1 : App.icon(state === 'done' ? 'check' : 'clock')}</span>
              <div class="tracker-text">
                <strong>${step.label}</strong>
                <span>${step.text}</span>
                <small>${showTime ? App.formatDate(step.time) : state === 'upcoming' ? 'Waiting' : ''}</small>
              </div>
            </li>`;
        }).join('')}
      </ol>`;
  },

  attachmentBlock(query) {
    const file = query.attachment;
    if (!file) return '<p class="muted small attachment-none">' + App.icon('paperclip') + 'No attachment</p>';
    const isImage = /^image\//.test(file.type);
    return `
      <h3 class="sub-title">Attachment</h3>
      <div class="attachment">
        ${isImage ? `<img class="attachment-preview" src="${file.dataUrl}" alt="Attachment preview">` : `<span class="file-chip-icon">${App.icon('file')}</span>`}
        <div class="file-chip-text"><strong>${App.escape(file.name)}</strong><small>${App.formatSize(file.size)}</small></div>
        <a class="btn btn-ghost btn-sm" href="${file.dataUrl}" download="${App.escape(file.name)}">${App.icon('download')}Download</a>
      </div>`;
  },

  comments(query) {
    if (!query.comments.length) {
      return '<p class="muted small no-comments">No messages yet. ' +
        (this.user.role === 'admin' ? 'Reply to let the student know what is happening.' : 'The department will reply here.') + '</p>';
    }
    return query.comments.map(c => `
      <article class="comment ${c.authorRole === 'admin' ? 'from-admin' : 'from-student'}">
        <span class="avatar avatar-sm ${c.authorRole === 'admin' ? 'avatar-admin' : ''}">${App.initials(c.authorName)}</span>
        <div class="comment-body">
          <div class="comment-head">
            <strong>${App.escape(c.authorName)}</strong>
            <span class="role-tag">${c.authorRole === 'admin' ? App.escape(query.department) : 'Student'}</span>
            <time title="${App.formatDate(c.createdAt)}">${App.timeAgo(c.createdAt)}</time>
          </div>
          <p>${App.escape(c.text)}</p>
        </div>
      </article>`).join('');
  },

  adminPanel(query) {
    const options = (values, selected) => values.map(v =>
      `<option value="${App.escape(v)}" ${v === selected ? 'selected' : ''}>${App.escape(v)}</option>`).join('');
    return `
      <section class="card manage-card">
        <h2 class="card-title">${App.icon('shield')}Manage query</h2>
        <form class="manage-row" id="status-form">
          <label class="field-label" for="m-status">Status</label>
          <div class="inline-field">
            <select id="m-status">${options(Queries.STATUSES, query.status)}</select>
            <button class="btn btn-secondary btn-sm" type="submit">Update</button>
          </div>
        </form>
        <form class="manage-row" id="dept-form">
          <label class="field-label" for="m-dept">Assigned department</label>
          <div class="inline-field">
            <select id="m-dept">${options(Queries.DEPARTMENTS, query.department)}</select>
            <button class="btn btn-secondary btn-sm" type="submit">Assign</button>
          </div>
        </form>
        <form class="manage-row" id="priority-form">
          <label class="field-label" for="m-priority">Priority</label>
          <div class="inline-field">
            <select id="m-priority">${options(Queries.PRIORITIES, query.priority)}</select>
            <button class="btn btn-secondary btn-sm" type="submit">Update</button>
          </div>
        </form>
      </section>`;
  },

  // Contextual buttons in the header: Resolve / Escalate / Reopen.
  renderActionButtons(query) {
    const isAdmin = this.user.role === 'admin';
    const buttons = [];
    if (isAdmin && query.status === 'Pending') {
      buttons.push(`<button class="btn btn-secondary" data-act="start">${App.icon('loader')}Start working</button>`);
    }
    if (isAdmin && query.status !== 'Resolved') {
      buttons.push(`<button class="btn btn-success" data-act="resolve">${App.icon('checkCircle')}Mark resolved</button>`);
    }
    if (query.status !== 'Resolved' && !query.escalated) {
      buttons.push(`<button class="btn btn-warning" data-act="escalate">${App.icon('alert')}Escalate</button>`);
    }
    if (query.status === 'Resolved') {
      buttons.push(`<button class="btn btn-secondary" data-act="reopen">${App.icon('rotate')}Reopen query</button>`);
    }
    document.getElementById('student-actions').innerHTML = buttons.join('');
  },

  bindEvents(query) {
    const user = this.user;
    const done = message => {
      App.toast(message, 'success');
      App.refreshBell();
      this.render();
    };

    // Comment / reply
    document.getElementById('comment-form').addEventListener('submit', event => {
      event.preventDefault();
      const box = document.getElementById('comment-text');
      const error = document.getElementById('comment-error');
      if (box.value.trim().length < 2) {
        error.textContent = 'Please write a message first.';
        box.classList.add('invalid');
        box.focus();
        return;
      }
      Queries.addComment(query.id, box.value, user);
      done(user.role === 'admin' ? 'Reply sent to the student' : 'Comment posted');
      const list = document.getElementById('comments');
      list.scrollTop = list.scrollHeight;
    });
    document.getElementById('comment-text').addEventListener('input', event => {
      event.target.classList.remove('invalid');
      document.getElementById('comment-error').textContent = '';
    });

    // Header action buttons
    document.getElementById('student-actions').addEventListener('click', event => {
      const button = event.target.closest('button[data-act]');
      if (!button) return;
      const act = button.dataset.act;

      if (act === 'start') {
        Queries.changeStatus(query.id, 'In Progress', user);
        done('Status changed to In Progress');
      }
      if (act === 'resolve') {
        App.confirm({ title: 'Mark this query as resolved?', icon: 'checkCircle',
          message: 'The student will be notified. They can reopen it if the issue is not fixed.', confirmText: 'Mark resolved' })
          .then(ok => { if (ok) { Queries.changeStatus(query.id, 'Resolved', user); done('Query marked as resolved'); } });
      }
      if (act === 'escalate') {
        App.askReason({ title: 'Escalate this query', icon: 'alert', danger: true,
          message: 'Escalation flags the query for urgent attention by senior staff. Low and medium priority is raised to High.',
          reasonLabel: 'Reason for escalation', placeholder: 'e.g. No response for a week and the deadline is on Friday',
          confirmText: 'Escalate query' })
          .then(reason => { if (reason) { Queries.escalate(query.id, reason, user); done('Query escalated'); } });
      }
      if (act === 'reopen') {
        App.askReason({ title: 'Reopen this query', icon: 'rotate',
          message: 'The query will move back to Pending so the department can look at it again.',
          reasonLabel: 'Why are you reopening it?', placeholder: 'e.g. The receipt is still not visible on the portal',
          confirmText: 'Reopen query' })
          .then(reason => { if (reason) { Queries.reopen(query.id, reason, user); done('Query reopened'); } });
      }
    });

    if (user.role !== 'admin') return;

    // Admin manage forms
    document.getElementById('status-form').addEventListener('submit', event => {
      event.preventDefault();
      const value = document.getElementById('m-status').value;
      if (value === query.status) return App.toast('The status is already ' + value, 'info');
      Queries.changeStatus(query.id, value, user);
      done('Status changed to ' + value);
    });
    document.getElementById('dept-form').addEventListener('submit', event => {
      event.preventDefault();
      const value = document.getElementById('m-dept').value;
      if (value === query.department) return App.toast('Already assigned to ' + value, 'info');
      Queries.assignDepartment(query.id, value, user);
      done('Assigned to ' + value);
    });
    document.getElementById('priority-form').addEventListener('submit', event => {
      event.preventDefault();
      const value = document.getElementById('m-priority').value;
      if (value === query.priority) return App.toast('The priority is already ' + value, 'info');
      Queries.changePriority(query.id, value, user);
      done('Priority changed to ' + value);
    });
  }
};

/* ===== app.js ===== */
/* =========================================================
   app.js
   ---------------------------------------------------------
   Shared code used by every page:
     1. App.start()  – runs when a page loads and calls the
                        right "init" function for that page
     2. Layout       – sidebar, top bar, notification bell
     3. UI helpers   – toasts, modals, badges, tooltips
     4. Formatters   – dates, file sizes, safe HTML
   Loaded LAST, after all other script files.
   ========================================================= */

const App = {
  user: null,

  /* ---------- 1. Start-up ---------- */
  start() {
    Store.init();
    const page = document.body.dataset.page;

    if (page === 'login') {
      this.bindThemeButtons();
      Auth.initLoginPage();
      return;
    }
    if (page === 'signup') {
      this.bindThemeButtons();
      Auth.initSignupPage();
      return;
    }

    const user = Auth.guard(document.body.dataset.role || 'any');
    if (!user) return; // guard() already redirected
    this.user = user;
    this.renderShell(page);
    this.bindThemeButtons();
    this.initTooltips();
    this.watchOtherTabs(page);

    // Which function builds which page.
    const pages = {
      'student-dashboard': () => Student.initDashboard(user),
      'submit-query': () => Student.initSubmit(user),
      'my-queries': () => Student.initMyQueries(user),
      'query-details': () => Details.init(user),
      'notifications': () => Notifications.initPage(user),
      'admin-dashboard': () => Admin.initDashboard(user),
      'admin-queries': () => Admin.initQueries(user)
    };
    if (pages[page]) pages[page]();
  },

  /* ---------- 2. Layout ---------- */
  navItems(role) {
    if (role === 'admin') {
      return [
        { page: 'admin-dashboard', href: '#/admin-dashboard', label: 'Dashboard', icon: 'chart' },
        { page: 'admin-queries', href: '#/admin-queries', label: 'All Queries', icon: 'inbox' },
        { page: 'notifications', href: '#/notifications', label: 'Notifications', icon: 'bell', badge: true }
      ];
    }
    return [
      { page: 'student-dashboard', href: '#/student-dashboard', label: 'Dashboard', icon: 'grid' },
      { page: 'submit-query', href: '#/submit-query', label: 'Submit Query', icon: 'plus' },
      { page: 'my-queries', href: '#/my-queries', label: 'My Queries', icon: 'list' },
      { page: 'notifications', href: '#/notifications', label: 'Notifications', icon: 'bell', badge: true }
    ];
  },

  renderShell(page) {
    const user = this.user;
    const isAdmin = user.role === 'admin';
    // The details page belongs to "My Queries" / "All Queries" in the menu.
    const activePage = page === 'query-details' ? (isAdmin ? 'admin-queries' : 'my-queries') : page;

    document.getElementById('sidebar').innerHTML = `
      <a class="brand" href="${Auth.homeFor(user)}">
        ${this.logo()}
        <span class="brand-text">CampusResolve<small>${isAdmin ? 'Admin Console' : 'Student Portal'}</small></span>
      </a>
      <nav class="nav" aria-label="Main">
        <span class="nav-label">Menu</span>
        ${this.navItems(user.role).map(item => `
          <a href="${item.href}" class="nav-link ${item.page === activePage ? 'active' : ''}">
            ${this.icon(item.icon)}<span>${item.label}</span>
            ${item.badge ? '<span class="nav-badge" data-unread-badge hidden></span>' : ''}
          </a>`).join('')}
      </nav>
      <div class="sidebar-help">
        <span class="sidebar-help-icon">${this.icon('info')}</span>
        <strong>Student Services Desk</strong>
        <p>Room 104, Admin Block<br>Mon–Fri · 9:00 AM – 5:00 PM</p>
      </div>
      <div class="sidebar-user">
        <span class="avatar">${this.initials(user.name)}</span>
        <div class="sidebar-user-text">
          <strong>${this.escape(user.name)}</strong>
          <span>${isAdmin ? 'Student Services' : this.escape(user.regNo)}</span>
        </div>
        <button class="icon-btn" id="logout-btn" title="Log out" aria-label="Log out">${this.icon('logout')}</button>
      </div>`;

    const searchTarget = isAdmin ? '#/admin-queries' : '#/my-queries';
    document.getElementById('topbar').innerHTML = `
      <button class="icon-btn menu-btn" id="menu-btn" aria-label="Open menu">${this.icon('menu')}</button>
      <a class="top-brand" href="${Auth.homeFor(user)}"><img class="logo" src="data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220%200%2040%2040%22%3E%3Cdefs%3E%3ClinearGradient%20id=%22g%22%20x1=%220%22%20y1=%220%22%20x2=%221%22%20y2=%221%22%3E%3Cstop%20offset=%220%22%20stop-color=%22%231e3a8a%22/%3E%3Cstop%20offset=%221%22%20stop-color=%22%234338ca%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20width=%2240%22%20height=%2240%22%20rx=%2211%22%20fill=%22url(%23g)%22/%3E%3Cpath%20d=%22M11%2013.5a3%203%200%200%201%203-3h12a3%203%200%200%201%203%203v9a3%203%200%200%201-3%203h-6.5L14%2030v-4.5a3%203%200%200%201-3-3z%22%20fill=%22none%22%20stroke=%22%23fff%22%20stroke-width=%222.2%22%20stroke-linejoin=%22round%22/%3E%3Cpath%20d=%22m15.8%2018.2%202.9%202.9%205.5-5.6%22%20fill=%22none%22%20stroke=%22%2393c5fd%22%20stroke-width=%222.4%22%20stroke-linecap=%22round%22%20stroke-linejoin=%22round%22/%3E%3C/svg%3E" alt="">CampusResolve</a>
      <form class="top-search" action="${searchTarget}" method="get" role="search">
        ${this.icon('search')}
        <input type="search" name="q" placeholder="Search by query ID, title or keyword…" aria-label="Search queries">
      </form>
      <div class="topbar-actions">
        <button class="icon-btn theme-btn" data-theme-toggle aria-label="Switch theme"></button>
        <div class="bell-wrap">
          <button class="icon-btn bell-btn" id="bell-btn" aria-label="Notifications" aria-expanded="false">
            ${this.icon('bell')}<span class="bell-count" data-unread-badge hidden></span>
          </button>
          <div class="bell-panel" id="bell-panel" hidden>
            <div class="bell-panel-head">
              <strong>Notifications</strong>
              <button class="link-btn" id="bell-mark-all">Mark all read</button>
            </div>
            <div class="bell-list" id="bell-list"></div>
            <a class="bell-panel-foot" href="#/notifications">View all notifications</a>
          </div>
        </div>
        <div class="top-user">
          <span class="avatar avatar-sm">${this.initials(user.name)}</span>
          <div class="top-user-text">
            <strong>${this.escape(user.name)}</strong>
            <span>${isAdmin ? this.escape(user.title) : 'Student'}</span>
          </div>
        </div>
      </div>`;

    // Logout
    document.getElementById('logout-btn').addEventListener('click', () => {
      this.confirm({ title: 'Log out?', message: 'You will need to sign in again to use CampusResolve.', confirmText: 'Log out' })
        .then(ok => { if (ok) Auth.logout(); });
    });

    // Mobile menu
    const layout = document.querySelector('.layout');
    const backdrop = document.createElement('div');
    backdrop.className = 'sidebar-backdrop';
    layout.appendChild(backdrop);
    document.getElementById('menu-btn').addEventListener('click', () => layout.classList.add('menu-open'));
    backdrop.addEventListener('click', () => layout.classList.remove('menu-open'));

    // Bell dropdown
    const bellBtn = document.getElementById('bell-btn');
    const bellPanel = document.getElementById('bell-panel');
    bellBtn.addEventListener('click', event => {
      event.stopPropagation();
      const open = bellPanel.hidden;
      bellPanel.hidden = !open;
      bellBtn.setAttribute('aria-expanded', String(open));
      if (open) this.renderBellList();
    });
    if (this._bellDoc) document.removeEventListener('click', this._bellDoc);
    this._bellDoc = event => {
      if (!bellPanel.hidden && !event.target.closest('.bell-wrap')) {
        bellPanel.hidden = true;
        bellBtn.setAttribute('aria-expanded', 'false');
      }
    };
    document.addEventListener('click', this._bellDoc);
    document.getElementById('bell-mark-all').addEventListener('click', () => {
      Notifications.markAllRead(user);
      this.renderBellList();
      this.refreshBell();
      // Keep the notifications page in sync if it is open.
      if (document.body.dataset.page === 'notifications') Nav.reload();
    });
    document.getElementById('bell-list').addEventListener('click', event => {
      const row = event.target.closest('.notif-item');
      if (!row) return;
      Notifications.markRead(row.dataset.id);
      if (row.dataset.link) Nav.go(row.dataset.link);
      else { this.renderBellList(); this.refreshBell(); }
    });

    this.refreshBell();
  },

  // Light / dark switch: shows a moon in light mode and a sun in dark mode.
  bindThemeButtons() {
    const buttons = document.querySelectorAll('[data-theme-toggle]');
    const paint = () => {
      const dark = Theme.current() === 'dark';
      buttons.forEach(button => {
        button.innerHTML = this.icon(dark ? 'sun' : 'moon');
        button.title = dark ? 'Switch to light theme' : 'Switch to dark theme';
        button.setAttribute('aria-label', button.title);
      });
    };
    buttons.forEach(button => button.addEventListener('click', () => { Theme.toggle(); paint(); }));
    paint();
  },

  /* Keeps dashboards up to date. When the data changes in ANOTHER tab
     (for example the admin assigns a department), the browser fires a
     "storage" event here and the dashboard re-reads LocalStorage. */
  watchOtherTabs(page) {
    if (this._storageDoc) window.removeEventListener('storage', this._storageDoc);
    this._storageDoc = event => {
      if (event.key === Theme.KEY) {
        Theme.apply(Theme.current());
        this.bindThemeButtons();
        return;
      }
      if (event.key === Store.KEYS.session && !Auth.current()) {
        Nav.replace('#/index'); // logged out in another tab
        return;
      }
      const dataKeys = [Store.KEYS.queries, Store.KEYS.history, Store.KEYS.notifications];
      if (dataKeys.indexOf(event.key) === -1) return;
      if (page === 'student-dashboard') Student.renderDashboardLists(this.user);
      if (page === 'admin-dashboard') Admin.renderDashboard(this.user);
      this.refreshBell();
    };
    window.addEventListener('storage', this._storageDoc);
  },

  // "With: Examination Department" – who is handling a query right now.
  withTag(query) {
    return query.department
      ? `<span class="with-tag">${this.icon('building')}With: <strong>${this.escape(query.department)}</strong></span>`
      : `<span class="with-tag unassigned">${this.icon('building')}With: <strong>Not assigned yet</strong></span>`;
  },

  renderBellList() {
    const items = Notifications.forUser(this.user).slice(0, 6);
    document.getElementById('bell-list').innerHTML = items.length
      ? items.map(n => Notifications.renderItem(n, false)).join('')
      : '<p class="bell-empty">No notifications yet.</p>';
  },

  // Updates every unread-count badge on the page.
  refreshBell() {
    if (!this.user) return;
    const count = Notifications.unreadCount(this.user);
    document.querySelectorAll('[data-unread-badge]').forEach(badge => {
      badge.textContent = count > 9 ? '9+' : String(count);
      badge.hidden = count === 0;
    });
  },

  /* ---------- 3. UI helpers ---------- */
  toast(message, type) {
    let root = document.getElementById('toast-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'toast-root';
      document.body.appendChild(root);
    }
    const toast = document.createElement('div');
    toast.className = 'toast toast-' + (type || 'info');
    toast.setAttribute('role', 'status');
    toast.innerHTML = this.icon(type === 'error' ? 'alert' : 'checkCircle') + '<span>' + this.escape(message) + '</span>';
    root.appendChild(toast);
    setTimeout(() => toast.classList.add('leaving'), 3200);
    setTimeout(() => toast.remove(), 3600);
  },

  /* Opens a modal dialog. Returns a Promise:
       - resolves with true/false for a confirm dialog
       - resolves with the typed text (or null) when withReason is true */
  modal(options) {
    return new Promise(resolve => {
      const overlay = document.createElement('div');
      overlay.className = 'modal-overlay';
      overlay.innerHTML = `
        <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div class="modal-icon ${options.danger ? 'danger' : ''}">${this.icon(options.icon || (options.danger ? 'alert' : 'info'))}</div>
          <h2 id="modal-title">${this.escape(options.title)}</h2>
          <p class="modal-message">${this.escape(options.message || '')}</p>
          ${options.withReason ? `
            <label class="field">
              <span class="field-label">${this.escape(options.reasonLabel || 'Reason')}</span>
              <textarea id="modal-reason" rows="4" maxlength="500" placeholder="${this.escape(options.placeholder || '')}"></textarea>
              <span class="field-error" id="modal-error"></span>
            </label>` : ''}
          <div class="modal-actions">
            <button class="btn btn-ghost" data-modal="cancel">Cancel</button>
            <button class="btn ${options.danger ? 'btn-danger' : 'btn-primary'}" data-modal="ok">${this.escape(options.confirmText || 'Confirm')}</button>
          </div>
        </div>`;
      document.body.appendChild(overlay);
      const reasonBox = overlay.querySelector('#modal-reason');
      (reasonBox || overlay.querySelector('[data-modal="ok"]')).focus();

      const close = value => {
        overlay.remove();
        document.removeEventListener('keydown', onKey);
        resolve(value);
      };
      const onKey = event => { if (event.key === 'Escape') close(options.withReason ? null : false); };
      document.addEventListener('keydown', onKey);

      overlay.addEventListener('click', event => {
        if (event.target === overlay || event.target.dataset.modal === 'cancel') {
          close(options.withReason ? null : false);
        }
        if (event.target.dataset.modal === 'ok') {
          if (!options.withReason) return close(true);
          const text = reasonBox.value.trim();
          if (text.length < 10) {
            overlay.querySelector('#modal-error').textContent = 'Please write at least 10 characters.';
            reasonBox.classList.add('invalid');
            return;
          }
          close(text);
        }
      });
    });
  },

  confirm(options) {
    return this.modal(options);
  },

  askReason(options) {
    return this.modal(Object.assign({ withReason: true }, options));
  },

  // Simple hover tooltips for any element with a data-tip attribute (used by charts).
  initTooltips() {
    document.querySelectorAll('.chart-tip').forEach(el => el.remove());
    if (this._tipOver) document.removeEventListener('mouseover', this._tipOver);
    if (this._tipMove) document.removeEventListener('mousemove', this._tipMove);
    const tip = document.createElement('div');
    tip.className = 'chart-tip';
    tip.hidden = true;
    document.body.appendChild(tip);
    this._tipOver = event => {
      const target = event.target.closest('[data-tip]');
      if (!target) { tip.hidden = true; return; }
      tip.textContent = target.dataset.tip;
      tip.hidden = false;
    };
    document.addEventListener('mouseover', this._tipOver);
    this._tipMove = event => {
      if (tip.hidden) return;
      const x = Math.min(event.clientX + 14, window.innerWidth - tip.offsetWidth - 8);
      tip.style.left = x + 'px';
      tip.style.top = (event.clientY - tip.offsetHeight - 12) + 'px';
    };
    document.addEventListener('mousemove', this._tipMove);
  },

  statusBadge(status) {
    const cls = { 'Pending': 'pending', 'In Progress': 'progress', 'Resolved': 'resolved' }[status] || 'pending';
    return `<span class="badge badge-${cls}"><i></i>${this.escape(status)}</span>`;
  },

  priorityBadge(priority) {
    return `<span class="priority priority-${priority.toLowerCase()}">${this.icon('flag')}${this.escape(priority)}</span>`;
  },

  escalatedBadge(query) {
    return query.escalated ? `<span class="badge badge-escalated">${this.icon('alert')}Escalated</span>` : '';
  },

  emptyState(icon, title, text, actionHtml) {
    return `
      <div class="empty-state">
        <span class="empty-icon">${this.icon(icon)}</span>
        <h3>${this.escape(title)}</h3>
        <p>${this.escape(text)}</p>
        ${actionHtml || ''}
      </div>`;
  },

  // Fills a <select> with options. firstLabel adds an "All…" option with value "".
  fillSelect(select, values, firstLabel) {
    select.innerHTML = (firstLabel ? `<option value="">${firstLabel}</option>` : '') +
      values.map(v => `<option value="${this.escape(v)}">${this.escape(v)}</option>`).join('');
  },

  // Lets table rows with data-href open like links (mouse click or Enter key).
  makeRowsClickable(container) {
    container.addEventListener('click', event => {
      const row = event.target.closest('tr[data-href]');
      if (row && !event.target.closest('a, button, select')) Nav.go(row.dataset.href);
    });
    container.addEventListener('keydown', event => {
      const row = event.target.closest('tr[data-href]');
      if (row && event.key === 'Enter') Nav.go(row.dataset.href);
    });
  },

  getParam(name) {
    return Nav.params().get(name) || '';
  },

  /* ---------- 4. Formatters ---------- */
  // Makes user text safe to put inside HTML (prevents HTML/script injection).
  escape(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  },

  truncate(text, max) {
    return text.length > max ? text.slice(0, max - 1) + '…' : text;
  },

  initials(name) {
    return name.split(' ').filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join('');
  },

  formatDate(timestamp) {
    return new Date(timestamp).toLocaleString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit'
    });
  },

  formatDay(timestamp) {
    return new Date(timestamp).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  },

  timeAgo(timestamp) {
    const seconds = Math.floor((Date.now() - timestamp) / 1000);
    if (seconds < 60) return 'just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return minutes + ' min ago';
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return hours + (hours === 1 ? ' hour ago' : ' hours ago');
    const days = Math.floor(hours / 24);
    if (days < 30) return days + (days === 1 ? ' day ago' : ' days ago');
    return this.formatDay(timestamp);
  },

  // Converts milliseconds into "5 h" or "2.5 days".
  formatDuration(ms) {
    const hours = ms / 3600000;
    if (hours < 24) return Math.max(1, Math.round(hours)) + ' h';
    return (Math.round(hours / 24 * 10) / 10) + ' days';
  },

  formatSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  },

  /* ---------- Icons (inline SVG, no icon library needed) ---------- */
  ICONS: {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M10 20v-6h4v6"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    list: '<path d="M9 6h12M9 12h12M9 18h12"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
    bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15v3M11 10v8M15 13v5M19 7v11"/>',
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>',
    alert: '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/>',
    refresh: '<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5M3 21v-5h5"/>',
    rotate: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    building: '<rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1M10 21v-3h4v3"/>',
    flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
    message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    chevron: '<path d="m9 18 6-6-6-6"/>',
    arrowLeft: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 19c-6.5 0-10-7-10-7a18.5 18.5 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><path d="M1 1l22 22"/>',
    send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    paperclip: '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
    database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    hourglass: '<path d="M6 2h12M6 22h12"/><path d="M7 2v4a5 5 0 0 0 10 0V2M7 22v-4a5 5 0 0 1 10 0v4"/>',
    loader: '<path d="M21 12a9 9 0 1 1-6.2-8.56"/><path d="M12 8v4l2.5 1.5"/>'
  },

  icon(name) {
    return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (this.ICONS[name] || '') + '</svg>';
  },

  // The CampusResolve logo mark.
  logo() {
    return `<svg class="logo" viewBox="0 0 40 40" aria-hidden="true">
      <defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#1e3a8a"/><stop offset="1" stop-color="#4338ca"/></linearGradient></defs>
      <rect width="40" height="40" rx="11" fill="url(#lg)"/>
      <path d="M11 13.5a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-6.5L14 30v-4.5a3 3 0 0 1-3-3z" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="m15.8 18.2 2.9 2.9 5.5-5.6" fill="none" stroke="#93c5fd" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  }
};


/* =========================================================
   router (single-page navigation)
   ---------------------------------------------------------
   All pages now live inside index.html as <template> blocks.
   Nav shows the right one based on the URL hash, e.g.
     index.html#/student-dashboard
     index.html#/query-details?id=CR-2026-0001
   and then runs App.start(), exactly as each page did before.
   ========================================================= */
const Nav = {
  routes: {
    'index':             { page: 'login',             bodyClass: 'login-body', title: 'Sign in · CampusResolve' },
    'signup':            { page: 'signup',            bodyClass: 'login-body', title: 'Create account · CampusResolve' },
    'student-dashboard': { page: 'student-dashboard', role: 'student',         title: 'Dashboard · CampusResolve' },
    'submit-query':      { page: 'submit-query',      role: 'student',         title: 'Submit a query · CampusResolve' },
    'my-queries':        { page: 'my-queries',        role: 'student',         title: 'My queries · CampusResolve' },
    'query-details':     { page: 'query-details',     role: 'any',             title: 'Query details · CampusResolve' },
    'notifications':     { page: 'notifications',     role: 'any',             title: 'Notifications · CampusResolve' },
    'admin-dashboard':   { page: 'admin-dashboard',   role: 'admin',           title: 'Admin dashboard · CampusResolve' },
    'admin-queries':     { page: 'admin-queries',     role: 'admin',           title: 'All queries · CampusResolve' }
  },

  // Turns "x.html?a=1", "#/x?a=1" or "x" into "#/x?a=1".
  normalize(url) {
    url = String(url).replace(/^#\/?/, '').replace(/^\//, '').replace(/\.html(?=\?|$)/, '');
    return '#/' + url;
  },

  parse() {
    const raw = (window.location.hash || '').replace(/^#\/?/, '');
    const cut = raw.indexOf('?');
    return {
      name: (cut === -1 ? raw : raw.slice(0, cut)) || 'index',
      query: cut === -1 ? '' : raw.slice(cut + 1)
    };
  },

  params() { return new URLSearchParams(this.parse().query); },

  go(url) {
    const target = this.normalize(url);
    if (window.location.hash === target) this.render();
    else window.location.hash = target;
  },

  replace(url) {
    const target = this.normalize(url);
    if (window.location.hash === target) { this.render(); return; }
    window.location.replace(window.location.pathname + window.location.search + target);
  },

  reload() { this.render(); },

  render() {
    const { name } = this.parse();
    const route = this.routes[name];
    if (!route) { this.replace('index'); return; }

    // Clean up anything the previous page left on <body>.
    document.querySelectorAll('.modal-overlay, .chart-tip').forEach(el => el.remove());

    document.title = route.title;
    document.body.className = route.bodyClass || '';
    document.body.dataset.page = route.page;
    if (route.role) document.body.dataset.role = route.role;
    else delete document.body.dataset.role;

    const root = document.getElementById('app');
    root.innerHTML = '';
    root.appendChild(document.getElementById('tpl-' + name).content.cloneNode(true));
    window.scrollTo(0, 0);
    App.start();
  }
};

// The top search box used to be a GET form that opened another file.
document.addEventListener('submit', event => {
  const form = event.target.closest('form.top-search');
  if (!form) return;
  event.preventDefault();
  const q = new URLSearchParams(new FormData(form)).toString();
  Nav.go(form.getAttribute('action') + (q ? '?' + q : ''));
});

window.addEventListener('hashchange', () => Nav.render());
document.addEventListener('DOMContentLoaded', () => Nav.render());
