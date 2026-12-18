# CSN Duty App (`duty_droid`) — Backend API Documentation

**Base URL:** `http://localhost:8080` (Default Spring Boot port; no `server.port` override in `application.properties`)  
**Database:** MySQL (`jdbc:mysql://localhost:3306/csn_duty_scheduler`)  
**Spring Boot Version:** `4.0.2` | **Java:** `17`

---

## 1. Security, Authentication & CORS Analysis

### Spring Security (`SecurityConfig.java`)
- **CSRF:** Disabled (`.csrf(csrf -> csrf.disable())`).
- **Authorization:** `.requestMatchers("/api/**").permitAll()`, `.anyRequest().authenticated()`.
- **JWT Status:** Although `io.jsonwebtoken:jjwt-*` (`0.11.5`) is present in `pom.xml`, **no JWT generation, validation, or `OncePerRequestFilter` is implemented**.
- **Password Storage:** Plaintext comparison (`user.getPassword().equals(password)`). `PasswordEncoder` is commented out in `SecurityConfig`.
- **Session / Auth Authority:** Login endpoints (`/api/auth/login`, `/api/auth/admin-login`, `/api/auth/login/otp`) return the `User` entity JSON directly (with `password` hidden via `@JsonIgnore`). There is **no** `/api/auth/me` or token-validation endpoint, and **no** server-side role enforcement on `/api/**` endpoints.
- **CORS:** Only `AuthController`, `DutyController`, `DepartmentController`, `NoticeController`, and `RoleController` have `@CrossOrigin("*")`. All other controllers (`DashboardController`, `UserController`, `DeletedUserContoller`, `AttendanceController`, `DutyAssignmentController`, `DutyReportController`, `OfficeController`, `ShiftController`) **lack `@CrossOrigin`**, which will block direct cross-origin browser requests unless proxied via Vite (`vite.config.js`) or configured globally on the backend.
- **Exception Handling:** No `@RestControllerAdvice` / `@ControllerAdvice` global exception handler exists. Unhandled `RuntimeException`s return default Spring Boot `500 Internal Server Error` JSON unless caught inside the controller (only `AuthController` catches `RuntimeException` in `/login` and `/admin-login`).

---

## 2. API Endpoints Reference

### A. Authentication (`AuthController` — `/api/auth`)

#### 1. Register Officer
- **Endpoint:** `/api/auth/register`
- **Method:** `POST`
- **Auth / Role:** Public (`permitAll`) / None
- **Request JSON (`RegisterRequest`):**
```json
{
  "firstName": "string",
  "middleName": "string",
  "lastName": "string",
  "badgeNo": "string",
  "rankName": "string",
  "unit": "string",
  "deptId": 1,
  "zone": "string",
  "gender": "string",
  "mobileNo": "string",
  "email": "string",
  "password": "string"
}
```
- **Response JSON (`200 OK`):**
```json
{ "message": "Registered Successfully" }
```
*(Note: Errors in `AuthServiceImpl` are caught and returned as `200 OK` with `{"message": "Error: ..."}`.)*

#### 2. Officer Login (Mobile + Password)
- **Endpoint:** `/api/auth/login`
- **Method:** `POST`
- **Auth / Role:** Public (`permitAll`) / Any user
- **Request JSON (`LoginRequest`):**
```json
{
  "mobileNo": "string",
  "password": "string"
}
```
- **Response JSON (`200 OK`):** `User` entity object (password omitted via `@JsonIgnore`):
```json
{
  "userId": 1,
  "firstName": "string",
  "middleName": "string",
  "lastName": "string",
  "badgeNo": "string",
  "rankName": "string",
  "mobileNo": "string",
  "email": "string",
  "unit": "string",
  "zone": "string",
  "gender": "string",
  "otp": "string|null",
  "status": "PENDING|ACTIVE|INACTIVE|...",
  "lastAssignedDate": "YYYY-MM-DD|null",
  "createdAt": "ISO-8601",
  "updatedAt": "ISO-8601",
  "deletedAt": "ISO-8601|null",
  "department": { "deptId": 1, "deptName": "string" },
  "role": { "roleId": 2, "roleName": "string", "department": { ... } },
  "office": { "officeId": 1, "officeName": "string", "createdAt": "ISO-8601" },
  "fixedDuty": { ... }
}
```
- **Status Codes:** `200 OK`, `401 Unauthorized` (`{"message": "Invalid mobile number or password"}`), `400 Bad Request` (`String` message).

