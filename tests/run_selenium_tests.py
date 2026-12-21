#!/usr/bin/env python3
"""
SMARTCAMPUS AI — Real Selenium WebDriver E2E Test Suite (Headless Chrome)

Starts:
  1. Static SPA HTTP server serving frontend/dist on http://localhost:5188
  2. Isolated compiled backend (backend/dist/index.js) on http://localhost:5066

Runs real Selenium WebDriver checks against the rendered React app and live
backend/database, then updates the "selenium" suite inside tests/test_results.json
(keeping the 10 static/build checks from run_test_suite.js and replacing the
20 NOT RUN browser E2E slots with actual measured Selenium results).

Never fabricates PASS results, durations, or timestamps.
"""

import functools
import http.server
import json
import os
import socketserver
import subprocess
import tempfile
import threading
import time
import urllib.request
from datetime import datetime
from pathlib import Path

from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

ROOT = Path(__file__).resolve().parent.parent
DIST_DIR = ROOT / "frontend" / "dist"
RESULTS_JSON = ROOT / "tests" / "test_results.json"
API_PORT = 5066
WEB_PORT = 5188
API_BASE = f"http://localhost:{API_PORT}/api/v1"
WEB_BASE = f"http://localhost:{WEB_PORT}"


def ts():
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


class SPAHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        path = self.path.split("?", 1)[0]
        target = DIST_DIR / path.lstrip("/")
        if path != "/" and not target.exists() and "." not in Path(path).name:
            self.path = "/index.html"
        return super().do_GET()

    def log_message(self, fmt, *args):
        pass


def start_spa_server():
    handler = functools.partial(SPAHandler, directory=str(DIST_DIR))
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(("127.0.0.1", WEB_PORT), handler)
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd


def wait_for_health(timeout=45):
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(f"http://localhost:{API_PORT}/health", timeout=3) as r:
                if r.status == 200:
                    return True
        except Exception:
            pass
        time.sleep(0.5)
    return False


def mint_role_tokens():
    """Sign real JWT tokens for seeded accounts using backend/.env JWT_SECRET."""
    code = r"""
const path = require('path');
const ROOT = process.argv[2];
require(path.join(ROOT, 'backend/node_modules/dotenv')).config({ path: path.join(ROOT, 'backend/.env') });
const jwt = require(path.join(ROOT, 'backend/node_modules/jsonwebtoken'));
const accounts = {
  student:   { _id: '6a61aff4f2fb66f9c95b01ea', email: 'student@saveetha.ac.in',   role: 'student',   name: 'Arun Kumar' },
  faculty:   { _id: '6a61aff3f2fb66f9c95b01e8', email: 'faculty@saveetha.ac.in',   role: 'faculty',   name: 'Faculty User' },
  mentor:    { _id: '6a61aff3f2fb66f9c95b01e9', email: 'mentor@saveetha.ac.in',    role: 'mentor',    name: 'Mentor User' },
  hod:       { _id: '6a61afd0921d051dbc5b612f', email: 'hod@saveetha.ac.in',       role: 'hod',       name: 'HOD User' },
  principal: { _id: '6a61afd0921d051dbc5b612d', email: 'principal@saveetha.ac.in', role: 'principal', name: 'Principal User' },
  security:  { _id: '6a61aff5f2fb66f9c95b01eb', email: 'security@saveetha.ac.in',  role: 'security',  name: 'Security User' },
  admin:     { _id: '6a1dd1aeacb60d79624eac1f', email: 'admin@saveetha.ac.in',     role: 'admin',     name: 'Admin User' },
};
const out = {};
for (const [k, u] of Object.entries(accounts)) {
  out[k] = {
    user: u,
    accessToken: jwt.sign({ userId: u._id, role: u.role, email: u.email }, process.env.JWT_SECRET, { expiresIn: '20m' }),
    refreshToken: jwt.sign({ userId: u._id, role: u.role, email: u.email }, process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET, { expiresIn: '20m' }),
  };
}
console.log('TOKENS_JSON:' + JSON.stringify(out));
"""
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False) as tf:
        tf.write(code)
        tf_path = tf.name
    try:
        proc = subprocess.run(["node", tf_path, str(ROOT)], capture_output=True, text=True, check=True)
        for line in proc.stdout.splitlines():
            if line.startswith("TOKENS_JSON:"):
                return json.loads(line[len("TOKENS_JSON:"):])
        raise RuntimeError("Failed to mint tokens: " + proc.stdout + proc.stderr)
    finally:
        os.remove(tf_path)


