import { EyeIcon } from "../EyeIcon";

export default function ForgotPassword({
  closeResetCard,
  resetIdentifier,
  setResetIdentifier,
  currentPassword,
  setCurrentPassword,
  newPassword,
  setNewPassword,
  showNewPass,
  setShowNewPass,
  confirmPassword,
  setConfirmPassword,
  showConfirmPass,
  setShowConfirmPass,
  resetError,
  resetLoading,
  handleResetSubmit,
}) {
  return (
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
              <p className="reset-subtitle">Enter your current password and confirm your new password.</p>

              <form className="reset-form" onSubmit={handleResetSubmit} noValidate>
                <div className="reset-input-shell">
                  <input
                    value={resetIdentifier}
                    onChange={(e) => setResetIdentifier(e.target.value)}
                    placeholder="Email or account ID"
                    aria-label="Email or account ID"
                    className="field-control"
                    autoComplete="username"
                  />
                </div>
                <div className="reset-input-shell">
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Current Password"
                    aria-label="Current password"
                    className="field-control"
                    autoComplete="current-password"
                  />
                </div>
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
                    <EyeIcon visible={showNewPass} />
                  </button>
                </div>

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
                    <EyeIcon visible={showConfirmPass} />
                  </button>
                </div>

                {resetError && <p className="form-feedback form-error">{resetError}</p>}
                <p className="reset-subtitle">Forgot your current password? Contact your local administrator.</p>

                <button type="submit" className="reset-submit-btn" disabled={resetLoading}>
                  {resetLoading ? "Resetting..." : "Reset Password"}
                </button>

                <button type="button" className="back-to-login-link" onClick={closeResetCard}>
                  Back to Login
                </button>
              </form>
            </div>
          </section>
        </div>
  );
}