#### 3. Admin Login
- **Endpoint:** `/api/auth/admin-login`
- **Method:** `POST`
- **Auth / Role:** Public (`permitAll`) / Requires `roleId: 1` (enforced in `AuthServiceImpl`)
- **Request JSON (`AdminLoginRequest`):**
```json
{
  "roleId": 1,
  "mobileNo": "string",
  "password": "string"
}
```
- **Response JSON (`200 OK`):** `User` entity object (same as Officer Login). Also records login time in `admin_login_logs`.
- **Status Codes:** `200 OK`, `400 Bad Request` (`"RoleId not entered"`, `"Only Admin can login"`, `"User not found"`, `"Invalid password"`).

#### 4. Logout
- **Endpoint:** `/api/auth/logout`
- **Method:** `POST`
- **Request Params:** `?username=<firstName>` (required)
- **Auth / Role:** Public (`permitAll`) / Admin log update
- **Response (`200 OK`):** `"Logout Successful"` (plain text)

#### 5. Send Mobile OTP
- **Endpoint:** `/api/auth/send-otp`
- **Method:** `POST`
- **Auth / Role:** Public (`permitAll`)
- **Request JSON (`OtpRequest`):** `{ "mobileNo": "string" }`
- **Response JSON (`200 OK`):** `{ "message": "OTP sent successfully" }` (or `"User not found"`)

#### 6. Login with Mobile OTP
- **Endpoint:** `/api/auth/login/otp`
- **Method:** `POST`
- **Auth / Role:** Public (`permitAll`)
- **Request JSON (`OtpRequest`):** `{ "mobileNo": "string", "otp": "string" }`
- **Response JSON (`200 OK`):** `User` entity object
- **Status Codes:** `200 OK`, `401 Unauthorized` (`{"message": "Invalid OTP"}`)

---

### B. Users & Officers (`UserController` — `/api/auth`, `DeletedUserContoller` — `/api/admin`)

| Endpoint | Method | Params / Request Body | Response JSON | Status Codes |
|---|---|---|---|---|
| `/api/auth/all` | `GET` | None | `User[]` | `200` |
| `/api/auth/change-password` | `POST` | `{ "userId": 1, "newPassword": "...", "confirmPassword": "..." }` | `{ "message": "..." }` | `200` |
| `/api/auth/badge/{badgeNo}` | `GET` | Path: `badgeNo` | `User` or `null` | `200` |
| `/api/auth/{userId}` | `PUT` | Path: `userId`, Body: `User` (updates `firstName`, `middleName`, `lastName`, `rankName`, `email`, `mobileNo`) | `"User updated successfully"` / `"User not found"` | `200` *(Note: backend parameter is `@PathVariable Long id` vs `{userId}`)* |
| `/api/auth/search` | `GET` | Query: `?keyword=` | `User[]` | `200` |
| `/api/auth/profile/{userId}` | `GET` | Path: `userId` | `ProfileResponse` (`userId`, `fullName`, `badgeNo`, `rankName`, `department`, `unit`, `zone`, `mobileNo`, `email`) | `200`, `500` |
| `/api/auth/update_profile/{userId}` | `PUT` | Path: `userId`, Body: `ProfileUpdateRequest` (`firstName`, `middleName`, `lastName`, `unit`, `zone`, `mobileNo`, `email`) | `"Profile updated successfully"` | `200`, `500` |
| `/api/auth/available` | `GET` | Query: `?dutyDate=YYYY-MM-DD` | `AvailableUserResponse[]` (`userId`, `name`, `badgeNo`, `zone`, `rankName`) | `200` |
| `/api/auth/available/office` | `GET` | Query: `?officeId=&dutyDate=YYYY-MM-DD` | `AvailableUserResponse[]` | `200` |
| `/api/auth/zone/{zone}` | `GET` | Path: `zone` | `{ "zone": "...", "totalUsers": 0 }` | `200` |
| `/api/auth/filter` | `POST` | `{ "rank": "string", "zone": "string" }` (`"ALL"` or blank = wildcard) | `UserResponse[]` (`name`, `zone`, `badgeNo`, `status`, `mobileNo`) | `200` |
| `/api/admin/delete/otp` | `DELETE` | Query: `?mobileNo=&otp=` | `"User moved to recycle bin"` | `200`, `401` |
| `/api/admin/restore/{id}` | `POST` | Path: `id` (`DeletedUser.id`) | `"User restored successfully"` | `200`, `404` |

