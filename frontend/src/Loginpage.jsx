import React, { useState } from "react";
import "./Loginpage.css";

export default function LoginPage({
  onNavigateHome,
  onNavigateRegister,
  onLoginSuccess,
}) {
  // Login state
  const [role, setRole] = useState("Student");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // Reset Password popup modal state
  const [showResetCard, setShowResetCard] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [resetError, setResetError] = useState("");
  const [resetSuccess, setResetSuccess] = useState("");
  const [resetLoading, setResetLoading] = useState(false);

  // Password policy validation rules
  const passwordChecks = {
    minLength: newPassword.length >= 8,
    hasUpper: /[A-Z]/.test(newPassword),
    hasLower: /[a-z]/.test(newPassword),
    hasNumber: /[0-9]/.test(newPassword),
    hasSpecial: /[^A-Za-z0-9]/.test(newPassword),
  };

  const openResetCard = () => {
    setError("");
    setStatusMessage("");
    setResetError("");
    setResetSuccess("");
    setNewPassword("");
    setConfirmPassword("");
    setShowNewPass(false);
    setShowConfirmPass(false);
    setShowResetCard(true);
  };

  const closeResetCard = () => {
    setShowResetCard(false);
    setResetError("");
    setResetSuccess("");
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setStatusMessage("");

    if (!identifier.trim() || !password.trim()) {
      setError("Please enter both your College ID / Email and Password.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("http://127.0.0.1:8000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          identifier: identifier.trim(),
          password,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.detail || "Invalid credentials. Please try again.");
      } else {
        setStatusMessage(`Welcome back, ${result.user.full_name}!`);
        if (onLoginSuccess) onLoginSuccess(result.user);
      }
    } catch {
      setError("Backend server not reachable yet. Check FastAPI on port 8000.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setResetError("");
    setResetSuccess("");

    if (!newPassword.trim() || !confirmPassword.trim()) {
      setResetError("Please enter and confirm your new password.");
      return;
    }

    if (password && newPassword === password) {
      setResetError("New password cannot be the same as your existing password.");
      return;
    }

    if (!passwordChecks.minLength) {
      setResetError("Password must be at least 8 characters long.");
      return;
    }
    if (!passwordChecks.hasUpper) {
      setResetError("Password must include at least one uppercase letter (A-Z).");
      return;
    }
    if (!passwordChecks.hasLower) {
      setResetError("Password must include at least one lowercase letter (a-z).");
      return;
    }
    if (!passwordChecks.hasNumber) {
      setResetError("Password must include at least one number (0-9).");
      return;
    }
    if (!passwordChecks.hasSpecial) {
      setResetError("Password must include at least one special character (e.g. @, #, $, !).");
      return;
    }

    if (newPassword !== confirmPassword) {
      setResetError("New Password and Confirm New Password do not match.");
      return;
    }

    setResetLoading(true);
    try {
      const response = await fetch("http://127.0.0.1:8000/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          identifier: identifier.trim(),
          old_password: password,
          new_password: newPassword,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setResetError(result.detail || "Could not reset password.");
      } else {
        setResetSuccess("Password updated successfully!");
        setPassword("");
        setTimeout(() => {
          closeResetCard();
          setStatusMessage("Password reset complete. Sign in with your new password.");
        }, 1100);
      }
    } catch {
      setResetError("Backend server not reachable yet. Check FastAPI on port 8000.");
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="login-viewport">
      {/* Text-only Home Back Button */}
      <button
        type="button"
        className="home-back-btn"
        onClick={onNavigateHome}
      >
        Home <span aria-hidden="true">←</span>
      </button>

      {/* Decorative Background Sparkles */}
      <div className="bg-sparkles" aria-hidden="true">
        <span className="sparkle s1">✦</span>
        <span className="sparkle s2">✦</span>
        <span className="sparkle s3">✦</span>
        <span className="sparkle s4">✦</span>
      </div>

      {/* Left Floating Checklist Card */}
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

      {/* Left & Right Ambient Equalizer Soundbars */}
      <div className="eq-bars eq-left" aria-hidden="true">
        {[16, 28, 20, 42, 26, 56, 34, 22, 30, 14].map((h, i) => (
          <span
            key={i}
            style={{
              height: `${h}px`,
              animationDelay: `${i * 0.14}s`,
            }}
          />
        ))}
      </div>

      <div className="eq-bars eq-right" aria-hidden="true">
        {[14, 32, 48, 24, 58, 36, 22, 40, 26, 16].map((h, i) => (
          <span
            key={i}
            style={{
              height: `${h}px`,
              animationDelay: `${i * 0.16}s`,
            }}
          />
        ))}
      </div>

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
          EXISTING LOGIN CARD (Always Remains Visible Underneath)
         ============================================================ */}
      <main className="login-card">
        {/* Left Voice Identity Panel */}
        <section className="login-left">
          <div className="brand-copy">
            <h2 className="brand-tagline">Speak Freely. Resolve Faster.</h2>
            <p className="brand-subtext">
              Multilingual Voice &amp; Text Campus Resolution Desk
            </p>
          </div>

          {/* 3D-Styled Teal Studio Microphone with Slow Outward Sound Waves */}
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

        {/* Right Form Panel */}
        <section className="login-right">
          <form className="login-form" onSubmit={handleLoginSubmit} noValidate>
            {/* Select Role */}
            <div className="field-group">
              <label htmlFor="role-select" className="field-label">
                Select Role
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
            </div>

            {/* College ID / Email */}
            <div className="field-group">
              <label htmlFor="identifier-input" className="field-label">
                College ID / Email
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
                  placeholder="Enter USN, Emp ID, or SVCE email"
                  className="field-control"
                  autoComplete="username"
                />
              </div>
            </div>

            {/* Password */}
            <div className="field-group">
              <div className="label-row">
                <label htmlFor="password-input" className="field-label">
                  Password
                </label>
                <button
                  type="button"
                  className="forgot-link"
                  onClick={openResetCard}
                >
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
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="field-control"
                  autoComplete="current-password"
                />
              </div>
            </div>

            {error && <p className="form-feedback form-error">{error}</p>}
            {statusMessage && <p className="form-feedback form-info">{statusMessage}</p>}

            {/* Peach Coral Sign In CTA */}
            <button type="submit" className="signin-btn" disabled={loading}>
              <span>{loading ? "Signing In..." : "Sign In"}</span>
              <span className="btn-arrow" aria-hidden="true">→</span>
            </button>

            {/* Register Link */}
            <p className="register-prompt">
              New to Swara?{" "}
              <button
                type="button"
                className="register-link"
                onClick={onNavigateRegister}
              >
                Register
              </button>
            </p>
          </form>
        </section>
      </main>

      {/* ============================================================
          RESET PASSWORD POPUP CARD (Opens Over Existing Login Page)
         ============================================================ */}
      {showResetCard && (
        <div
          className="reset-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeResetCard();
          }}
        >
          <section
            className="reset-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-heading"
          >
            {/* Decorative Inner Card Corner Waves */}
            <svg
              className="reset-corner-wave reset-wave-tl"
              viewBox="0 0 320 140"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                fill="#72D6D1"
                fillOpacity="0.65"
                d="M0,0 L280,0 C220,45 140,35 90,78 C50,112 22,105 0,115 Z"
              />
              <path
                fill="#BEEFEA"
                fillOpacity="0.55"
                d="M0,0 L320,0 C250,65 170,60 115,105 C65,135 25,130 0,140 Z"
              />
            </svg>

            <svg
              className="reset-corner-wave reset-wave-br"
              viewBox="0 0 420 150"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                fill="#BCECE8"
                fillOpacity="0.6"
                d="M420,150 L40,150 C130,115 210,125 290,75 C345,40 385,25 420,20 Z"
              />
              <path
                fill="#5EC7C4"
                fillOpacity="0.72"
                d="M420,150 L120,150 C205,125 275,125 340,82 C378,56 402,45 420,40 Z"
              />
            </svg>

            {/* Top-Right Close Button */}
            <button
              type="button"
              className="reset-close-btn"
              onClick={closeResetCard}
              aria-label="Close reset password card"
            >
              ✕
            </button>

            <div className="reset-content">
              <h2 id="reset-heading" className="reset-title">
                Reset Password
              </h2>
              <p className="reset-subtitle">Enter your new password below</p>

              <form className="reset-form" onSubmit={handleResetSubmit} noValidate>
                {/* New Password */}
                <div className="reset-input-shell">
                  <span className="input-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <rect x="5" y="11" width="14" height="10" rx="2.5" />
                      <path d="M8 11V7C8 4.8 9.8 3 12 3C14.2 3 16 4.8 16 7V11" strokeLinecap="round" />
                    </svg>
                  </span>
                  <input
                    type={showNewPass ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New Password"
                    className="field-control"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="eye-toggle-btn"
                    onClick={() => setShowNewPass((prev) => !prev)}
                    aria-label={showNewPass ? "Hide new password" : "Show new password"}
                  >
                    {showNewPass ? (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                        <path d="M2 12C4.5 7.5 8 5.5 12 5.5C16 5.5 19.5 7.5 22 12C19.5 16.5 16 18.5 12 18.5C8 18.5 4.5 16.5 2 12Z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                        <path d="M3 3L21 21" strokeLinecap="round" />
                        <path d="M10.6 5.7C11.1 5.6 11.5 5.5 12 5.5C16 5.5 19.5 7.5 22 12C21.1 13.6 20 15 18.7 16" strokeLinecap="round" />
                        <path d="M6.6 7.6C4.8 8.8 3.3 10.3 2 12C4.5 16.5 8 18.5 12 18.5C13.9 18.5 15.6 18 17.2 17.1" strokeLinecap="round" />
                        <path d="M9.9 9.9C9.3 10.4 9 11.2 9 12C9 13.7 10.3 15 12 15C12.8 15 13.6 14.7 14.1 14.1" strokeLinecap="round" />
                      </svg>
                    )}
                  </button>
                </div>

                {/* Confirm New Password */}
                <div className="reset-input-shell">
                  <span className="input-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <rect x="5" y="11" width="14" height="10" rx="2.5" />
                      <path d="M8 11V7C8 4.8 9.8 3 12 3C14.2 3 16 4.8 16 7V11" strokeLinecap="round" />
                    </svg>
                  </span>
                  <input
                    type={showConfirmPass ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm New Password"
                    className="field-control"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="eye-toggle-btn"
                    onClick={() => setShowConfirmPass((prev) => !prev)}
                    aria-label={showConfirmPass ? "Hide confirm password" : "Show confirm password"}
                  >
                    {showConfirmPass ? (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                        <path d="M2 12C4.5 7.5 8 5.5 12 5.5C16 5.5 19.5 7.5 22 12C19.5 16.5 16 18.5 12 18.5C8 18.5 4.5 16.5 2 12Z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                        <path d="M3 3L21 21" strokeLinecap="round" />
                        <path d="M10.6 5.7C11.1 5.6 11.5 5.5 12 5.5C16 5.5 19.5 7.5 22 12C21.1 13.6 20 15 18.7 16" strokeLinecap="round" />
                        <path d="M6.6 7.6C4.8 8.8 3.3 10.3 2 12C4.5 16.5 8 18.5 12 18.5C13.9 18.5 15.6 18 17.2 17.1" strokeLinecap="round" />
                        <path d="M9.9 9.9C9.3 10.4 9 11.2 9 12C9 13.7 10.3 15 12 15C12.8 15 13.6 14.7 14.1 14.1" strokeLinecap="round" />
                      </svg>
                    )}
                  </button>
                </div>

                {resetError && <p className="form-feedback form-error">{resetError}</p>}
                {resetSuccess && <p className="form-feedback form-info">{resetSuccess}</p>}

                <button type="submit" className="reset-submit-btn" disabled={resetLoading}>
                  {resetLoading ? "Resetting..." : "Reset Password"}
                </button>

                <button
                  type="button"
                  className="back-to-login-link"
                  onClick={closeResetCard}
                >
                  Back to Login
                </button>
              </form>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}