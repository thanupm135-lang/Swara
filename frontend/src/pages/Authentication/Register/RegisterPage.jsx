import { EyeIcon } from "../EyeIcon";

// 12-lobe scalloped rosette path centered at (240, 174) for the checkmark badge
const rosettePath = (() => {
  const cx = 240;
  const cy = 174;
  const lobes = 12;
  const rOuter = 39;
  const rInner = 33;
  const steps = 120;
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const r = rInner + ((rOuter - rInner) * (1 + Math.cos(lobes * a))) / 2;
    const x = (cx + r * Math.cos(a)).toFixed(2);
    const y = (cy + r * Math.sin(a)).toFixed(2);
    d += i === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`;
  }
  return `${d} Z`;
})();

// Multi-layer 3D extrusion offsets (creates sculpted thick 3D isometric ribbons)
const depthSteps = [14, 12, 10, 8, 6, 4, 2];

// ALL 3 WAVES IN SYNCHRONIZED IN-PHASE MOTION (UP -> DOWN -> UP -> DOWN -> UP -> FLOW INTO CARD)
const waveTealPath =
  "M82 212 C104 208, 120 122, 140 122 C160 122, 172 194, 190 194 C208 194, 220 48, 240 48 C260 48, 272 224, 292 224 C312 224, 326 86, 348 86 C366 86, 378 148, 402 140 L468 122";

const waveCoralPath =
  "M96 226 C118 222, 134 140, 154 140 C174 140, 186 212, 204 212 C222 212, 234 72, 254 72 C274 72, 286 240, 306 240 C326 240, 340 104, 362 104 C380 104, 392 162, 416 154 L468 138";

const waveGlassPath =
  "M56 198 L88 184 C112 178, 132 154, 152 154 C172 154, 184 222, 204 222 C224 222, 236 92, 256 92 C276 92, 288 232, 308 232 C328 232, 342 120, 364 120 C382 120, 394 170, 418 162 L468 148";

export default function RegisterPage({
  regRole,
  setRegRole,
  fullName,
  setFullName,
  email,
  setEmail,
  collegeId,
  setCollegeId,
  department,
  setDepartment,
  regPassword,
  setRegPassword,
  regConfirmPassword,
  setRegConfirmPassword,
  showRegPass,
  setShowRegPass,
  showRegConfirmPass,
  setShowRegConfirmPass,
  regError,
  existingEmail,
  signInToExistingAccount,
  regSuccess,
  regLoading,
  switchToLogin,
  handleRegisterSubmit,
}) {
  return (
<main className="register-split-wrapper">
          {/* Left Side: 5 Close Language Speech Bubbles + 3 Synchronized In-Phase 3D Ribbons Flowing Into Card */}
          <section className="register-open-visual" aria-hidden="true">
            {/* 5 Separate White Rounded Language Pills Positioned Close to the 3D Waves */}
            <div className="lang-bubbles-layer">
              <span className="lang-pill-bubble lb-en">English</span>
              <span className="lang-pill-bubble lb-kn">ಕನ್ನಡ</span>
              <span className="lang-pill-bubble lb-hi">हिन्दी</span>
              <span className="lang-pill-bubble lb-te">తెలుగు</span>
              <span className="lang-pill-bubble lb-ta">தமிழ்</span>
            </div>

            {/* 3D Isometric Layered Curved Ribbons Flowing Left-to-Right Into Registration Card */}
            <div className="acoustic-stage">
              <svg viewBox="0 0 470 340" fill="none">
                <defs>
                  {/* Soft Isometric Base Shadow */}
                  <filter id="isoPlateShadow" x="-25%" y="-25%" width="150%" height="150%">
                    <feGaussianBlur in="SourceAlpha" stdDeviation="11" />
                    <feOffset dx="0" dy="14" result="offsetblur" />
                    <feComponentTransfer>
                      <feFuncA type="linear" slope="0.20" />
                    </feComponentTransfer>
                    <feMerge>
                      <feMergeNode />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>

                  {/* 3D Ribbon Cast Shadow */}
                  <filter id="ribbon3dShadow" x="-25%" y="-25%" width="150%" height="150%">
                    <feGaussianBlur in="SourceAlpha" stdDeviation="6" />
                    <feOffset dx="3" dy="11" result="offsetblur" />
                    <feComponentTransfer>
                      <feFuncA type="linear" slope="0.25" />
                    </feComponentTransfer>
                    <feMerge>
                      <feMergeNode />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>

                  {/* Rosette Medallion Drop Shadow */}
                  <filter id="rosetteShadow" x="-35%" y="-35%" width="170%" height="170%">
                    <feDropShadow dx="-3" dy="9" stdDeviation="6" floodColor="#0B4C54" floodOpacity="0.32" />
                  </filter>

                  {/* Circular Glass Sphere Shadow */}
                  <filter id="sphereShadow" x="-35%" y="-35%" width="170%" height="170%">
                    <feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#0D5961" floodOpacity="0.22" />
                  </filter>

                  {/* Isometric Frosted Glass Base Plate Gradients */}
                  <linearGradient id="glassBaseTop" x1="40" y1="155" x2="415" y2="308" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="rgba(255, 255, 255, 0.88)" />
                    <stop offset="50%" stopColor="rgba(218, 246, 244, 0.66)" />
                    <stop offset="100%" stopColor="rgba(164, 223, 223, 0.64)" />
                  </linearGradient>
                  <linearGradient id="glassBaseLeft" x1="34" y1="228" x2="225" y2="318" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#B8EAE7" />
                    <stop offset="100%" stopColor="#77C7CA" />
                  </linearGradient>
                  <linearGradient id="glassBaseRight" x1="225" y1="318" x2="416" y2="228" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#65BCC0" />
                    <stop offset="100%" stopColor="#A6E0DF" />
                  </linearGradient>

                  {/* Back Ocean Teal 3D Curved Ribbon */}
                  <linearGradient id="tealSideDepth" x1="80" y1="45" x2="440" y2="250" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#0A5A63" />
                    <stop offset="55%" stopColor="#127C87" />
                    <stop offset="100%" stopColor="#094D55" />
                  </linearGradient>
                  <linearGradient id="tealFrontBevel" x1="80" y1="40" x2="440" y2="245" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#6CE0E2" />
                    <stop offset="45%" stopColor="#1F9EA9" />
                    <stop offset="100%" stopColor="#4BC7CE" />
                  </linearGradient>

                  {/* Middle Peach Coral 3D Curved Ribbon */}
                  <linearGradient id="coralSideDepth" x1="95" y1="75" x2="445" y2="240" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#D45F55" />
                    <stop offset="50%" stopColor="#E36F65" />
                    <stop offset="100%" stopColor="#BF4E44" />
                  </linearGradient>
                  <linearGradient id="coralFrontBevel" x1="95" y1="70" x2="445" y2="235" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#FFC2B9" />
                    <stop offset="45%" stopColor="#FF8E84" />
                    <stop offset="100%" stopColor="#FFB5AC" />
                  </linearGradient>

                  {/* Front Translucent Frosted Ribbon */}
                  <linearGradient id="frontGlassRibbon" x1="55" y1="145" x2="450" y2="185" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="rgba(255, 255, 255, 0.86)" />
                    <stop offset="50%" stopColor="rgba(218, 248, 247, 0.56)" />
                    <stop offset="100%" stopColor="rgba(255, 255, 255, 0.88)" />
                  </linearGradient>

                  {/* Rosette Checkmark Medallion Gradients */}
                  <linearGradient id="rosetteTealBody" x1="205" y1="136" x2="275" y2="210" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#77E3E1" />
                    <stop offset="55%" stopColor="#2FAEB5" />
                    <stop offset="100%" stopColor="#16848D" />
                  </linearGradient>
                  <radialGradient id="rosetteCoralCore" cx="38%" cy="32%" r="68%">
                    <stop offset="0%" stopColor="#FFB8AE" />
                    <stop offset="60%" stopColor="#FF897F" />
                    <stop offset="100%" stopColor="#E4655B" />
                  </radialGradient>

                  {/* Circular Glass Sphere Gradient */}
                  <radialGradient id="glassSphereFill" cx="32%" cy="28%" r="72%">
                    <stop offset="0%" stopColor="rgba(255, 255, 255, 0.94)" />
                    <stop offset="55%" stopColor="rgba(228, 250, 248, 0.72)" />
                    <stop offset="85%" stopColor="rgba(186, 236, 235, 0.68)" />
                    <stop offset="100%" stopColor="rgba(255, 255, 255, 0.92)" />
                  </radialGradient>
                </defs>

                {/* =========================================================
                    1. ISOMETRIC ROUNDED FROSTED GLASS BASE PLATE
                   ========================================================= */}
                <g filter="url(#isoPlateShadow)">
                  <path
                    d="M36 226 Q32 230 40 234 L218 314 Q224 317 230 314 L230 324 Q224 327 218 324 L40 244 Q32 240 36 234 Z"
                    fill="url(#glassBaseLeft)"
                  />
                  <path
                    d="M414 226 Q418 230 410 234 L230 314 Q224 317 218 314 L218 324 Q224 327 230 324 L410 244 Q418 240 414 234 Z"
                    fill="url(#glassBaseRight)"
                  />
                  <path
                    d="M218 150 Q224 147 230 150 L410 224 Q417 228 410 232 L230 312 Q224 315 218 312 L40 232 Q33 228 40 224 Z"
                    fill="url(#glassBaseTop)"
                    stroke="rgba(255, 255, 255, 0.96)"
                    strokeWidth="2.2"
                  />
                  <path
                    d="M224 156 L392 226 L296 268 L128 196 Z"
                    fill="rgba(255, 255, 255, 0.35)"
                  />
                </g>

                {/* =========================================================
                    2. THREE SYNCHRONIZED IN-PHASE 3D RIBBONS FLOWING INTO CARD
                   ========================================================= */}
                <g className="floating-3d-ribbons">
                  {/* A. WAVE 1 — OCEAN TEAL 3D SCULPTED RIBBON */}
                  <g filter="url(#ribbon3dShadow)">
                    {depthSteps.map((d) => (
                      <path
                        key={`teal-depth-${d}`}
                        d={waveTealPath}
                        stroke="url(#tealSideDepth)"
                        strokeWidth="22"
                        strokeLinecap="butt"
                        strokeLinejoin="round"
                        transform={`translate(${d}, ${Math.round(d * 0.55)})`}
                      />
                    ))}
                    <path
                      d={waveTealPath}
                      stroke="url(#tealFrontBevel)"
                      strokeWidth="21"
                      strokeLinecap="butt"
                      strokeLinejoin="round"
                    />
                    <path
                      d={waveTealPath}
                      stroke="rgba(202, 253, 251, 0.78)"
                      strokeWidth="3.2"
                      strokeLinecap="butt"
                      strokeLinejoin="round"
                      transform="translate(0, -4)"
                    />
                  </g>

                  {/* B. WAVE 2 — PEACH CORAL 3D SCULPTED RIBBON */}
                  <g filter="url(#ribbon3dShadow)">
                    {depthSteps.map((d) => (
                      <path
                        key={`coral-depth-${d}`}
                        d={waveCoralPath}
                        stroke="url(#coralSideDepth)"
                        strokeWidth="20"
                        strokeLinecap="butt"
                        strokeLinejoin="round"
                        transform={`translate(${d}, ${Math.round(d * 0.55)})`}
                      />
                    ))}
                    <path
                      d={waveCoralPath}
                      stroke="url(#coralFrontBevel)"
                      strokeWidth="19"
                      strokeLinecap="butt"
                      strokeLinejoin="round"
                    />
                    <path
                      d={waveCoralPath}
                      stroke="rgba(255, 238, 234, 0.82)"
                      strokeWidth="3.2"
                      strokeLinecap="butt"
                      strokeLinejoin="round"
                      transform="translate(0, -4)"
                    />
                  </g>

                  {/* C. WAVE 3 — TRANSLUCENT FROSTED GLASS 3D RIBBON */}
                  <g>
                    <path
                      d={waveGlassPath}
                      stroke="rgba(130, 198, 202, 0.45)"
                      strokeWidth="15"
                      strokeLinecap="butt"
                      strokeLinejoin="round"
                      transform="translate(6, 4)"
                    />
                    <path
                      d={waveGlassPath}
                      stroke="url(#frontGlassRibbon)"
                      strokeWidth="14"
                      strokeLinecap="butt"
                      strokeLinejoin="round"
                    />
                    <path
                      d={waveGlassPath}
                      stroke="rgba(255, 255, 255, 0.92)"
                      strokeWidth="2.4"
                      strokeLinecap="butt"
                      strokeLinejoin="round"
                      transform="translate(0, -3.5)"
                    />
                  </g>

                  {/* D. CENTER SCALLOPED TEAL & CORAL CHECKMARK BADGE */}
                  <g className="rosette-badge-pulse" filter="url(#rosetteShadow)">
                    <path
                      d={rosettePath}
                      fill="#106971"
                      transform="translate(-6, 4)"
                    />
                    <path
                      d={rosettePath}
                      fill="url(#rosetteTealBody)"
                      stroke="rgba(224, 252, 250, 0.85)"
                      strokeWidth="1.5"
                    />
                    <circle cx="240" cy="174" r="24.5" fill="url(#rosetteCoralCore)" />
                    <path
                      d="M229 174.5 L236.5 182 L252 165.5"
                      stroke="#FFFFFF"
                      strokeWidth="5.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                </g>

                {/* =========================================================
                    3. LOWER-RIGHT CIRCULAR GLASSMORPHISM VOICE SPHERE
                   ========================================================= */}
                <g filter="url(#sphereShadow)">
                  <circle
                    cx="342"
                    cy="218"
                    r="42"
                    fill="url(#glassSphereFill)"
                    stroke="rgba(255, 255, 255, 0.95)"
                    strokeWidth="2.5"
                  />
                  <ellipse
                    cx="328"
                    cy="200"
                    rx="14"
                    ry="7"
                    transform="rotate(-28 328 200)"
                    fill="rgba(255, 255, 255, 0.72)"
                  />

                  <g className="sphere-voice-bars">
                    <line className="sv-bar b1" x1="312" y1="218" x2="317" y2="218" stroke="#3AB7BF" strokeWidth="3.2" strokeLinecap="round" />
                    <line className="sv-bar b2" x1="322" y1="209" x2="322" y2="227" stroke="#1E9AA4" strokeWidth="3.2" strokeLinecap="round" />
                    <line className="sv-bar b3" x1="328" y1="202" x2="328" y2="234" stroke="#0E7F8A" strokeWidth="3.2" strokeLinecap="round" />
                    <line className="sv-bar b4" x1="334" y1="195" x2="334" y2="241" stroke="#5389B5" strokeWidth="3.2" strokeLinecap="round" />
                    <line className="sv-bar b5" x1="340" y1="190" x2="340" y2="246" stroke="#9B7EB5" strokeWidth="3.4" strokeLinecap="round" />
                    <line className="sv-bar b6" x1="346" y1="195" x2="346" y2="241" stroke="#D87D9C" strokeWidth="3.2" strokeLinecap="round" />
                    <line className="sv-bar b7" x1="352" y1="201" x2="352" y2="235" stroke="#F47C78" strokeWidth="3.2" strokeLinecap="round" />
                    <line className="sv-bar b8" x1="358" y1="208" x2="358" y2="228" stroke="#FF8A80" strokeWidth="3.2" strokeLinecap="round" />
                    <line className="sv-bar b9" x1="363" y1="213" x2="363" y2="223" stroke="#FFA59D" strokeWidth="3.2" strokeLinecap="round" />
                    <line className="sv-bar b10" x1="368" y1="218" x2="372" y2="218" stroke="#FFB5AE" strokeWidth="3.2" strokeLinecap="round" />
                  </g>
                </g>
              </svg>
            </div>
          </section>

          {/* Right Create Account Form Card */}
          <section className="register-form-card">
            <h1 className="register-title">Create Account</h1>
            <p className="register-subtitle">Join Smart Complaint Management System</p>

            <form className="register-form" onSubmit={handleRegisterSubmit} noValidate>
              {/* Role (Only Student & Staff) */}
              <div className="reg-field">
                <label htmlFor="reg-role" className="reg-label">Role</label>
                <div className="reg-input-shell">
                  <span className="input-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M22 10L12 5L2 10L12 15L22 10Z" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M6 12.5V16.5C6 18 8.7 19.5 12 19.5C15.3 19.5 18 18 18 16.5V12.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <select
                    id="reg-role"
                    value={regRole}
                    onChange={(e) => setRegRole(e.target.value)}
                    className="field-control select-control"
                  >
                    <option value="Student">Student</option>
                    <option value="Staff">Staff</option>
                  </select>
                  <span className="select-chevron" aria-hidden="true">
                    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M5 7.5L10 12.5L15 7.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </div>
              </div>

              {/* Full Name (Manual Entry) */}
              <div className="reg-field">
                <label htmlFor="reg-fullname" className="reg-label">Full Name</label>
                <div className="reg-input-shell">
                  <span className="input-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <circle cx="12" cy="8" r="4" />
                      <path d="M4.5 20C5.8 16.8 8.6 15 12 15C15.4 15 18.2 16.8 19.5 20" strokeLinecap="round" />
                    </svg>
                  </span>
                  <input
                    id="reg-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="field-control"
                  />
                </div>
              </div>

              {/* Email (Manual Entry) */}
              <div className="reg-field">
                <label htmlFor="reg-email" className="reg-label">Email</label>
                <div className="reg-input-shell">
                  <span className="input-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <rect x="3" y="5" width="18" height="14" rx="2.5" />
                      <path d="M3 7L12 13L21 7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <input
                    id="reg-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="field-control"
                  />
                </div>
              </div>

              {/* USN / Emp_ID (Manual Entry) */}
              <div className="reg-field">
                <label htmlFor="reg-id" className="reg-label">USN / Emp_ID</label>
                <div className="reg-input-shell">
                  <span className="input-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <rect x="3" y="5" width="18" height="14" rx="2.5" />
                      <circle cx="9" cy="11" r="2" />
                      <line x1="14" y1="10" x2="18" y2="10" strokeLinecap="round" />
                      <line x1="14" y1="14" x2="18" y2="14" strokeLinecap="round" />
                    </svg>
                  </span>
                  <input
                    id="reg-id"
                    type="text"
                    value={collegeId}
                    onChange={(e) => setCollegeId(e.target.value)}
                    placeholder="Enter your USN or Emp_ID"
                    className="field-control"
                  />
                </div>
              </div>

              {/* Dept (Manual Entry - No Dropdown) */}
              <div className="reg-field">
                <label htmlFor="reg-dept" className="reg-label">Dept</label>
                <div className="reg-input-shell">
                  <span className="input-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M3 10L12 4L21 10" strokeLinecap="round" strokeLinejoin="round" />
                      <line x1="6" y1="10" x2="6" y2="18" strokeLinecap="round" />
                      <line x1="10" y1="10" x2="10" y2="18" strokeLinecap="round" />
                      <line x1="14" y1="10" x2="14" y2="18" strokeLinecap="round" />
                      <line x1="18" y1="10" x2="18" y2="18" strokeLinecap="round" />
                      <line x1="3" y1="19" x2="21" y2="19" strokeLinecap="round" />
                    </svg>
                  </span>
                  <input
                    id="reg-dept"
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="Enter your department"
                    className="field-control"
                  />
                </div>
              </div>

              {/* Password (Manual Entry) */}
              <div className="reg-field">
                <label htmlFor="reg-pass" className="reg-label">Password</label>
                <div className="reg-input-shell">
                  <span className="input-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <rect x="5" y="11" width="14" height="10" rx="2.5" />
                      <path d="M8 11V7C8 4.8 9.8 3 12 3C14.2 3 16 4.8 16 7V11" strokeLinecap="round" />
                    </svg>
                  </span>
                  <input
                    id="reg-pass"
                    type={showRegPass ? "text" : "password"}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="••••••••"
                    className="field-control"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="eye-toggle-btn"
                    onClick={() => setShowRegPass((prev) => !prev)}
                    aria-label={showRegPass ? "Hide password" : "Show password"}
                  >
                    <EyeIcon visible={showRegPass} />
                  </button>
                </div>
              </div>

              {/* Confirm Password (Manual Entry) */}
              <div className="reg-field">
                <label htmlFor="reg-confirm-pass" className="reg-label">Confirm Password</label>
                <div className="reg-input-shell">
                  <span className="input-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <rect x="5" y="11" width="14" height="10" rx="2.5" />
                      <path d="M8 11V7C8 4.8 9.8 3 12 3C14.2 3 16 4.8 16 7V11" strokeLinecap="round" />
                    </svg>
                  </span>
                  <input
                    id="reg-confirm-pass"
                    type={showRegConfirmPass ? "text" : "password"}
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    placeholder="Confirm your password"
                    className="field-control"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="eye-toggle-btn"
                    onClick={() => setShowRegConfirmPass((prev) => !prev)}
                    aria-label={showRegConfirmPass ? "Hide confirm password" : "Show confirm password"}
                  >
                    <EyeIcon visible={showRegConfirmPass} />
                  </button>
                </div>
              </div>

              {regError && <p className="form-feedback form-error">{regError}</p>}
              {existingEmail && (
                <button type="button" className="register-link" onClick={signInToExistingAccount}>
                  Sign in with this email
                </button>
              )}
              {regSuccess && <p className="form-feedback form-info">{regSuccess}</p>}

              <button type="submit" className="reg-submit-btn" disabled={regLoading}>
                <span>{regLoading ? "Creating Account..." : "Register"}</span>
                <span className="btn-arrow" aria-hidden="true">→</span>
              </button>

              <p className="register-prompt">
                Already have an account?{" "}
                <button type="button" className="register-link" onClick={switchToLogin}>
                  Login
                </button>
              </p>
            </form>
          </section>
        </main>
  );
}