---

### C. Dashboard (`DashboardController` — `/api/dashboard`)

| Endpoint | Method | Params | Response JSON | Status Codes |
|---|---|---|---|---|
| `/api/dashboard/counts` | `GET` | Query: `?date=YYYY-MM-DD` | `{ "totalOfficers": 0, "totalDuties": 0, "assignedToday": 0, "onDutyToday": 0, "offToday": 0 }` | `200` |
| `/api/dashboard` | `GET` | None | `{ "totalUsers": 0, "present": 0, "absent": 0, "onDuty": 0, "assignedToday": 0, "notAssignedToday": 0 }` | `200` |

---

### D. Duties (`DutyController` — `/api/duties`)

| Endpoint | Method | Params / Request Body | Response JSON | Status Codes |
|---|---|---|---|---|
| `/api/duties` | `POST` | `Duties` (`title`, `location`, `dutyType`, `shift`, `office`, `department`, `user`) | `Duties` | `200` |
| `/api/duties` | `GET` | None | `Duties[]` | `200` |
| `/api/duties/title/{title}` | `GET` | Path: `title` | `Duties` | `200`, `500` |
| `/api/duties/{id}` | `PUT` | Path: `id`, Body: `Duties` (requires `shift.shiftId`) | `Duties` | `200`, `500` |
| `/api/duties/{id}` | `DELETE` | Path: `id` | `"Duty deleted successfully"` *(Note: `DutyServiceImpl.deleteDuty` is an empty stub)* | `200` |

---

### E. Duty Assignments & Reports (`DutyAssignmentController` — `/api/duty`, `DutyReportController` — `/api`)

| Endpoint | Method | Params / Request Body | Response JSON | Status Codes |
|---|---|---|---|---|
| `/api/duty/auto-assign` | `POST` | None | `"Duty auto-assigned for next day"` | `200` |
| `/api/duty/officers-off` | `GET` | Query: `?date=YYYY-MM-DD` | `User[]` | `200` |
| `/api/duty/off-count` | `GET` | Query: `?date=YYYY-MM-DD` | `number` (`long`) | `200` |
| `/api/duty/assign` | `POST` | `AssignDutyRequest` (`userId`: `Long[]`, `dutyId`, `dutyDate`: `YYYY-MM-DD`, `shiftId`, `officeId`, `badgeNo`) | `"Manual duty assigned successfully"` (or `"All selected users..."`) | `200`, `500` |
| `/api/duty/my/{userId}` | `GET` | Path: `userId` | `MyDutyResponse[]` (`shiftName`, `dutyName`, `startTime`, `endTime`, `location`, `officers`, `status`) | `200` |
| `/api/duty/today/{userId}` | `GET` | Path: `userId` | `MyDutyResponse[]` | `200` |
| `/api/duty/assigned/filter` | `POST` | `{ "officeName": "string", "dutyType": "string" }` | `AssignedUserResponse[]` (`userId`, `name`, `badgeNo`, `rankName`, `zone`, `officeName`, `dutyType`) | `200` |
| `/api/duty/manual-assign` | `POST` | `ManualAssignRequest` (`officeId`, `dutyId`, `startDate`, `endDate`, `shiftId`, `userIds`: `Long[]`) | `"Manual duty assigned successfully"` | `200`, `500` |
| `/api/duty/display-manual-assign` | `POST` | `ManualAssignRequest` | `DutyAssignmentResponse[]` (`assignmentId`, `userId`, `officerName`, `officeName`, `dutyTitle`, `shiftName`, `dutyDate`) | `200` |
| `/api/report_download` | `GET` | None | Binary `.xlsx` (`duty_report_<tomorrow>.xlsx`) | `200` |

---

### F. Attendance (`AttendanceController` — `/api/attendance`)

