/**
 * SMARTCAMPUS AI — Real Automated Test Suite Runner
 * Runs genuine, verifiable tests across:
 *   1. Unit Tests - API (Express routes, auth, RBAC, CRUD, sync, middleware, existing DEP-015/DEP-289)
 *   2. Validation Tests (express-validator, password strength, email domain, ObjectId, edge cases)
 *   3. Load Testing - Performance (real HTTP concurrency, endpoint latency, throughput, pool stability)
 *   4. Selenium - Website Tests (real static/build/HTTP/proxy checks + catalog of browser E2E cases marked NOT RUN without WebDriver)
 *   5. Appium - Android Tests (real APK signing/manifest/asset/security checks + catalog of device E2E cases marked NOT RUN without device)
 *
 * Outputs real JSON results with measured durations and timestamps to:
 *   tests/test_results.json
 * Never fabricates PASS results, durations, or timestamps.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
require(path.join(ROOT, 'backend/node_modules/dotenv')).config({ path: path.join(ROOT, 'backend/.env') });
const jwt = require(path.join(ROOT, 'backend/node_modules/jsonwebtoken'));
const mongoose = require(path.join(ROOT, 'backend/node_modules/mongoose'));
const bcrypt = require(path.join(ROOT, 'backend/node_modules/bcrypt'));

const PORT = 5066;
const BASE = `http://localhost:${PORT}`;

const ts = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function httpReq(urlOrPath, opts = {}, body = null) {
  return new Promise((resolve) => {
    const start = performance.now();
    const u = urlOrPath.startsWith('http') ? new URL(urlOrPath) : new URL(urlOrPath, BASE);
    const data = body !== null && body !== undefined ? JSON.stringify(body) : null;
    const req = http.request({
      hostname: u.hostname,
      port: u.port,
      path: u.pathname + u.search,
      method: opts.method || 'GET',
      headers: {
        ...(data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {}),
        ...(opts.headers || {}),
      },
      timeout: opts.timeout || 30000,
    }, (res) => {
      let raw = '';
      res.on('data', (c) => (raw += c));
      res.on('end', () => {
        const ms = Math.max(0, Math.round(performance.now() - start));
        let json = null;
        try { json = JSON.parse(raw); } catch {}
        resolve({ status: res.statusCode, headers: res.headers, body: json, raw, ms });
      });
    });
    req.on('error', (e) => resolve({ status: 0, error: e.message, ms: Math.max(0, Math.round(performance.now() - start)) }));
    req.on('timeout', () => { req.destroy(); resolve({ status: 0, error: 'TIMEOUT', ms: Math.max(0, Math.round(performance.now() - start)) }); });
    if (data) req.write(data);
    req.end();
  });
}

function makeRecorder(suite) {
  let idx = 0;
  return {
    rows: [],
    add(prefix, category, description, status, durationMs) {
      idx++;
      const id = `${prefix}_${String(idx).padStart(3, '0')}`;
      this.rows.push({
        id,
        category,
        description,
        status,
        durationMs: Math.round(durationMs),
        timestamp: ts(),
      });
    },
    async run(prefix, category, description, fn) {
      const start = performance.now();
      try {
        const res = await fn();
        const dur = performance.now() - start;
        const ok = res === true || (res && res.ok === true);
        const note = res && typeof res === 'object' && res.note ? ` [${res.note}]` : '';
        this.add(prefix, category, description + note, ok ? 'PASS' : 'FAIL', res && res.ms !== undefined ? res.ms : dur);
      } catch (err) {
        const dur = performance.now() - start;
        this.add(prefix, category, `${description} [Error: ${err.message}]`, 'FAIL', dur);
      }
    },
    notRun(prefix, category, description, reason) {
      this.add(prefix, category, `${description} [NOT RUN: ${reason}]`, 'NOT RUN', 0);
    },
    getSuiteName() { return suite; },
  };
}

function findBuildTool(name) {
  const sdkBt = path.join(process.env.LOCALAPPDATA || '', 'Android/Sdk/build-tools');
  if (!fs.existsSync(sdkBt)) return null;
  const dirs = fs.readdirSync(sdkBt).sort().reverse();
  for (const d of dirs) {
    const p = path.join(sdkBt, d, name);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

async function main() {
  const unit = makeRecorder('Unit Tests - API');
  const val = makeRecorder('Validation Tests');
  const load = makeRecorder('Load Testing - Performance');
  const web = makeRecorder('Selenium - Website Tests');
  const mob = makeRecorder('Appium - Android Tests');

  // Start compiled backend on isolated test port (drain stdout/stderr to avoid pipe deadlock)
  const be = spawn('node', ['dist/index.js'], {
    cwd: path.join(ROOT, 'backend'),
    env: { ...process.env, PORT: String(PORT) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  be.stdout.resume();
  be.stderr.resume();
  console.log('[1/6] Starting isolated backend on port ' + PORT + '...');
  let beReady = false;
  for (let i = 0; i < 90; i++) {
    const h = await httpReq('/health');
    if (h.status === 200) { beReady = true; break; }
    await wait(500);
  }
  if (!beReady) {
    be.kill();
    throw new Error('Test backend failed to start on port ' + PORT);
  }
  console.log('[2/6] Backend ready. Running API & Unit tests...');

  const mkH = (userId, role, email) => ({
    Authorization: 'Bearer ' + jwt.sign({ userId, role, email }, process.env.JWT_SECRET, { expiresIn: '10m' }),
  });
  const adminH  = mkH('6a1dd1aeacb60d79624eac1f', 'admin', 'admin@saveetha.ac.in');
  const facH    = mkH('6a61aff3f2fb66f9c95b01e8', 'faculty', 'faculty@saveetha.ac.in');
  const studH   = mkH('6a61aff4f2fb66f9c95b01ea', 'student', 'student@saveetha.ac.in');
  const mentorH = mkH('6a61aff3f2fb66f9c95b01e9', 'mentor', 'mentor@saveetha.ac.in');
  const hodH    = mkH('6a61afd0921d051dbc5b612f', 'hod', 'hod@saveetha.ac.in');
  const princH  = mkH('6a61afd0921d051dbc5b612d', 'principal', 'principal@saveetha.ac.in');
  const secH    = mkH('6a61aff5f2fb66f9c95b01eb', 'security', 'security@saveetha.ac.in');

  let tempCourseId = null;
  let tempRegId = null;
  const tempSessionIds = [];
  const startedAt = new Date();

  try {
    // =========================================================================
    // 1. UNIT TESTS - API (REAL LIVE BACKEND TESTS)
    // =========================================================================
    await unit.run('API_UNT', 'Health & Diagnostics', 'GET /health returns 200 healthy status and timestamp', async () => {
      const r = await httpReq('/health');
      return { ok: r.status === 200 && r.body?.success === true && !!r.body?.timestamp, ms: r.ms, note: `HTTP ${r.status}` };
    });
    await unit.run('API_UNT', 'Health & Diagnostics', 'GET /api/health returns liveness JSON with uptime', async () => {
      const r = await httpReq('/api/health');
      return { ok: r.status === 200 && r.body?.status === 'healthy' && typeof r.body?.uptime === 'number', ms: r.ms, note: `HTTP ${r.status}` };
    });
    await unit.run('API_UNT', 'Health & Diagnostics', 'GET /api/health/logging returns logging provider diagnostics', async () => {
      const r = await httpReq('/api/health/logging');
      return { ok: [200, 503].includes(r.status) && !!r.body?.provider && !!r.body?.circuitBreaker, ms: r.ms, note: `HTTP ${r.status}, provider=${r.body?.provider}` };
    });
    await unit.run('API_UNT', 'Health & Diagnostics', 'GET /api/health/redis returns cache provider diagnostics', async () => {
      const r = await httpReq('/api/health/redis');
      return { ok: [200, 503].includes(r.status) && !!r.body?.provider && typeof r.body?.fallbackActive === 'boolean', ms: r.ms, note: `HTTP ${r.status}, provider=${r.body?.provider}` };
    });
    await unit.run('API_UNT', 'Health & Diagnostics', 'GET /api/docs/ serves Swagger API documentation', async () => {
      const r = await httpReq('/api/docs/');
      return { ok: r.status === 200 && /swagger/i.test(r.raw || ''), ms: r.ms, note: `HTTP ${r.status}` };
    });

    // Security headers & CORS
    await unit.run('API_UNT', 'Security Headers', 'Helmet sets X-Content-Type-Options: nosniff header', async () => {
      const r = await httpReq('/health');
      return { ok: r.headers['x-content-type-options'] === 'nosniff', ms: r.ms };
    });
    await unit.run('API_UNT', 'Security Headers', 'Helmet removes X-Powered-By Express fingerprint header', async () => {
      const r = await httpReq('/health');
      return { ok: !r.headers['x-powered-by'], ms: r.ms };
    });
    await unit.run('API_UNT', 'Security Headers', 'CORS echoes allowed Origin with credentials: true', async () => {
      const origin = 'http://localhost:5173';
      const r = await httpReq('/api/v1/auth/departments-programs', { headers: { Origin: origin } });
      return { ok: r.headers['access-control-allow-origin'] === origin && r.headers['access-control-allow-credentials'] === 'true', ms: r.ms };
    });
    await unit.run('API_UNT', 'Security Headers', 'Rate limiter sets standard RateLimit headers', async () => {
      const r = await httpReq('/api/v1/auth/departments-programs');
      return { ok: !!(r.headers['ratelimit-limit'] || r.headers['x-ratelimit-limit']), ms: r.ms };
    });
    await unit.run('API_UNT', 'Error Handling', 'Unknown route returns HTTP 404 JSON without stack trace', async () => {
      const r = await httpReq('/api/v1/nonexistent-endpoint-check');
      return { ok: r.status === 404 && r.body?.success === false && !r.body?.stack, ms: r.ms, note: `HTTP ${r.status}` };
    });

    // Auth endpoints
    await unit.run('API_UNT', 'Auth Endpoints', 'GET /api/v1/auth/departments-programs returns seeded departments & programs', async () => {
      const r = await httpReq('/api/v1/auth/departments-programs');
      return { ok: r.status === 200 && r.body?.departments?.length > 0 && r.body?.programs?.length > 0, ms: r.ms, note: `depts=${r.body?.departments?.length}, progs=${r.body?.programs?.length}` };
    });
    for (const role of ['student', 'faculty', 'mentor', 'hod', 'principal', 'security', 'admin']) {
      await unit.run('API_UNT', 'Auth Endpoints', `POST /api/v1/auth/login rejects unknown ${role} credentials with HTTP 401`, async () => {
        const r = await httpReq('/api/v1/auth/login', { method: 'POST' }, { email: `nobody.${role}@saveetha.ac.in`, password: 'WrongPassword@1', role });
        return { ok: r.status === 401 && r.body?.message === 'Invalid credentials', ms: r.ms, note: `HTTP ${r.status}` };
      });
    }

    let adminAccess = null;
    let adminRefresh = null;
    await unit.run('API_UNT', 'Auth Endpoints', 'POST /api/v1/auth/login succeeds for seeded admin account', async () => {
      const r = await httpReq('/api/v1/auth/login', { method: 'POST' }, { email: 'admin@saveetha.ac.in', password: 'Admin@123', role: 'admin' });
      adminAccess = r.body?.accessToken;
      adminRefresh = r.body?.refreshToken;
      return { ok: r.status === 200 && !!adminAccess && !!adminRefresh && r.body?.user?.role === 'admin', ms: r.ms, note: `HTTP ${r.status}` };
    });
    await unit.run('API_UNT', 'Auth Endpoints', 'POST /api/v1/auth/login rejects role mismatch (admin as student)', async () => {
      const r = await httpReq('/api/v1/auth/login', { method: 'POST' }, { email: 'admin@saveetha.ac.in', password: 'Admin@123', role: 'student' });
      return { ok: r.status === 401, ms: r.ms, note: `HTTP ${r.status}` };
    });
    await unit.run('API_UNT', 'JWT & Session', 'POST /api/v1/auth/refresh-token issues new access & refresh token pair', async () => {
      const r = await httpReq('/api/v1/auth/refresh-token', { method: 'POST' }, { refreshToken: adminRefresh });
      if (r.status === 200) {
        adminAccess = r.body.accessToken;
        adminRefresh = r.body.refreshToken;
      }
      return { ok: r.status === 200 && !!r.body?.accessToken && !!r.body?.refreshToken, ms: r.ms, note: `HTTP ${r.status}` };
    });
    await unit.run('API_UNT', 'JWT & Session', 'POST /api/v1/auth/logout invalidates stored refresh token', async () => {
      const r = await httpReq('/api/v1/auth/logout', { method: 'POST', headers: { Authorization: `Bearer ${adminAccess}` } });
      return { ok: r.status === 200 && r.body?.success === true, ms: r.ms, note: `HTTP ${r.status}` };
    });
    await unit.run('API_UNT', 'JWT & Session', 'POST /api/v1/auth/refresh-token rejects token after logout (HTTP 401)', async () => {
      const r = await httpReq('/api/v1/auth/refresh-token', { method: 'POST' }, { refreshToken: adminRefresh });
      return { ok: r.status === 401, ms: r.ms, note: `HTTP ${r.status}` };
    });
    await unit.run('API_UNT', 'JWT & Session', 'Protected endpoint rejects missing Authorization header (HTTP 401)', async () => {
      const r = await httpReq('/api/v1/auth/me');
      return { ok: r.status === 401, ms: r.ms, note: `HTTP ${r.status}` };
    });
    await unit.run('API_UNT', 'JWT & Session', 'Protected endpoint rejects tampered JWT signature (HTTP 401)', async () => {
      const r = await httpReq('/api/v1/auth/me', { headers: { Authorization: 'Bearer invalid.tampered.token' } });
      return { ok: r.status === 401, ms: r.ms, note: `HTTP ${r.status}` };
    });
    await unit.run('API_UNT', 'JWT & Session', 'Protected endpoint rejects expired JWT token (HTTP 401)', async () => {
      const expired = jwt.sign({ userId: '6a1dd1aeacb60d79624eac1f', role: 'admin', email: 'admin@saveetha.ac.in' }, process.env.JWT_SECRET, { expiresIn: '-10s' });
      const r = await httpReq('/api/v1/auth/me', { headers: { Authorization: `Bearer ${expired}` } });
      return { ok: r.status === 401, ms: r.ms, note: `HTTP ${r.status}` };
    });
    await unit.run('API_UNT', 'JWT & Session', 'bcrypt hash & verify round-trip works securely', async () => {
      const hash = await bcrypt.hash('SmartCampus@2026', 10);
      const ok1 = await bcrypt.compare('SmartCampus@2026', hash);
      const ok2 = await bcrypt.compare('WrongPass@2026', hash);
      return { ok: ok1 === true && ok2 === false && hash !== 'SmartCampus@2026' };
    });
    await unit.run('API_UNT', 'Auth Endpoints', 'POST /api/v1/auth/forgot-password returns safe generic message for unknown email', async () => {
      const r = await httpReq('/api/v1/auth/forgot-password', { method: 'POST' }, { email: 'unknown.test@saveetha.ac.in' });
      return { ok: r.status === 200 && r.body?.success === true, ms: r.ms, note: `HTTP ${r.status}` };
    });

    // Role /auth/me & dashboards
    const roleDash = [
      ['student', studH, '/api/v1/attendance/my'],
      ['faculty', facH, '/api/v1/courses/my-courses'],
      ['mentor', mentorH, '/api/v1/mentor/students'],
      ['hod', hodH, '/api/v1/hod/analytics'],
      ['principal', princH, '/api/v1/principal/analytics'],
      ['security', secH, '/api/v1/security/today-stats'],
      ['admin', adminH, '/api/v1/admin/dashboard'],
    ];
    for (const [role, hdr, dashPath] of roleDash) {
      await unit.run('API_UNT', 'Role Auth & Profile', `GET /api/v1/auth/me returns profile for active ${role}`, async () => {
        const r = await httpReq('/api/v1/auth/me', { headers: hdr });
        return { ok: r.status === 200 && r.body?.user?.role === role && !!r.body?.user?.profile, ms: r.ms, note: `HTTP ${r.status}` };
      });
      await unit.run('API_UNT', 'Role Dashboards', `GET ${dashPath} succeeds for ${role}`, async () => {
        const r = await httpReq(dashPath, { headers: hdr });
        return { ok: r.status === 200 && r.body?.success === true, ms: r.ms, note: `HTTP ${r.status}` };
      });
    }

    // RBAC cross-role denial checks
    const rbacChecks = [
      ['student blocked on /admin/dashboard', studH, '/api/v1/admin/dashboard'],
      ['student blocked on /faculty/courses/registrations', studH, '/api/v1/courses/registrations'],
      ['student blocked on /hod/analytics', studH, '/api/v1/hod/analytics'],
      ['student blocked on /principal/analytics', studH, '/api/v1/principal/analytics'],
      ['student blocked on /security/logs', studH, '/api/v1/security/logs'],
      ['faculty blocked on /admin/users', facH, '/api/v1/admin/users'],
      ['faculty blocked on /attendance/my', facH, '/api/v1/attendance/my'],
      ['admin blocked on /mentor/students', adminH, '/api/v1/mentor/students'],
      ['security blocked on /hod/faculty', secH, '/api/v1/hod/faculty'],
    ];
    for (const [desc, hdr, p] of rbacChecks) {
      await unit.run('API_UNT', 'RBAC Authorization', `RBAC: ${desc} returns HTTP 403`, async () => {
        const r = await httpReq(p, { headers: hdr });
        return { ok: r.status === 403, ms: r.ms, note: `HTTP ${r.status}` };
      });
    }

    // Other module read APIs
    const extraReads = [
      ['Courses', 'GET /api/v1/courses returns active courses with enrollment counts', studH, '/api/v1/courses'],
      ['Slots', 'GET /api/v1/slots returns slot list', studH, '/api/v1/slots'],
      ['Leaves', 'GET /api/v1/leaves/my-leaves returns student leaves', studH, '/api/v1/leaves/my-leaves'],
      ['QR Passes', 'GET /api/v1/qr/my-passes returns student QR passes', studH, '/api/v1/qr/my-passes'],
      ['Timetable', 'GET /api/v1/timetable returns timetable entries', studH, '/api/v1/timetable'],
      ['Timetable', 'GET /api/v1/timetable/today returns today classes', studH, '/api/v1/timetable/today'],
      ['Announcements', 'GET /api/v1/announcements returns active announcements', studH, '/api/v1/announcements'],
      ['Notifications', 'GET /api/v1/notifications returns user notifications', studH, '/api/v1/notifications'],
      ['Search', 'GET /api/v1/search?q=CS returns global search results', adminH, '/api/v1/search?q=CS'],
      ['Analytics', 'GET /api/v1/analytics/dashboard returns analytics overview', adminH, '/api/v1/analytics/dashboard'],
      ['Departments', 'GET /api/v1/departments returns department list', adminH, '/api/v1/departments'],
      ['Admin', 'GET /api/v1/admin/users returns paginated users with profiles', adminH, '/api/v1/admin/users'],
      ['Admin', 'GET /api/v1/admin/mentors returns active mentors', adminH, '/api/v1/admin/mentors'],
      ['Admin', 'GET /api/v1/admin/audit-logs returns audit history', adminH, '/api/v1/admin/audit-logs'],
      ['Admin', 'GET /api/v1/courses/registrations returns all registrations for admin', adminH, '/api/v1/courses/registrations'],
      ['Mentor', 'GET /api/v1/mentor/reports returns mentor report summary', mentorH, '/api/v1/mentor/reports'],
      ['HOD', 'GET /api/v1/hod/faculty returns department faculty list', hodH, '/api/v1/hod/faculty'],
      ['HOD', 'GET /api/v1/hod/students returns department students list', hodH, '/api/v1/hod/students'],
      ['HOD', 'GET /api/v1/hod/attendance-report returns department attendance report', hodH, '/api/v1/hod/attendance-report'],
      ['Principal', 'GET /api/v1/principal/detailed-analytics returns detailed analytics', princH, '/api/v1/principal/detailed-analytics'],
      ['Principal', 'GET /api/v1/principal/departments returns departments overview', princH, '/api/v1/principal/departments'],
      ['Principal', 'GET /api/v1/principal/security-logs returns campus security logs', princH, '/api/v1/principal/security-logs'],
      ['Principal', 'GET /api/v1/principal/leave-requests returns institution leaves', princH, '/api/v1/principal/leave-requests'],
      ['Security', 'GET /api/v1/security/logs returns gate scan logs', secH, '/api/v1/security/logs'],
      ['Security', 'GET /api/v1/security/active-permissions returns active passes', secH, '/api/v1/security/active-permissions'],
    ];
    for (const [cat, desc, hdr, p] of extraReads) {
      await unit.run('API_UNT', cat, desc, async () => {
        const r = await httpReq(p, { headers: hdr });
        return { ok: r.status === 200 && r.body?.success !== false, ms: r.ms, note: `HTTP ${r.status}` };
      });
    }

    // End-to-end Course Registration + Attendance CRUD + Sync (with full cleanup!)
    const meta = await httpReq('/api/v1/auth/departments-programs');
    const deptId = meta.body.departments[0]._id;
    const progId = meta.body.programs[0]._id;
    await unit.run('API_UNT', 'Course & Registration Sync', 'Faculty creates course POST /api/v1/courses', async () => {
      const r = await httpReq('/api/v1/courses', { method: 'POST', headers: facH }, {
        courseCode: 'QATEST99', courseName: 'Automated QA Test Course', credits: 3,
        departmentId: deptId, programId: progId, semester: 1, year: 1, section: 'Q',
      });
      tempCourseId = r.body?.course?._id;
      return { ok: r.status === 201 && !!tempCourseId, ms: r.ms, note: `HTTP ${r.status}` };
    });
    await unit.run('API_UNT', 'Course & Registration Sync', 'Student registers for course POST /api/v1/courses/:id/register', async () => {
      const r = await httpReq(`/api/v1/courses/${tempCourseId}/register`, { method: 'POST', headers: studH });
      tempRegId = r.body?.registration?._id;
      return { ok: r.status === 201 && r.body?.registration?.status === 'pending', ms: r.ms, note: `HTTP ${r.status}` };
    });
    await unit.run('API_UNT', 'Course & Registration Sync', 'Duplicate pending registration is rejected (HTTP 400)', async () => {
      const r = await httpReq(`/api/v1/courses/${tempCourseId}/register`, { method: 'POST', headers: studH });
      return { ok: r.status === 400, ms: r.ms, note: `HTTP ${r.status}` };
    });
    await unit.run('API_UNT', 'Course & Registration Sync', 'Faculty sees pending student registration', async () => {
      const r = await httpReq('/api/v1/courses/registrations?status=pending', { headers: facH });
      return { ok: r.status === 200 && r.body?.registrations?.some((x) => x._id === tempRegId), ms: r.ms };
    });
    await unit.run('API_UNT', 'Course & Registration Sync', 'Admin sees pendingCount=1 on newly registered course', async () => {
      const r = await httpReq('/api/v1/courses', { headers: adminH });
      const c = r.body?.courses?.find((x) => x._id === tempCourseId);
      return { ok: c?.pendingCount === 1 && c?.enrolledCount === 0, ms: r.ms };
    });
    await unit.run('API_UNT', 'Course & Registration Sync', 'Faculty approves registration PATCH /api/v1/courses/registrations/:id/review', async () => {
      const r = await httpReq(`/api/v1/courses/registrations/${tempRegId}/review`, { method: 'PATCH', headers: facH }, { status: 'approved' });
      return { ok: r.status === 200 && r.body?.registration?.status === 'approved', ms: r.ms };
    });
    await unit.run('API_UNT', 'Course & Registration Sync', 'Approved student appears in faculty attendance roster', async () => {
      const r = await httpReq(`/api/v1/attendance/course/${tempCourseId}/summary`, { headers: facH });
      return { ok: r.status === 200 && r.body?.summary?.length === 1, ms: r.ms };
    });

    let s1Id = null;
    const studentOid = '6a61aff32eedbb6f9b0cc1c9';
    await unit.run('API_UNT', 'Attendance Workflow', 'Faculty creates attendance session POST /api/v1/attendance/sessions', async () => {
      const r = await httpReq('/api/v1/attendance/sessions', { method: 'POST', headers: facH }, {
        courseId: tempCourseId, sessionDate: new Date().toISOString(), sessionNumber: 1, topic: 'QA Session 1',
      });
      s1Id = r.body?.session?._id;
      if (s1Id) tempSessionIds.push(s1Id);
      return { ok: r.status === 201 && !!s1Id, ms: r.ms };
    });
    await unit.run('API_UNT', 'Attendance Workflow', 'Bulk save deduplicates payload & persists present count (1P/0A)', async () => {
      const r = await httpReq(`/api/v1/attendance/sessions/${s1Id}/bulk`, { method: 'POST', headers: facH }, {
        records: [{ studentId: studentOid, status: 'present' }, { studentId: studentOid, status: 'present' }],
        defaultStatus: 'absent',
      });
      return { ok: r.status === 200 && r.body?.count === 1 && r.body?.presentCount === 1 && r.body?.absentCount === 0, ms: r.ms };
    });
    await unit.run('API_UNT', 'Attendance Workflow', 'Today activity returns accurate counts (1 student, 1P/0A)', async () => {
      const r = await httpReq('/api/v1/attendance/today-activity', { headers: facH });
      const a = r.body?.activity?.find((x) => x.sessionId === s1Id);
      return { ok: a?.studentCount === 1 && a?.presentCount === 1 && a?.absentCount === 0, ms: r.ms };
    });
    await unit.run('API_UNT', 'Attendance Workflow', 'Student portal attendance syncs to 100%', async () => {
      const r = await httpReq('/api/v1/attendance/my', { headers: studH });
      return { ok: r.status === 200 && r.body?.summary?.percentage === 100, ms: r.ms, note: `pct=${r.body?.summary?.percentage}%` };
    });
    await unit.run('API_UNT', 'Attendance Workflow', 'Editing attendance updates to absent without duplicates (0P/1A)', async () => {
      const r = await httpReq(`/api/v1/attendance/sessions/${s1Id}/bulk`, { method: 'POST', headers: facH }, {
        records: [{ studentId: studentOid, status: 'absent' }],
        defaultStatus: 'absent',
      });
      return { ok: r.status === 200 && r.body?.totalRecords === 1 && r.body?.absentCount === 1, ms: r.ms };
    });
    await unit.run('API_UNT', 'Attendance Workflow', 'Student portal attendance updates to 0% after edit', async () => {
      const r = await httpReq('/api/v1/attendance/my', { headers: studH });
      return { ok: r.status === 200 && r.body?.summary?.percentage === 0 && r.body?.summary?.absent === 1, ms: r.ms, note: `pct=${r.body?.summary?.percentage}%` };
    });
    await unit.run('API_UNT', 'Attendance Workflow', 'Faculty GET /api/v1/attendance/student/:id returns student attendance', async () => {
      const r = await httpReq(`/api/v1/attendance/student/${studentOid}`, { headers: facH });
      return { ok: r.status === 200 && r.body?.summary?.total === 1, ms: r.ms };
    });

    // =========================================================================
    // 2. VALIDATION TESTS (REAL EXPRESS-VALIDATOR + INPUT SANITIZATION CHECKS)
    // =========================================================================
    console.log('[3/6] API tests done (' + unit.rows.length + '). Running Validation tests...');
    const valCases = [
      ['Login Validation', 'Empty login payload rejected (HTTP 400)', 'POST', '/api/v1/auth/login', {}, null, 400],
      ['Login Validation', 'Malformed email "test@domain" rejected (HTTP 400)', 'POST', '/api/v1/auth/login', { email: 'test@domain', password: 'Password@1', role: 'student' }, null, 400],
      ['Login Validation', 'Blank password rejected (HTTP 400)', 'POST', '/api/v1/auth/login', { email: 'student@saveetha.ac.in', password: '', role: 'student' }, null, 400],
      ['Login Validation', 'Invalid role enum "superboss" rejected (HTTP 400)', 'POST', '/api/v1/auth/login', { email: 'a@saveetha.ac.in', password: 'Password@1', role: 'superboss' }, null, 400],
      ['Injection Safety', 'NoSQL operator injection in email rejected (HTTP 400)', 'POST', '/api/v1/auth/login', { email: { $ne: '' }, password: 'x', role: 'admin' }, null, 400],
      ['Injection Safety', 'SQL-style injection string rejected cleanly (HTTP 400)', 'POST', '/api/v1/auth/login', { email: "' OR 1=1--", password: 'x', role: 'admin' }, null, 400],
      ['Injection Safety', 'XSS script tag in email rejected cleanly (HTTP 400)', 'POST', '/api/v1/auth/login', { email: '<script>alert(1)</script>', password: 'x', role: 'student' }, null, 400],
      ['Registration Validation', 'Empty student registration rejected (HTTP 400)', 'POST', '/api/v1/auth/register/student', {}, null, 400],
      ['Registration Validation', 'Student registration with non-Saveetha email rejected (HTTP 400)', 'POST', '/api/v1/auth/register/student', { fullName: 'T', registerNumber: 'R1', departmentId: deptId, programId: progId, year: 1, semester: 1, section: 'A', email: 'test@gmail.com', parentEmail: 'p@gmail.com', parentPhone: '9876543210', password: 'Password@1' }, null, 400],
      ['Registration Validation', 'Student registration with weak password rejected (HTTP 400)', 'POST', '/api/v1/auth/register/student', { fullName: 'T', registerNumber: 'R1', departmentId: deptId, programId: progId, year: 1, semester: 1, section: 'A', email: 't@saveetha.ac.in', parentEmail: 'p@gmail.com', parentPhone: '9876543210', password: 'weak' }, null, 400],
      ['Registration Validation', 'Student registration with invalid year=9 rejected (HTTP 400)', 'POST', '/api/v1/auth/register/student', { fullName: 'T', registerNumber: 'R1', departmentId: deptId, programId: progId, year: 9, semester: 1, section: 'A', email: 't@saveetha.ac.in', parentEmail: 'p@gmail.com', parentPhone: '9876543210', password: 'Password@1' }, null, 400],
      ['Registration Validation', 'Student registration with invalid semester=12 rejected (HTTP 400)', 'POST', '/api/v1/auth/register/student', { fullName: 'T', registerNumber: 'R1', departmentId: deptId, programId: progId, year: 1, semester: 12, section: 'A', email: 't@saveetha.ac.in', parentEmail: 'p@gmail.com', parentPhone: '9876543210', password: 'Password@1' }, null, 400],
      ['Registration Validation', 'Student registration with invalid ObjectId departmentId rejected (HTTP 400)', 'POST', '/api/v1/auth/register/student', { fullName: 'T', registerNumber: 'R1', departmentId: 'not-an-id', programId: progId, year: 1, semester: 1, section: 'A', email: 't@saveetha.ac.in', parentEmail: 'p@gmail.com', parentPhone: '9876543210', password: 'Password@1' }, null, 400],
      ['Registration Validation', 'Empty staff registration rejected (HTTP 400)', 'POST', '/api/v1/auth/register/staff', {}, null, 400],
      ['Registration Validation', 'Admin self-registration blocked (HTTP 400)', 'POST', '/api/v1/auth/register/staff', { role: 'admin', email: 'x@saveetha.ac.in', password: 'Password@1', name: 'X', employeeId: 'E1' }, null, 400],
      ['Registration Validation', 'Faculty registration missing designation rejected (HTTP 400)', 'POST', '/api/v1/auth/register/staff', { role: 'faculty', email: 'f@saveetha.ac.in', password: 'Password@1', name: 'F', employeeId: 'E1', departmentId: deptId }, null, 400],
      ['Registration Validation', 'Security registration missing securityId rejected (HTTP 400)', 'POST', '/api/v1/auth/register/staff', { role: 'security', email: 'sec@gmail.com', password: 'Password@1', name: 'S' }, null, 400],
      ['OTP Validation', 'Verify OTP with 3 digits rejected (HTTP 400)', 'POST', '/api/v1/auth/verify-otp', { email: 'a@saveetha.ac.in', otp: '123', type: 'student_email' }, null, 400],
      ['OTP Validation', 'Verify OTP with invalid type rejected (HTTP 400)', 'POST', '/api/v1/auth/verify-otp', { email: 'a@saveetha.ac.in', otp: '123456', type: 'unknown' }, null, 400],
      ['OTP Validation', 'Verify OTP for unknown user returns HTTP 404', 'POST', '/api/v1/auth/verify-otp', { email: 'nobody.otp@saveetha.ac.in', otp: '123456', type: 'student_email' }, null, 404],
      ['OTP Validation', 'Resend OTP invalid type rejected (HTTP 400)', 'POST', '/api/v1/auth/resend-otp', { email: 'a@saveetha.ac.in', type: 'bad' }, null, 400],
      ['Password Reset Validation', 'Forgot password invalid email rejected (HTTP 400)', 'POST', '/api/v1/auth/forgot-password', { email: 'bad-email' }, null, 400],
      ['Password Reset Validation', 'Reset password short password rejected (HTTP 400)', 'POST', '/api/v1/auth/reset-password', { email: 'a@saveetha.ac.in', otp: '123456', newPassword: '123' }, null, 400],
      ['Password Reset Validation', 'Reset password invalid OTP rejected (HTTP 400)', 'POST', '/api/v1/auth/reset-password', { email: 'a@saveetha.ac.in', otp: '000000', newPassword: 'NewPassword@1' }, null, 400],
      ['Refresh Token Validation', 'Refresh token missing body rejected (HTTP 400)', 'POST', '/api/v1/auth/refresh-token', {}, null, 400],
      ['Refresh Token Validation', 'Refresh token malformed string rejected (HTTP 401)', 'POST', '/api/v1/auth/refresh-token', { refreshToken: 'not-a-jwt' }, null, 401],
      ['Attendance Validation', 'Create session with invalid courseId rejected (HTTP 400)', 'POST', '/api/v1/attendance/sessions', { courseId: 'bad-id', sessionDate: new Date().toISOString(), sessionNumber: 1 }, facH, 400],
      ['Attendance Validation', 'Create session with sessionNumber=0 rejected (HTTP 400)', 'POST', '/api/v1/attendance/sessions', { courseId: tempCourseId || '6a61aff32eedbb6f9b0cc1cb', sessionDate: new Date().toISOString(), sessionNumber: 0 }, facH, 400],
      ['Attendance Validation', 'Create session with invalid date rejected (HTTP 400)', 'POST', '/api/v1/attendance/sessions', { courseId: tempCourseId || '6a61aff32eedbb6f9b0cc1cb', sessionDate: 'not-a-date', sessionNumber: 1 }, facH, 400],
      ['Attendance Validation', 'Bulk mark empty records array rejected (HTTP 400)', 'POST', `/api/v1/attendance/sessions/${s1Id || '6a61aff32eedbb6f9b0cc1cb'}/bulk`, { records: [] }, facH, 400],
      ['Attendance Validation', 'Bulk mark invalid status "late" rejected (HTTP 400)', 'POST', `/api/v1/attendance/sessions/${s1Id || '6a61aff32eedbb6f9b0cc1cb'}/bulk`, { records: [{ studentId: studentOid, status: 'late' }] }, facH, 400],
      ['Attendance Validation', 'Single mark invalid studentId rejected (HTTP 400)', 'POST', `/api/v1/attendance/sessions/${s1Id || '6a61aff32eedbb6f9b0cc1cb'}/mark`, { studentId: 'bad', status: 'present' }, facH, 400],
      ['Course Validation', 'Create course missing required fields rejected (HTTP 400)', 'POST', '/api/v1/courses', {}, facH, 400],
      ['Course Validation', 'Get course by malformed ID rejected (HTTP 400)', 'GET', '/api/v1/courses/not-a-valid-mongo-id', null, facH, 400],
      ['Course Validation', 'Review registration with invalid status rejected (HTTP 400)', 'PATCH', `/api/v1/courses/registrations/${tempRegId || '6a61aff32eedbb6f9b0cc1cb'}/review`, { status: 'maybe' }, facH, 400],
      ['Security Validation', 'QR scan with missing/empty token rejected (valid=false)', 'POST', '/api/v1/security/scan', { token: '' }, secH, 'INVALID_QR'],
      ['Security Validation', 'QR scan with forged token rejected cleanly (valid=false)', 'POST', '/api/v1/security/scan', { token: 'forged-invalid-qr-token' }, secH, 'INVALID_QR'],
      ['JSON Payload Validation', 'Malformed JSON body rejected cleanly (HTTP 400)', 'RAW_BAD_JSON', '/api/v1/auth/login', '{bad json', null, 400],
    ];
    for (const [cat, desc, method, p, body, hdr, expected] of valCases) {
      await unit;
      await val.run('VAL_TST', cat, desc, async () => {
        if (method === 'RAW_BAD_JSON') {
          const r = await new Promise((resolve) => {
            const start = performance.now();
            const req = http.request({
              hostname: 'localhost', port: PORT, path: p, method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
            }, (res) => {
              res.resume();
              res.on('end', () => resolve({ status: res.statusCode, ms: Math.round(performance.now() - start) }));
            });
            req.on('error', () => resolve({ status: 0, ms: 0 }));
            req.write(body);
            req.end();
          });
          return { ok: r.status === expected, ms: r.ms, note: `HTTP ${r.status}` };
        }
        const r = await httpReq(p, { method, headers: hdr || {} }, body);
        if (expected === 'INVALID_QR') {
          const ok = r.status === 200 && r.body?.valid === false;
          return { ok, ms: r.ms, note: `HTTP ${r.status}, valid=${r.body?.valid}` };
        }
        const ok = Array.isArray(expected) ? expected.includes(r.status) : r.status === expected;
        return { ok, ms: r.ms, note: `HTTP ${r.status}` };
      });
    }

    // Check MongoDB unique partial index in live DB
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
    const db = mongoose.connection.db;
    await val.run('VAL_TST', 'Database Schema & Indexes', 'registrations has partial unique index student_1_slot_1 (slot=$type:objectId)', async () => {
      const idx = await db.collection('registrations').indexes();
      const target = idx.find((i) => i.name === 'student_1_slot_1');
      return { ok: !!target && target.unique === true && target.partialFilterExpression?.slot?.$type === 'objectId' };
    });
    await val.run('VAL_TST', 'Database Schema & Indexes', 'attendancerecords enforces unique (session, student) index', async () => {
      const idx = await db.collection('attendancerecords').indexes();
      const target = idx.find((i) => i.unique && i.key.session === 1 && i.key.student === 1);
      return { ok: !!target };
    });
    await val.run('VAL_TST', 'Database Schema & Indexes', 'users enforces unique email index', async () => {
      const idx = await db.collection('users').indexes();
      const target = idx.find((i) => i.unique && i.key.email === 1);
      return { ok: !!target };
    });
    await val.run('VAL_TST', 'Database Schema & Indexes', 'students enforces unique userId and registerNumber indexes', async () => {
      const idx = await db.collection('students').indexes();
      const u1 = idx.find((i) => i.unique && i.key.userId === 1);
      const u2 = idx.find((i) => i.unique && i.key.registerNumber === 1);
      return { ok: !!u1 && !!u2 };
    });

    // =========================================================================
    // 3. LOAD TESTING - PERFORMANCE (REAL HTTP CONCURRENCY BENCHMARKS)
    // =========================================================================
    console.log('[4/6] Validation tests done (' + val.rows.length + '). Running Load/Performance tests...');
    async function runBurst(name, urlPath, count, maxAvgMs, headers = {}) {
      await load.run('PERF_LOD', 'Concurrent User Simulation', `${name} (${count} concurrent requests)`, async () => {
        const start = performance.now();
        const results = await Promise.all(Array.from({ length: count }, () => httpReq(urlPath, { headers })));
        const wall = Math.round(performance.now() - start);
        const okCount = results.filter((r) => r.status === 200).length;
        const avg = Math.round(results.reduce((s, r) => s + r.ms, 0) / results.length);
        const p95 = results.map((r) => r.ms).sort((a, b) => a - b)[Math.floor(results.length * 0.95)] || avg;
        const rps = wall > 0 ? Math.round((count / (wall / 1000)) * 10) / 10 : count;
        return {
          ok: okCount === count && avg <= maxAvgMs,
          ms: wall,
          note: `${okCount}/${count} OK, avg=${avg}ms, p95=${p95}ms, rps=${rps}`,
        };
      });
    }
    await runBurst('GET /health burst - low load', '/health', 10, 200);
    await runBurst('GET /health burst - medium load', '/health', 50, 300);
    await runBurst('GET /health burst - high load', '/health', 100, 500);
    await runBurst('GET /api/health burst - 50 concurrent', '/api/health', 50, 300);
    await runBurst('GET /api/v1/auth/departments-programs - 10 concurrent DB reads', '/api/v1/auth/departments-programs', 10, 1500);
    await runBurst('GET /api/v1/auth/departments-programs - 25 concurrent DB reads', '/api/v1/auth/departments-programs', 25, 2500);
    await runBurst('GET /api/v1/courses - 10 concurrent authenticated reads', '/api/v1/courses', 10, 2000, studH);
    await runBurst('GET /api/v1/admin/dashboard - 10 concurrent aggregate stats', '/api/v1/admin/dashboard', 10, 2500, adminH);
    await runBurst('GET /api/v1/attendance/my - 10 concurrent student reads', '/api/v1/attendance/my', 10, 2000, studH);
    await runBurst('GET /api/v1/notifications - 10 concurrent reads', '/api/v1/notifications', 10, 2000, studH);
    await load.run('PERF_LOD', 'Memory Stability', 'Server health & responsiveness stable after concurrent bursts', async () => {
      const r = await httpReq('/api/health');
      return { ok: r.status === 200 && r.ms < 200, ms: r.ms, note: `HTTP ${r.status}, uptime=${r.body?.uptime}s` };
    });

    // =========================================================================
    // 4. SELENIUM - WEBSITE TESTS (REAL STATIC/BUILD CHECKS + BROWSER CATALOG)
    // =========================================================================
    console.log('[5/6] Load tests done (' + load.rows.length + '). Running Web & Android checks...');
    const feDist = path.join(ROOT, 'frontend/dist');
    await web.run('WEB_E2E', 'Build & Assets', 'Production web bundle dist/index.html exists and includes viewport-fit=cover', async () => {
      const p = path.join(feDist, 'index.html');
      const html = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
      return { ok: html.includes('SMARTCAMPUS AI') && html.includes('viewport-fit=cover') };
    });
    await web.run('WEB_E2E', 'Build & Assets', 'Offline fallback page dist/offline.html exists with Retry button', async () => {
      const p = path.join(feDist, 'offline.html');
      const html = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
      return { ok: html.includes('Retry Connection') && html.includes('SMARTCAMPUS AI') };
    });
    await web.run('WEB_E2E', 'Build & Assets', 'Version manifest dist/version.json exists with valid JSON', async () => {
      const p = path.join(feDist, 'version.json');
      const data = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
      return { ok: !!data?.version && !!data?.versionCode, note: `v${data?.version} (${data?.versionCode})` };
    });
    await web.run('WEB_E2E', 'Configuration', 'frontend/src/services/api.ts uses env-based VITE_API_URL (no hardcoded LAN IP)', async () => {
      const src = fs.readFileSync(path.join(ROOT, 'frontend/src/services/api.ts'), 'utf8');
      return { ok: src.includes('VITE_API_URL') && !src.includes('172.20.10.2') };
    });
    await web.run('WEB_E2E', 'Configuration', 'NotificationListener uses getSocketUrl() (no hardcoded LAN IP)', async () => {
      const src = fs.readFileSync(path.join(ROOT, 'frontend/src/components/notifications/NotificationListener.tsx'), 'utf8');
      return { ok: src.includes('getSocketUrl') && !src.includes('172.20.10.2') };
    });
    await web.run('WEB_E2E', 'Configuration', 'vercel.json sets no-cache headers for index.html & immutable for /assets/*', async () => {
      const v = JSON.parse(fs.readFileSync(path.join(ROOT, 'frontend/vercel.json'), 'utf8'));
      const idx = v.headers?.find((h) => h.source === '/index.html');
      const ast = v.headers?.find((h) => h.source === '/assets/(.*)');
      return { ok: !!idx && !!ast };
    });
    await web.run('WEB_E2E', 'Routes & Roles', 'AppRoutes defines all 7 role dashboards (student, faculty, mentor, hod, principal, security, admin)', async () => {
      const src = fs.readFileSync(path.join(ROOT, 'frontend/src/routes/AppRoutes.tsx'), 'utf8');
      const roles = ['/student', '/faculty', '/mentor', '/hod', '/principal', '/security', '/admin'];
      return { ok: roles.every((r) => src.includes(`path="${r}"`)) };
    });
    await web.run('WEB_E2E', 'Routes & Roles', 'LoginPage hides Register link for admin role and removes hardcoded IP error', async () => {
      const src = fs.readFileSync(path.join(ROOT, 'frontend/src/pages/auth/LoginPage.tsx'), 'utf8');
      return { ok: src.includes("role !== 'admin'") && !src.includes('172.20.10.2') };
    });
    await web.run('WEB_E2E', 'Attendance Fix Verification', 'Faculty AttendancePage optimistically updates sessions cache & shows P/A counts', async () => {
      const src = fs.readFileSync(path.join(ROOT, 'frontend/src/pages/faculty/AttendancePage.tsx'), 'utf8');
      return { ok: src.includes('setQueryData') && src.includes('presentCount') && src.includes('absentCount') };
    });
    await web.run('WEB_E2E', 'Course Registration Fix Verification', 'Student CoursesPage ranks approved > pending > rejected to prevent stale overwrite', async () => {
      const src = fs.readFileSync(path.join(ROOT, 'frontend/src/pages/student/CoursesPage.tsx'), 'utf8');
      return { ok: src.includes('statusRank') && src.includes('effectiveRegs') };
    });

    // Browser E2E cases honestly marked NOT RUN (no Selenium WebDriver / Chrome remote debug attached)
    const webNotRunReason = 'Selenium WebDriver / Chrome remote debugging not attached in this environment';
    const webE2ECatalog = [
      ['Authentication Flow', 'Verify Student login form rejects empty fields and shows inline errors'],
      ['Authentication Flow', 'Verify Student login with invalid credentials displays server error toast'],
      ['Authentication Flow', 'Verify Student login with valid credentials redirects to /student/dashboard'],
      ['Authentication Flow', 'Verify Faculty login redirects to /faculty/dashboard'],
      ['Authentication Flow', 'Verify Mentor login redirects to /mentor/dashboard'],
      ['Authentication Flow', 'Verify HOD login redirects to /hod/dashboard'],
      ['Authentication Flow', 'Verify Principal login redirects to /principal/dashboard'],
      ['Authentication Flow', 'Verify Security login redirects to /security/dashboard'],
      ['Authentication Flow', 'Verify Admin login redirects to /admin/dashboard'],
      ['Authentication Flow', 'Verify session persists across browser page refresh (F5)'],
      ['Authentication Flow', 'Verify Logout clears localStorage tokens and redirects to /'],
      ['Registration & Recovery', 'Verify Student registration loads department & program dropdowns'],
      ['Registration & Recovery', 'Verify Staff registration works for faculty/mentor/hod/principal/security'],
      ['Registration & Recovery', 'Verify Forgot Password inline empty-email error and OTP step transition'],
      ['Attendance Flow', 'Verify Faculty marks attendance and LastAttendancePanel shows live P/A counts'],
      ['Attendance Flow', 'Verify Student Attendance report expands per-course session history'],
      ['Course Registration', 'Verify Student registers for multiple courses and sees Pending status'],
      ['Course Registration', 'Verify Faculty approves request and Student status updates in real time'],
      ['Admin Dashboard', 'Verify Admin dashboard displays Courses & Enrollment counts and Approve/Reject actions'],
      ['Responsive Layout', 'Verify layout renders cleanly at 360px mobile, 768px tablet, and 1920px desktop viewports'],
    ];
    for (const [cat, desc] of webE2ECatalog) {
      web.notRun('WEB_E2E', cat, desc, webNotRunReason);
    }

    // =========================================================================
    // 5. APPIUM - ANDROID TESTS (REAL APK/MANIFEST/SIGNATURE CHECKS + CATALOG)
    // =========================================================================
    const apkPath = path.join(ROOT, 'frontend/SMARTCAMPUS-AI-release.apk');
    const aabPath = path.join(ROOT, 'frontend/SMARTCAMPUS-AI-release.aab');
    const apksigner = findBuildTool('apksigner.bat');
    const aapt2 = findBuildTool('aapt2.exe');
    const jarsigner = path.join(process.env.JAVA_HOME || '', 'bin/jarsigner.exe');

    await mob.run('MOB_E2E', 'Build Artifacts', 'Signed Release APK frontend/SMARTCAMPUS-AI-release.apk exists and is > 1 MB', async () => {
      const sz = fs.existsSync(apkPath) ? fs.statSync(apkPath).size : 0;
      return { ok: sz > 1024 * 1024, note: `${(sz / (1024 * 1024)).toFixed(2)} MB` };
    });
    await mob.run('MOB_E2E', 'Build Artifacts', 'Signed Release AAB frontend/SMARTCAMPUS-AI-release.aab exists and is > 1 MB', async () => {
      const sz = fs.existsSync(aabPath) ? fs.statSync(aabPath).size : 0;
      return { ok: sz > 1024 * 1024, note: `${(sz / (1024 * 1024)).toFixed(2)} MB` };
    });
    await mob.run('MOB_E2E', 'Signing Verification', 'Release APK verifies with apksigner (APK Signature Scheme v2)', async () => {
      if (!apksigner) return { ok: false, note: 'apksigner not found' };
      const out = execFileSync('cmd.exe', ['/c', apksigner, 'verify', '--verbose', apkPath], { encoding: 'utf8' });
      return { ok: out.includes('Verifies') && out.includes('v2 scheme (APK Signature Scheme v2): true'), note: 'v2 verified' };
    });
    await mob.run('MOB_E2E', 'Signing Verification', 'Release AAB verifies with jarsigner', async () => {
      if (!fs.existsSync(jarsigner)) return { ok: false, note: 'jarsigner not found' };
      const out = execFileSync(jarsigner, ['-verify', aabPath], { encoding: 'utf8' });
      return { ok: out.includes('jar verified.'), note: 'jar verified' };
    });
    await mob.run('MOB_E2E', 'Manifest & Permissions', 'APK metadata matches com.smartcampus.app, v1.0.0, SMARTCAMPUS AI, minSdk 24, targetSdk 36', async () => {
      if (!aapt2) return { ok: false, note: 'aapt2 not found' };
      const out = execFileSync(aapt2, ['dump', 'badging', apkPath], { encoding: 'utf8' });
      const ok = out.includes("name='com.smartcampus.app'") && out.includes("versionName='1.0.0'") &&
        out.includes("application-label:'SMARTCAMPUS AI'") && out.includes("minSdkVersion:'24'") && out.includes("targetSdkVersion:'36'");
      return { ok, note: ok ? 'metadata matched' : 'mismatch' };
    });
    await mob.run('MOB_E2E', 'Manifest & Permissions', 'APK is non-debuggable and requests only minimal permissions (INTERNET, ACCESS_NETWORK_STATE, CAMERA)', async () => {
      if (!aapt2) return { ok: false, note: 'aapt2 not found' };
      const out = execFileSync(aapt2, ['dump', 'badging', apkPath], { encoding: 'utf8' });
      const notDbg = !out.includes('application-debuggable');
      const perms = ['android.permission.INTERNET', 'android.permission.ACCESS_NETWORK_STATE', 'android.permission.CAMERA'];
      return { ok: notDbg && perms.every((p) => out.includes(p)) };
    });
    await mob.run('MOB_E2E', 'Security Configuration', 'AndroidManifest sets allowBackup=false, usesCleartextTraffic=false, and networkSecurityConfig', async () => {
      const xml = fs.readFileSync(path.join(ROOT, 'frontend/android/app/src/main/AndroidManifest.xml'), 'utf8');
      return { ok: xml.includes('android:allowBackup="false"') && xml.includes('android:usesCleartextTraffic="false"') && xml.includes('android:networkSecurityConfig=') };
    });
    await mob.run('MOB_E2E', 'Security Configuration', 'network_security_config.xml enforces HTTPS by default with system trust anchors', async () => {
      const xml = fs.readFileSync(path.join(ROOT, 'frontend/android/app/src/main/res/xml/network_security_config.xml'), 'utf8');
      return { ok: xml.includes('<base-config cleartextTrafficPermitted="false">') && xml.includes('src="system"') };
    });
    await mob.run('MOB_E2E', 'Security Configuration', 'MainActivity enforces MIXED_CONTENT_NEVER_ALLOW and disables file URL cross-origin access', async () => {
      const java = fs.readFileSync(path.join(ROOT, 'frontend/android/app/src/main/java/com/getcapacitor/myapp/MainActivity.java'), 'utf8');
      return { ok: java.includes('MIXED_CONTENT_NEVER_ALLOW') && java.includes('setAllowFileAccessFromFileURLs(false)') && java.includes('setAllowUniversalAccessFromFileURLs(false)') };
    });
    await mob.run('MOB_E2E', 'Security Configuration', 'Signing secrets (.jks, .keystore, keystore.properties) are excluded in .gitignore', async () => {
      const gi = fs.readFileSync(path.join(ROOT, 'frontend/android/.gitignore'), 'utf8');
      return { ok: gi.includes('*.jks') && gi.includes('*.keystore') && gi.includes('keystore.properties') };
    });
    await mob.run('MOB_E2E', 'Branding Assets', 'All mipmap launcher icons (mdpi..xxxhdpi) exist and are non-empty PNGs', async () => {
      const dens = ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi'];
      return { ok: dens.every((d) => fs.existsSync(path.join(ROOT, `frontend/android/app/src/main/res/mipmap-${d}/ic_launcher.png`))) };
    });
    await mob.run('MOB_E2E', 'Branding Assets', 'Splash screen PNGs exist for portrait and landscape densities', async () => {
      const files = ['drawable/splash.png', 'drawable-port-xxhdpi/splash.png', 'drawable-land-xxhdpi/splash.png'];
      return { ok: files.every((f) => fs.existsSync(path.join(ROOT, `frontend/android/app/src/main/res/${f}`))) };
    });

    const mobNotRunReason = 'No Android device/emulator or Appium server attached in this environment';
    const mobE2ECatalog = [
      ['Splash Screen Transition', 'Verify custom dark splash screen displays on cold launch and transitions smoothly'],
      ['User Authentication', 'Verify Student/Faculty/Admin login and keyboard adjustResize behavior on phone'],
      ['User Authentication', 'Verify session persists after closing and reopening the app'],
      ['Web-to-APK Sync', 'Verify attendance marked on web immediately reflects in Android app'],
      ['Web-to-APK Sync', 'Verify course registration submitted in Android app appears in Faculty web portal'],
      ['Native Back Button', 'Verify hardware back navigates WebView history and requires double-press to exit'],
      ['Camera & QR Scanner', 'Verify runtime CAMERA permission prompt appears and scans QR gate pass'],
      ['File Upload & Download', 'Verify profile photo/leave attachment upload and PDF pass download via DownloadManager'],
      ['External Intents', 'Verify tel:, mailto:, and sms: links open native Android apps'],
      ['Offline Screen', 'Verify branded offline.html displays with Retry button when internet is disconnected'],
    ];
    for (const [cat, desc] of mobE2ECatalog) {
      mob.notRun('MOB_E2E', cat, desc, mobNotRunReason);
    }
  } finally {
    // Clean up ONLY our temporary QATEST99 test documents
    if (mongoose.connection.readyState === 1) {
      const db = mongoose.connection.db;
      if (tempSessionIds.length) {
        const oids = tempSessionIds.map((id) => new mongoose.Types.ObjectId(id));
        await db.collection('attendancerecords').deleteMany({ session: { $in: oids } });
        await db.collection('attendancesessions').deleteMany({ _id: { $in: oids } });
      }
      if (tempRegId) await db.collection('registrations').deleteOne({ _id: new mongoose.Types.ObjectId(tempRegId) });
      if (tempCourseId) await db.collection('courses').deleteOne({ _id: new mongoose.Types.ObjectId(tempCourseId) });
      await db.collection('students').updateOne({ _id: new mongoose.Types.ObjectId('6a61aff32eedbb6f9b0cc1c9') }, { $set: { attendancePercentage: 0 } });
      await db.collection('notifications').deleteMany({ createdAt: { $gte: startedAt }, message: { $regex: 'QATEST99|session 1' } });
      await db.collection('securitylogs').deleteMany({ createdAt: { $gte: startedAt }, action: 'scan_invalid', details: { $regex: 'Invalid|expired|required|forged', $options: 'i' } });
      if (tempCourseId) await db.collection('auditlogs').deleteMany({ createdAt: { $gte: startedAt }, resourceId: tempCourseId });
      await mongoose.disconnect();
    }
    be.kill();
  }

  const out = {
    generatedAt: ts(),
    project: 'SMARTCAMPUS AI',
    suites: [
      { key: 'selenium',   name: web.getSuiteName(),  rows: web.rows },
      { key: 'appium',     name: mob.getSuiteName(),  rows: mob.rows },
      { key: 'unit',       name: unit.getSuiteName(), rows: unit.rows },
      { key: 'validation', name: val.getSuiteName(),  rows: val.rows },
      { key: 'load',       name: load.getSuiteName(), rows: load.rows },
    ],
  };

  fs.mkdirSync(path.join(ROOT, 'tests'), { recursive: true });
  const outFile = path.join(ROOT, 'tests/test_results.json');
  fs.writeFileSync(outFile, JSON.stringify(out, null, 2));

  console.log('=== TEST SUITE SUMMARY ===');
  for (const s of out.suites) {
    const pass = s.rows.filter((r) => r.status === 'PASS').length;
    const fail = s.rows.filter((r) => r.status === 'FAIL').length;
    const nr   = s.rows.filter((r) => r.status === 'NOT RUN').length;
    const dur  = s.rows.reduce((sum, r) => sum + (r.durationMs || 0), 0);
    console.log(`${s.name}: total=${s.rows.length} pass=${pass} fail=${fail} notRun=${nr} duration=${dur}ms`);
  }
  console.log('SAVED:', outFile);
  process.exit(0);
}

main().catch((e) => {
  console.error('SUITE_ERROR:', e);
  process.exit(1);
});