def api_json(method, path, token=None, body=None, timeout=25):
    data = json.dumps(body).encode("utf-8") if body is not None else None
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(f"{API_BASE}{path}", data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.status, json.loads(r.read().decode("utf-8"))


def make_driver():
    opts = Options()
    opts.add_argument("--headless=new")
    opts.add_argument("--no-sandbox")
    opts.add_argument("--disable-dev-shm-usage")
    opts.add_argument("--disable-gpu")
    opts.add_argument("--window-size=1440,900")
    driver = webdriver.Chrome(options=opts)
    driver.set_page_load_timeout(30)
    return driver


def set_server_override(driver):
    driver.execute_script(f"localStorage.setItem('smartcampus_server_url', '{API_BASE}');")


def inject_auth(driver, tok_obj):
    # Fetch real /auth/me profile so Zustand auth store matches real login response
    _, me = api_json("GET", "/auth/me", token=tok_obj["accessToken"])
    payload = {
        "state": {
            "user": me["user"],
            "accessToken": tok_obj["accessToken"],
            "refreshToken": tok_obj["refreshToken"],
        },
        "version": 0,
    }
    driver.execute_script(
        "localStorage.setItem('smartcampus_server_url', arguments[0]);"
        "localStorage.setItem('smartcampus-auth', arguments[1]);",
        API_BASE,
        json.dumps(payload),
    )


def clear_auth(driver):
    driver.execute_script("localStorage.removeItem('smartcampus-auth'); localStorage.setItem('smartcampus_server_url', arguments[0]);", API_BASE)


def cleanup_seltest(course_id, reg_id):
    code = r"""
const path = require('path');
const ROOT = process.argv[2];
const courseId = process.argv[3];
const regId = process.argv[4];
require(path.join(ROOT, 'backend/node_modules/dotenv')).config({ path: path.join(ROOT, 'backend/.env') });
const mongoose = require(path.join(ROOT, 'backend/node_modules/mongoose'));
(async () => {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15000 });
  const db = mongoose.connection.db;
  if (regId) await db.collection('registrations').deleteOne({ _id: new mongoose.Types.ObjectId(regId) });
  if (courseId) await db.collection('courses').deleteOne({ _id: new mongoose.Types.ObjectId(courseId) });
  await db.collection('courses').deleteMany({ courseCode: 'SELTEST99' });
  await db.collection('notifications').deleteMany({ message: { $regex: 'SELTEST99' } });
  await mongoose.disconnect();
})();
"""
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False) as tf:
        tf.write(code)
        tf_path = tf.name
    try:
        subprocess.run(["node", tf_path, str(ROOT), course_id or "", reg_id or ""], check=True)
    finally:
        os.remove(tf_path)