| Endpoint | Method | Params / Request Body | Response JSON | Status Codes |
|---|---|---|---|---|
| `/api/attendance/today/{userId}` | `GET` | Path: `userId` | `Attendance` (`attendanceId`, `userId`, `dutyId`, `shiftId`, `dutyDate`, `checkInTime`, `checkOutTime`, `status`) or `null` | `200` |
| `/api/attendance/check-in/{userId}` | `POST` | Path: `userId` | `Attendance` (`status: "CHECKED_IN"`) | `200`, `500` |
| `/api/attendance/check-out/{userId}` | `POST` | Path: `userId` | `Attendance` (`status: "COMPLETED"`) | `200`, `500` |

---

### G. Shifts (`ShiftController` — `/api/shifts`)

| Endpoint | Method | Params / Request Body | Response JSON | Status Codes |
|---|---|---|---|---|
| `/api/shifts` | `POST` | `Shifts` (`shiftName`, `startTime`, `endTime`, `shiftType`, `description`) | `Shifts` | `200` |
| `/api/shifts` | `GET` | None | `Shifts[]` | `200` |
| `/api/shifts/{id}` | `GET` | Path: `id` | `Shifts` | `200`, `500` |
| `/api/shifts/{id}` | `PUT` | Path: `id`, Body: `Shifts` (updates `shiftName`, `startTime`, `endTime`, `description`) | `Shifts` | `200`, `500` |
| `/api/shifts/{id}` | `DELETE` | Path: `id` | `"Shift deleted successfully"` | `200`, `500` |

---

### H. Offices, Departments, Roles, Notices

- **Offices (`/api/offices`):** `POST /`, `GET /`, `GET /{id}`, `GET /name?officeName=`, `GET /search?officeName=`, `PUT /{id}`, `DELETE /{id}`
- **Departments (`/api/departments`):** `POST /`, `GET /`
- **Roles (`/api/roles`):** `POST /`, `GET /`
- **Notices (`/api/notices`):**
  - `POST /api/notices/send` -> `NoticeDto` (`subject`, `description`, `noticeType`, `targetZone`, `priority`, `roleId`) -> `"Notice Sent Successfully"`
  - `GET /api/notices?zone=` -> `NoticeDto[]`

---

## 3. Missing Backend Dependencies & Discrepancies

1. **No Real JWT / Session Enforcement:** `SecurityConfig` permits all `/api/**` requests and no JWT filter/token is issued on login.
2. **Missing CORS on 8 Controllers:** Needs global CORS config or Vite dev proxy (`/api -> http://localhost:8080`).
3. **Admin Dashboard Gaps:**
   - No backend API for **attendance analytics** (time-series/trends) or **recent activities** feed.
   - `DashboardServiceImpl.getDashboard()` queries `User.status` for `"PRESENT"`, `"ABSENT"`, `"ON_DUTY"`, whereas `AttendanceServiceImpl` sets `User.status` to `"ACTIVE"` / `"INACTIVE"`.
4. **Officer Management Gaps:**
   - `PUT /api/auth/{userId}` has `@PathVariable Long id` mismatch with `{userId}` in `UserController.java`.
   - No pagination on `GET /api/auth/all` or `POST /api/auth/filter`.
   - No direct officer deactivation/status-toggle endpoint (only OTP-based recycle bin delete).
   - No `GET /api/admin/deleted` endpoint to list `DeletedUser` records before calling `/api/admin/restore/{id}`.
5. **Duty Assignment Gaps:**
   - No `GET /api/duty/assignments` (list all assignments by date/month for calendar view).
   - No `PUT /api/duty/{assignmentId}` or `DELETE /api/duty/{assignmentId}` to edit or cancel assignments.
   - `DELETE /api/duties/{id}` in `DutyServiceImpl` is an empty stub.
6. **Attendance Management Gaps:**
   - No admin endpoint to view all officers' attendance, filter attendance by date, or view an officer's attendance history (`GET /api/attendance/today/{userId}` only returns today's record for one user).
   - No admin endpoint to mark or update attendance.
7. **Shift Management Gaps:**
   - `Shifts` entity has no `active`/`status` field, so activate/deactivate shift is not supported.
8. **Officer Portal Gaps:**
   - No dedicated `GET /api/shifts/my` endpoint (shift info is embedded in `MyDutyResponse`).
   - Officer attendance history is unavailable (`AttendanceController` only has `/today/{userId}`).
   - Backend does not enforce self-only access via JWT/principal; `userId` is passed in the URL path.
