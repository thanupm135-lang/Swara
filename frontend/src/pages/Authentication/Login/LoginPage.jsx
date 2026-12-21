import ForgotPassword from "../ForgotPassword/ForgotPassword";
import RegisterPage from "../Register/RegisterPage";
import { EyeIcon } from "../EyeIcon";
import { useState } from "react";
import "./LoginPage.css";
import { authService } from "../../../services/authService";
import { extractErrorMessage } from "../../../services/api";

export default function LoginPage({ onNavigateHome, onLoginSuccess }) {
  // Active card mode inside LoginPage: "login" | "register"
  const [authView, setAuthView] = useState("login");

  // Login state
  const [role, setRole] = useState("Student");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // Register state
  const [regRole, setRegRole] = useState("Student");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [collegeId, setCollegeId] = useState("");
  const [department, setDepartment] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [showRegPass, setShowRegPass] = useState(false);
  const [showRegConfirmPass, setShowRegConfirmPass] = useState(false);
  const [regError, setRegError] = useState("");
  const [existingEmail, setExistingEmail] = useState("");
  const [regSuccess, setRegSuccess] = useState("");
  const [regLoading, setRegLoading] = useState(false);

  // Reset Password popup modal state
  const [showResetCard, setShowResetCard] = useState(false);
  const [resetIdentifier, setResetIdentifier] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [resetError, setResetError] = useState("");
  const [resetLoading, setResetLoading] = useState(false);

  const validatePasswordRules = (pw) => {
    if (pw.length < 8) return "Password must be at least 8 characters long.";
    if (!/[A-Z]/.test(pw)) return "Password must include at least one uppercase letter (A-Z).";
    if (!/[a-z]/.test(pw)) return "Password must include at least one lowercase letter (a-z).";
    if (!/[0-9]/.test(pw)) return "Password must include at least one number (0-9).";
    if (!/[^A-Za-z0-9]/.test(pw)) {
      return "Password must include at least one special character (e.g. @, #, $, !).";
    }
    return null;
  };

  const switchToRegister = () => {
    setError("");
    setStatusMessage("");
    setRegError("");
    setExistingEmail("");
    setRegSuccess("");
    setAuthView("register");
  };

  const switchToLogin = () => {
    setRegError("");
    setExistingEmail("");
    setRegSuccess("");
    setError("");
    setAuthView("login");
  };

  const signInToExistingAccount = () => {
    setIdentifier(existingEmail);
    setRole(regRole);
    setPassword("");
    setRegPassword("");
    setRegConfirmPassword("");
    switchToLogin();
    setStatusMessage("This email already has an account. Enter its existing password to sign in.");
  };

  const openResetCard = () => {
    setError("");
    setStatusMessage("");
    setResetError("");
    setResetIdentifier(identifier.trim());
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowNewPass(false);
    setShowConfirmPass(false);
    setShowResetCard(true);
  };

  const closeResetCard = () => {
    setShowResetCard(false);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setResetIdentifier("");
    setResetError("");
  };

  // Handle Sign In
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setStatusMessage("");

    if (!identifier.trim() || !password.trim()) {
      setError("Please enter both your USN / Emp_ID / Email and Password.");
      return;
    }

    setLoading(true);
    try {
      const result = await authService.login({
        role,
        identifier: identifier.trim(),
        password,
        remember_me: rememberMe,
      });

      setStatusMessage(`Welcome back, ${result.user.full_name}!`);
      if (onLoginSuccess) onLoginSuccess(result.user, result.access_token, rememberMe);
    } catch (err) {
      setError(extractErrorMessage(err, "Invalid credentials or backend unreachable."));
    } finally {
      setLoading(false);
    }
  };

  // Handle Create Account (Register)
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setRegError("");
    setExistingEmail("");
    setRegSuccess("");

    if (
      !fullName.trim() ||
      !email.trim() ||
      !collegeId.trim() ||
      !department.trim() ||
      !regPassword.trim() ||
      !regConfirmPassword.trim()
    ) {
      setRegError("Please fill in all fields including Confirm Password.");
      return;
    }

    const pwIssue = validatePasswordRules(regPassword);
    if (pwIssue) {
      setRegError(pwIssue);
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setRegError("Password and Confirm Password do not match.");
      return;
    }

    setRegLoading(true);
    try {
      const result = await authService.register({
        role: regRole,
        full_name: fullName.trim(),
        email: email.trim(),
        college_id: collegeId.trim(),
        department: department.trim(),
        password: regPassword,
        confirm_password: regConfirmPassword,
      });

      if (result.approval_required) {
        setRegSuccess(
          result.message ||
            "Staff registration submitted! Your account is pending Admin approval."
        );
        setRole(regRole);
        setIdentifier(collegeId.trim());
        setPassword("");
      } else {
        setRegSuccess("Account created! Redirecting to your dashboard...");
        if (result.access_token && onLoginSuccess) {
          setTimeout(() => {
            onLoginSuccess(result.user, result.access_token, true);
          }, 800);
        } else {
          setRole(regRole);
          setIdentifier(collegeId.trim());
          setPassword("");
          setTimeout(() => {
            setAuthView("login");
            setStatusMessage("Registration complete! Please sign in.");
          }, 1100);
        }
      }
    } catch (err) {
      setRegError(extractErrorMessage(err, "Registration failed. Please try again."));
      if (err?.response?.status === 409 && err?.response?.data?.detail?.startsWith("This email is already registered")) {
        setExistingEmail(email.trim());
      }
    } finally {
      setRegLoading(false);
    }
  };

  // Handle Reset Password
  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setResetError("");

    if (!newPassword.trim() || !confirmPassword.trim()) {
      setResetError("Please enter and confirm your new password.");
      return;
    }

    if (!resetIdentifier.trim()) {
      setResetError("Enter your email or account ID.");
      return;
    }

    if (!currentPassword) {
      setResetError("Enter your current password to verify your account.");
      return;
    }

    if (currentPassword && newPassword === currentPassword) {
      setResetError("New password cannot be the same as your existing password.");
      return;
    }

    const pwIssue = validatePasswordRules(newPassword);
    if (pwIssue) {
      setResetError(pwIssue);
      return;
    }

    if (newPassword !== confirmPassword) {
      setResetError("New Password and Confirm New Password do not match.");
      return;
    }

    setResetLoading(true);
    try {
      await authService.resetPassword({
        role,
        identifier: resetIdentifier.trim(),
        old_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });

      setIdentifier(resetIdentifier.trim());
      setPassword("");
      closeResetCard();
      setStatusMessage("Password updated successfully. Sign in with your new password.");
    } catch (err) {
      setResetError(extractErrorMessage(err, "Could not reset password."));
    } finally {
      setResetLoading(false);
    }
  };



  return (
    <div className="login-viewport">
      {/* Text-only Home Back Button */}
      <button type="button" className="home-back-btn" onClick={onNavigateHome}>
        Home <span aria-hidden="true">←</span>
      </button>

      {/* Decorative Background 4-Point Sparkles */}
      <div className="bg-sparkles" aria-hidden="true">
        <span className="sparkle s1">✦</span>
        <span className="sparkle s2">✦</span>
        <span className="sparkle s3">✦</span>
        <span className="sparkle s4">✦</span>
        {authView === "register" && (
          <>
            <span className="sparkle s5">✦</span>
            <span className="sparkle s6">✦</span>
            <span className="sparkle s7">✦</span>
            <span className="sparkle s8">✦</span>
            <span className="sparkle s9">✦</span>
            <span className="sparkle s10">✦</span>
          </>
        )}
      </div>

      {/* Ambient Floating Elements (Only shown on Login view) */}
      {authView === "login" && (
        <>
          <div className="floating-checklist" aria-hidden="true">
            <svg viewBox="0 0 80 65" fill="none">
              <rect
                x="4"
                y="6"
                width="72"
                height="53"
                rx="12"
                fill="rgba(255,255,255,0.68)"
                stroke="rgba(255,255,255,0.9)"
                strokeWidth="2"
              />
              <path
                d="M22 33L30 41L46 23"
                stroke="#087F8C"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <line x1="54" y1="27" x2="66" y2="27" stroke="#6FB6BD" strokeWidth="4" strokeLinecap="round" />
              <line x1="54" y1="38" x2="66" y2="38" stroke="#6FB6BD" strokeWidth="4" strokeLinecap="round" />
            </svg>
          </div>

          <div className="eq-bars eq-left" aria-hidden="true">
            {[16, 28, 20, 42, 26, 56, 34, 22, 30, 14].map((h, i) => (
              <span key={i} style={{ height: `${h}px`, animationDelay: `${i * 0.14}s` }} />
            ))}
          </div>

          <div className="eq-bars eq-right" aria-hidden="true">
            {[14, 32, 48, 24, 58, 36, 22, 40, 26, 16].map((h, i) => (
              <span key={i} style={{ height: `${h}px`, animationDelay: `${i * 0.16}s` }} />
            ))}
          </div>
        </>
      )}

      {/* Layered Ocean Teal Bottom Waves */}
      <svg
        className="login-waves"
        viewBox="0 0 1440 340"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          className="wave-layer wave-back"
          fill="#9DE2D5"
          fillOpacity="0.55"
          d="M0,120 C260,60 460,210 760,150 C1060,90 1240,10 1440,55 L1440,340 L0,340 Z"
        />
        <path
          className="wave-layer wave-mid"
          fill="#2EA3AD"
          fillOpacity="0.65"
          d="M0,175 C320,125 540,255 880,185 C1150,130 1310,75 1440,105 L1440,340 L0,340 Z"
        />
        <path
          fill="#087F8C"
          d="M0,225 C280,170 590,295 950,215 C1190,160 1340,130 1440,155 L1440,340 L0,340 Z"
        />
        <path
          fill="#14565B"
          d="M0,275 C360,235 680,325 1060,255 C1260,220 1370,210 1440,225 L1440,340 L0,340 Z"
        />
      </svg>

      {/* ============================================================
          VIEW A: LOGIN CARD
         ============================================================ */}
      {authView === "login" ? (
        <main className="login-card">
          {/* Left Voice Identity Panel */}
          <section className="login-left">
            <div className="brand-copy">
              <h2 className="brand-tagline">Speak Freely. Resolve Faster.</h2>
              <p className="brand-subtext">
                Multilingual Voice &amp; Text Campus Resolution Desk
              </p>
            </div>

            <div className="mic-illustration" aria-hidden="true">
              <svg viewBox="0 0 220 170" fill="none">
                <defs>
                  <linearGradient id="micBody" x1="80" y1="20" x2="140" y2="115" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#9DE2D5" />
                    <stop offset="45%" stopColor="#1B8F9B" />
                    <stop offset="100%" stopColor="#14565B" />
                  </linearGradient>
                  <linearGradient id="micStand" x1="75" y1="90" x2="145" y2="155" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#4CB8C2" />
                    <stop offset="100%" stopColor="#14565B" />
                  </linearGradient>
                  <radialGradient id="micShadow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#14565B" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#14565B" stopOpacity="0" />
                  </radialGradient>
                </defs>

                <ellipse cx="110" cy="156" rx="46" ry="9" fill="url(#micShadow)" />

                <path className="mic-wave wave-1" d="M62 56 C52 68, 52 88, 62 100" stroke="#2EA3AD" strokeWidth="4.5" strokeLinecap="round" />
                <path className="mic-wave wave-2" d="M48 44 C33 63, 33 93, 48 112" stroke="#5EC4CD" strokeWidth="4.5" strokeLinecap="round" />
                <path className="mic-wave wave-3" d="M34 32 C14 58, 14 98, 34 124" stroke="#8ED8DF" strokeWidth="4.5" strokeLinecap="round" />

                <path className="mic-wave wave-1" d="M158 56 C168 68, 168 88, 158 100" stroke="#2EA3AD" strokeWidth="4.5" strokeLinecap="round" />
                <path className="mic-wave wave-2" d="M172 44 C187 63, 187 93, 172 112" stroke="#5EC4CD" strokeWidth="4.5" strokeLinecap="round" />
                <path className="mic-wave wave-3" d="M186 32 C206 58, 206 98, 186 124" stroke="#8ED8DF" strokeWidth="4.5" strokeLinecap="round" />

                <rect x="86" y="22" width="48" height="84" rx="24" fill="url(#micBody)" />
                <rect x="94" y="30" width="9" height="54" rx="4.5" fill="rgba(255,255,255,0.35)" />

                <rect x="86" y="48" width="14" height="4.5" rx="2.2" fill="#10474B" />
                <rect x="86" y="59" width="14" height="4.5" rx="2.2" fill="#10474B" />
                <rect x="86" y="70" width="14" height="4.5" rx="2.2" fill="#10474B" />

                <rect x="120" y="48" width="14" height="4.5" rx="2.2" fill="#10474B" />
                <rect x="120" y="59" width="14" height="4.5" rx="2.2" fill="#10474B" />
                <rect x="120" y="70" width="14" height="4.5" rx="2.2" fill="#10474B" />

                <path
                  d="M74 76 V82 C74 102 90 118 110 118 C130 118 146 102 146 82 V76"
                  stroke="url(#micStand)"
                  strokeWidth="7.5"
                  strokeLinecap="round"
                />
                <rect x="68" y="72" width="9" height="14" rx="4" fill="#14565B" />
                <rect x="143" y="72" width="9" height="14" rx="4" fill="#14565B" />

                <line x1="110" y1="118" x2="110" y2="146" stroke="url(#micStand)" strokeWidth="8" strokeLinecap="round" />
                <rect x="84" y="144" width="52" height="9" rx="4.5" fill="#14565B" />
              </svg>
            </div>
          </section>

          {/* Right Sign In Form */}
          <section className="login-right">
            <form className="login-form" onSubmit={handleLoginSubmit} noValidate>
              {/* Role (Only Student & Staff) */}
              <div className="field-group">
                <label htmlFor="role-select" className="field-label">
                  Role for matching IDs
                </label>
                <div className="input-shell">
                  <span className="input-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M22 10L12 5L2 10L12 15L22 10Z" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M6 12.5V16.5C6 18 8.7 19.5 12 19.5C15.3 19.5 18 18 18 16.5V12.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <select
                    id="role-select"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="field-control select-control"
                  >
                    <option value="Student">Student</option>
                    <option value="Staff">Staff</option>
                    <option value="Admin">Admin</option>
                  </select>
                  <span className="select-chevron" aria-hidden="true">
                    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M5 7.5L10 12.5L15 7.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </div>
                <small>Email sign-in detects your account role automatically.</small>
              </div>

              {/* USN / Emp_ID / Email (Manual Entry) */}
              <div className="field-group">
                <label htmlFor="identifier-input" className="field-label">
                  USN / Emp_ID / Email
                </label>
                <div className="input-shell">
                  <span className="input-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <circle cx="12" cy="8" r="4" />
                      <path d="M4.5 20C5.8 16.8 8.6 15 12 15C15.4 15 18.2 16.8 19.5 20" strokeLinecap="round" />
                    </svg>
                  </span>
                  <input
                    id="identifier-input"
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Enter USN, Emp_ID, or SVCE email"
                    className="field-control"
                    autoComplete="username"
                  />
                </div>
              </div>

              {/* Password (Manual Entry) */}
              <div className="field-group">
                <div className="label-row">
                  <label htmlFor="password-input" className="field-label">
                    Password
                  </label>
                  <button type="button" className="forgot-link" onClick={openResetCard}>
                    Forgot Password?
                  </button>
                </div>
                <div className="input-shell">
                  <span className="input-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <rect x="5" y="11" width="14" height="10" rx="2.5" />
                      <path d="M8 11V7C8 4.8 9.8 3 12 3C14.2 3 16 4.8 16 7V11" strokeLinecap="round" />
                    </svg>
                  </span>
                  <input
                    id="password-input"
                    type={showLoginPass ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="field-control"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="eye-toggle-btn"
                    onClick={() => setShowLoginPass((prev) => !prev)}
                    aria-label={showLoginPass ? "Hide password" : "Show password"}
                  >
                    <EyeIcon visible={showLoginPass} />
                  </button>
                </div>
              </div>

              <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: "0.85rem", color: "#557075", cursor: "pointer", marginBottom: 4 }}>
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                Remember me on this device
              </label>

              {error && <p className="form-feedback form-error">{error}</p>}
              {statusMessage && <p className="form-feedback form-info">{statusMessage}</p>}

              <button type="submit" className="signin-btn" disabled={loading}>
                <span>{loading ? "Signing In..." : "Sign In"}</span>
                <span className="btn-arrow" aria-hidden="true">→</span>
              </button>

              <p className="register-prompt">
                New to Swara?{" "}
                <button type="button" className="register-link" onClick={switchToRegister}>
                  Register
                </button>
              </p>
            </form>
          </section>
        </main>
      ) : (
        /* ============================================================
           VIEW B: CREATE ACCOUNT (REGISTER)
           ============================================================ */
        <RegisterPage
          regRole={regRole}
          setRegRole={setRegRole}
          fullName={fullName}
          setFullName={setFullName}
          email={email}
          setEmail={setEmail}
          collegeId={collegeId}
          setCollegeId={setCollegeId}
          department={department}
          setDepartment={setDepartment}
          regPassword={regPassword}
          setRegPassword={setRegPassword}
          regConfirmPassword={regConfirmPassword}
          setRegConfirmPassword={setRegConfirmPassword}
          showRegPass={showRegPass}
          setShowRegPass={setShowRegPass}
          showRegConfirmPass={showRegConfirmPass}
          setShowRegConfirmPass={setShowRegConfirmPass}
          regError={regError}
          existingEmail={existingEmail}
          signInToExistingAccount={signInToExistingAccount}
          regSuccess={regSuccess}
          regLoading={regLoading}
          switchToLogin={switchToLogin}
          handleRegisterSubmit={handleRegisterSubmit}
        />
      )}

      {/* ============================================================
          RESET PASSWORD POPUP CARD (Opens Over Existing Login Page)
         ============================================================ */}
      {showResetCard && (
        <ForgotPassword
          closeResetCard={closeResetCard}
          resetIdentifier={resetIdentifier}
          setResetIdentifier={setResetIdentifier}
          currentPassword={currentPassword}
          setCurrentPassword={setCurrentPassword}
          newPassword={newPassword}
          setNewPassword={setNewPassword}
          showNewPass={showNewPass}
          setShowNewPass={setShowNewPass}
          confirmPassword={confirmPassword}
          setConfirmPassword={setConfirmPassword}
          showConfirmPass={showConfirmPass}
          setShowConfirmPass={setShowConfirmPass}
          resetError={resetError}
          resetLoading={resetLoading}
          handleResetSubmit={handleResetSubmit}
        />
      )}
    </div>
  );
}