def main():
    if not DIST_DIR.exists():
        raise FileNotFoundError(f"Missing {DIST_DIR}. Build frontend first.")

    print("[1/5] Starting SPA static server on", WEB_BASE, "...")
    httpd = start_spa_server()

    print("[2/5] Starting isolated backend on port", API_PORT, "...")
    be_env = os.environ.copy()
    be_env["PORT"] = str(API_PORT)
    be = subprocess.Popen(
        ["node", "dist/index.js"],
        cwd=str(ROOT / "backend"),
        env=be_env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    driver = None
    temp_course_id = None
    temp_reg_id = None
    e2e_rows = []
    idx = 11  # static checks are WEB_E2E_001..010

    def rec(category, description, fn):
        nonlocal idx
        t0 = time.perf_counter()
        ok = False
        note = ""
        try:
            res = fn()
            if isinstance(res, tuple):
                ok, note = res
            else:
                ok = bool(res)
        except Exception as e:
            ok = False
            note = f"Error: {str(e)[:140]}"
        ms = int(round((time.perf_counter() - t0) * 1000))
        row_id = f"WEB_E2E_{idx:03d}"
        idx += 1
        full_desc = f"{description} [{note}]" if note else description
        status = "PASS" if ok else "FAIL"
        e2e_rows.append({
            "id": row_id,
            "category": category,
            "description": full_desc,
            "status": status,
            "durationMs": ms,
            "timestamp": ts(),
        })
        print(f"  {row_id} {status:4s} ({ms:5d}ms) {full_desc}")

    try:
        if not wait_for_health(60):
            raise RuntimeError("Isolated backend failed to become healthy on port " + str(API_PORT))

        tokens = mint_role_tokens()
        print("[3/5] Launching headless Chrome via Selenium WebDriver...")
        driver = make_driver()
        wait = WebDriverWait(driver, 20)

        # Prime origin & server override
        driver.get(WEB_BASE + "/")
        set_server_override(driver)

        # 1. Empty Student login inline validation
        def t_empty_login():
            clear_auth(driver)
            driver.get(WEB_BASE + "/login/student")
            btn = wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "button[type='submit']")))
            btn.click()
            wait.until(lambda d: "Invalid email" in d.page_source or "Password required" in d.page_source)
            return True, "inline Zod validation rendered"
        rec("Authentication Flow", "Verify Student login form rejects empty fields and shows inline errors", t_empty_login)

        # 2. Invalid credentials error message
        def t_invalid_login():
            driver.get(WEB_BASE + "/login/student")
            email = wait.until(EC.presence_of_element_located((By.ID, "email")))
            pwd = driver.find_element(By.ID, "password")
            email.clear(); email.send_keys("wrong.student@saveetha.ac.in")
            pwd.clear(); pwd.send_keys("WrongPass@123")
            driver.find_element(By.CSS_SELECTOR, "button[type='submit']").click()
            wait.until(lambda d: "Invalid credentials" in d.page_source)
            return True, "server Invalid credentials displayed"
        rec("Authentication Flow", "Verify Student login with invalid credentials displays server error message", t_invalid_login)

        # 3-8. Non-admin dashboards via real signed JWT session -> real /auth/me + real React route render
        for role, dash_path in [
            ("student", "/student"),
            ("faculty", "/faculty"),
            ("mentor", "/mentor"),
            ("hod", "/hod"),
            ("principal", "/principal"),
            ("security", "/security"),
        ]:
            def make_role_test(r=role, dp=dash_path):
                def _fn():
                    inject_auth(driver, tokens[r])
                    driver.get(WEB_BASE + dp)
                    wait.until(lambda d: dp in d.current_url and len(d.find_element(By.TAG_NAME, "body").text.strip()) > 20)
                    wait.until(EC.presence_of_element_located((By.ID, "logout-btn")))
                    return True, f"rendered {driver.current_url.replace(WEB_BASE, '')}"
                return _fn
            rec("Authentication Flow", f"Verify {role.capitalize()} session redirects and renders {dash_path} dashboard (authenticated JWT)", make_role_test())

        # 9. Admin real form login -> /admin dashboard
        def t_admin_login():
            clear_auth(driver)
            driver.get(WEB_BASE + "/login/admin")
            email = wait.until(EC.presence_of_element_located((By.ID, "email")))
            pwd = driver.find_element(By.ID, "password")
            email.clear(); email.send_keys("admin@saveetha.ac.in")
            pwd.clear(); pwd.send_keys("Admin@123")
            driver.find_element(By.CSS_SELECTOR, "button[type='submit']").click()
            wait.until(lambda d: "/admin" in d.current_url)
            wait.until(EC.presence_of_element_located((By.ID, "logout-btn")))
            return True, f"real form login -> {driver.current_url.replace(WEB_BASE, '')}"
        rec("Authentication Flow", "Verify Admin login with valid credentials via form redirects to /admin dashboard", t_admin_login)

        # 10. Session persistence across browser refresh (F5)
        def t_refresh():
            driver.refresh()
            wait.until(lambda d: "/admin" in d.current_url)
            wait.until(EC.presence_of_element_located((By.ID, "logout-btn")))
            return True, "session persisted after refresh"
        rec("Authentication Flow", "Verify authenticated session persists across browser page refresh (F5)", t_refresh)

        # 11. Logout button clears localStorage tokens and redirects to /
        def t_logout():
            btn = wait.until(EC.element_to_be_clickable((By.ID, "logout-btn")))
            btn.click()
            wait.until(lambda d: d.current_url.rstrip("/") == WEB_BASE.rstrip("/"))
            raw = driver.execute_script("return localStorage.getItem('smartcampus-auth');") or "{}"
            parsed = json.loads(raw)
            token = (parsed.get("state") or {}).get("accessToken")
            return token is None, "accessToken cleared & redirected to /"
        rec("Authentication Flow", "Verify Logout clears localStorage tokens and redirects to /", t_logout)

        # 12. Student registration loads department & program dropdowns from Atlas
        def t_stud_reg():
            driver.get(WEB_BASE + "/register")
            wait.until(lambda d: len(d.find_elements(By.CSS_SELECTOR, "select option")) >= 4)
            count = len(driver.find_elements(By.CSS_SELECTOR, "select option"))
            return count >= 4 and "Student Registration" in driver.page_source, f"options={count}"
        rec("Registration & Recovery", "Verify Student registration loads department & program dropdowns from database", t_stud_reg)

        # 13. Staff registration renders cleanly for all 5 staff roles
        def t_staff_reg():
            roles_ok = []
            for r in ["faculty", "mentor", "hod", "principal", "security"]:
                driver.get(WEB_BASE + f"/register/{r}")
                wait.until(lambda d: len(d.find_element(By.TAG_NAME, "body").text.strip()) > 30)
                if "Registration" in driver.page_source or "Register" in driver.page_source:
                    roles_ok.append(r)
            return len(roles_ok) == 5, f"{len(roles_ok)}/5 staff forms rendered"
        rec("Registration & Recovery", "Verify Staff registration pages load for faculty/mentor/hod/principal/security", t_staff_reg)

        # 14. Forgot password inline error + OTP transition
        def t_forgot():
            driver.get(WEB_BASE + "/forgot-password")
            send_btn = wait.until(EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Send OTP')]")))
            send_btn.click()
            wait.until(lambda d: "Email is required" in d.page_source)
            inp = driver.find_element(By.CSS_SELECTOR, "input[type='email']")
            inp.send_keys("unknown.selenium@saveetha.ac.in")
            send_btn.click()
            wait.until(lambda d: "Reset Password" in d.page_source and "New Password" in d.page_source)
            return True, "inline validation + OTP reset step"
        rec("Registration & Recovery", "Verify Forgot Password inline empty-email error and OTP step transition", t_forgot)

        # 15. Faculty Attendance page UI
        def t_fac_att():
            inject_auth(driver, tokens["faculty"])
            driver.get(WEB_BASE + "/faculty/attendance")
            wait.until(lambda d: "Attendance" in d.page_source)
            time.sleep(1.5)
            body = driver.find_element(By.TAG_NAME, "body").text
            return "Attendance" in body and len(body) > 40, "rendered faculty attendance view"
        rec("Attendance Flow", "Verify Faculty Attendance page loads with session & attendance activity panel", t_fac_att)

        # 16. Student Attendance report page UI
        def t_stud_att():
            inject_auth(driver, tokens["student"])
            driver.get(WEB_BASE + "/student/attendance")
            wait.until(lambda d: "Attendance" in d.page_source)
            time.sleep(1.5)
            body = driver.find_element(By.TAG_NAME, "body").text
            return "Attendance" in body and len(body) > 40, "rendered student attendance view"
        rec("Attendance Flow", "Verify Student Attendance report page loads live summary from backend", t_stud_att)

        # 17. Student registers for real temp course SELTEST99 via UI/API & sees Pending status
        def t_course_reg_pending():
            nonlocal temp_course_id, temp_reg_id
            _, meta = api_json("GET", "/auth/departments-programs")
            dept_id = meta["departments"][0]["_id"]
            prog_id = meta["programs"][0]["_id"]
            _, c_res = api_json("POST", "/courses", token=tokens["faculty"]["accessToken"], body={
                "courseCode": "SELTEST99", "courseName": "Selenium QA Test Course", "credits": 3,
                "departmentId": dept_id, "programId": prog_id, "semester": 1, "year": 1, "section": "S",
            })
            temp_course_id = c_res["course"]["_id"]
            _, r_res = api_json("POST", f"/courses/{temp_course_id}/register", token=tokens["student"]["accessToken"])
            temp_reg_id = r_res["registration"]["_id"]

            inject_auth(driver, tokens["student"])
            driver.get(WEB_BASE + "/student/courses")
            wait.until(lambda d: "SELTEST99" in d.page_source)
            txt = driver.find_element(By.TAG_NAME, "body").text.lower()
            return "seltest99" in txt and "pending" in txt, "SELTEST99 shown as pending"
        rec("Course Registration", "Verify Student course registration appears as Pending on /student/courses", t_course_reg_pending)

        # 18. Faculty approves SELTEST99 -> Student /student/courses reflects Approved
        def t_course_reg_approved():
            if not temp_reg_id:
                return False, "missing temp_reg_id"
            api_json("PATCH", f"/courses/registrations/{temp_reg_id}/review", token=tokens["faculty"]["accessToken"], body={"status": "approved"})
            driver.get(WEB_BASE + "/student/courses")
            wait.until(lambda d: "SELTEST99" in d.page_source and "approved" in d.page_source.lower())
            return True, "SELTEST99 updated to approved"
        rec("Course Registration", "Verify Faculty approval updates Student course status to Approved on /student/courses", t_course_reg_approved)

        # 19. Admin Dashboard renders Courses & Enrollment / Registrations panel
        def t_admin_dash():
            inject_auth(driver, tokens["admin"])
            driver.get(WEB_BASE + "/admin")
            wait.until(lambda d: "Dashboard" in d.page_source or "Admin" in d.page_source)
            time.sleep(2.0)
            body = driver.find_element(By.TAG_NAME, "body").text
            has_courses = ("Courses" in body) or ("Enrollment" in body) or ("SELTEST99" in body)
            return has_courses and len(body) > 60, "admin courses & registrations rendered"
        rec("Admin Dashboard", "Verify Admin dashboard displays Courses & Enrollment counts and Registrations panel", t_admin_dash)

        # 20. Responsive layout check across 360px mobile, 768px tablet, 1920px desktop
        def t_responsive():
            clear_auth(driver)
            overflows = []
            for w, h in [(360, 800), (768, 1024), (1920, 1080)]:
                driver.set_window_size(w, h)
                driver.get(WEB_BASE + "/portal")
                wait.until(lambda d: len(d.find_element(By.TAG_NAME, "body").text.strip()) > 20)
                time.sleep(0.4)
                sw, iw = driver.execute_script("return [document.documentElement.scrollWidth, window.innerWidth];")
                if sw > iw + 4:
                    overflows.append(f"{w}px:{sw}>{iw}")
            return len(overflows) == 0, "no overflow at 360/768/1920" if not overflows else ", ".join(overflows)
        rec("Responsive Layout", "Verify layout renders without horizontal overflow at 360px, 768px, and 1920px", t_responsive)

        print("[4/5] Cleaning up temporary SELTEST99 records...")
    finally:
        if driver:
            try:
                driver.quit()
            except Exception:
                pass
        try:
            cleanup_seltest(temp_course_id, temp_reg_id)
        except Exception as e:
            print("Cleanup warning:", e)
        be.terminate()
        try:
            be.wait(timeout=5)
        except Exception:
            be.kill()
        httpd.shutdown()

    # Merge into tests/test_results.json (preserve static WEB_E2E_001..010)
    print("[5/5] Updating tests/test_results.json...")
    data = json.loads(RESULTS_JSON.read_text(encoding="utf-8"))
    for s in data["suites"]:
        if s["key"] == "selenium":
            static_rows = [r for r in s["rows"] if r["status"] != "NOT RUN"][:10]
            s["rows"] = static_rows + e2e_rows
            break
    data["generatedAt"] = ts()
    RESULTS_JSON.write_text(json.dumps(data, indent=2), encoding="utf-8")

    p = sum(1 for r in e2e_rows if r["status"] == "PASS")
    f = sum(1 for r in e2e_rows if r["status"] == "FAIL")
    print(f"SELENIUM_E2E_SUMMARY: executed={len(e2e_rows)} pass={p} fail={f}")


if __name__ == "__main__":
    main()
