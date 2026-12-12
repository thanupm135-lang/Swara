import React from "react";
import "./Landingpage.css";

function LandingPage({ onGetStarted }) {
  const languages = [
    "ಕನ್ನಡ",
    "हिंदी",
    "English",
    "తెలుగు",
    "தமிழ்",
  ];

  return (
    <div className="landing-page">
      {/* RIGHT EDGE DECORATIVE WAVES (Flush to right viewport edge) */}
      <div className="right-decoration">
        <svg viewBox="0 0 420 620" preserveAspectRatio="none">
          {/* Outer soft mint-teal wave */}
          <path
            d="M420 0 C260 15 160 120 115 230 C70 340 130 475 275 545 C340 578 385 598 420 615 Z"
            fill="#9DE2D5"
            opacity="0.72"
          />
          {/* Middle turquoise wave */}
          <path
            d="M420 95 C305 105 220 190 190 285 C160 380 215 475 335 520 C375 535 400 545 420 555 Z"
            fill="#43C2B7"
            opacity="0.45"
          />
          {/* Inner ocean-teal wave */}
          <path
            d="M420 195 C345 205 285 265 270 335 C255 405 305 465 385 492 C402 498 412 502 420 505 Z"
            fill="#087F8C"
            opacity="0.26"
          />
        </svg>
      </div>

      {/* TOP-RIGHT LOGIN BUTTON */}
      <header className="landing-header">
        <button type="button" className="login-button" onClick={onGetStarted}>
          Login <span>→</span>
        </button>
      </header>

      {/* MAIN CONTENT */}
      <main className="landing-main">
        {/* LEFT CONTENT */}
        <section className="landing-left">
          <h1 className="main-heading">
            Your Voice,
            <br />
            Our <span>Priority</span>
          </h1>

          <p className="landing-description">
            Raise complaints in your language,
            <br />
            let us handle the rest!
          </p>

          <button
            type="button"
            className="get-started-button"
            onClick={onGetStarted}
          >
            Get Started <span>→</span>
          </button>
        </section>

        {/* RIGHT ILLUSTRATION */}
        <section className="landing-right">
          <div className="illustration-stage">
            {/* VOICE WAVE BUBBLE */}
            <div className="voice-bubble">
              <svg viewBox="0 0 180 70">
                <g stroke="#087F8C" strokeWidth="7" strokeLinecap="round">
                  <path d="M12 35 V35" />
                  <path d="M28 23 V47" />
                  <path d="M43 30 V40" />
                  <path d="M58 17 V53" />
                  <path d="M73 8 V62" />
                  <path d="M88 24 V46" />
                  <path d="M103 15 V55" />
                  <path d="M118 7 V63" />
                  <path d="M133 25 V45" />
                  <path d="M148 17 V53" />
                  <path d="M163 35 V35" />
                </g>
              </svg>
            </div>

            {/* MICROPHONE */}
            <div className="microphone-circle">
              <svg viewBox="0 0 100 120">
                <rect
                  x="35"
                  y="8"
                  width="30"
                  height="65"
                  rx="15"
                  fill="#087F8C"
                />
                <path
                  d="M20 55 V60 C20 100 80 100 80 60 V55"
                  stroke="#087F8C"
                  strokeWidth="8"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M50 94 V112 M30 112 H70"
                  stroke="#087F8C"
                  strokeWidth="8"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M50 20 V35"
                  stroke="#E6FAF8"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            {/* BOY IMAGE */}
            <div className="boy-container">
              <img
                src="/images/boy.png"
                alt="Student using mobile phone"
                className="boy-image"
              />
            </div>

            {/* THREE LINES ABOVE BOY'S HEAD */}
            <div className="head-lines">
              <span></span>
              <span></span>
              <span></span>
            </div>

            {/* SMALL STAR */}
            <div className="decorative-star">✦</div>

            {/* FLOATING DETAILS */}
            <div className="floating-details detail-one">〰</div>
            <div className="floating-details detail-two">·</div>
            <div className="floating-details detail-three">〰</div>

            {/* 3D MEGAPHONE, CLIPBOARD & RAISE ISSUE BADGE */}
            <div className="megaphone-container">
              <div className="report-pill-badge">
                <span className="report-alert-dot">!</span>
                <span className="report-pill-text">Raise Issue / Report</span>
              </div>

              <div className="megaphone-circle">
                <svg viewBox="0 0 180 150" className="megaphone-svg">
                  <defs>
                    <linearGradient id="cone3D" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#E4F2F1" />
                      <stop offset="22%" stopColor="#FFFFFF" />
                      <stop offset="55%" stopColor="#E8F4F3" />
                      <stop offset="85%" stopColor="#B8D5D2" />
                      <stop offset="100%" stopColor="#94BAB6" />
                    </linearGradient>

                    <linearGradient id="tealCylinder" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#5CD3C8" />
                      <stop offset="25%" stopColor="#26A69A" />
                      <stop offset="65%" stopColor="#087F8C" />
                      <stop offset="100%" stopColor="#0E4B52" />
                    </linearGradient>

                    <linearGradient id="frontRim3D" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#7DE0D6" />
                      <stop offset="45%" stopColor="#1B9AAA" />
                      <stop offset="100%" stopColor="#0D4F56" />
                    </linearGradient>

                    <linearGradient id="innerCavity" x1="0%" y1="0%" x2="100%" y2="15%">
                      <stop offset="0%" stopColor="#0B3E44" />
                      <stop offset="45%" stopColor="#1A6E78" />
                      <stop offset="85%" stopColor="#77C9C1" />
                      <stop offset="100%" stopColor="#D6F3F0" />
                    </linearGradient>

                    <linearGradient id="handle3D" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#1E6B73" />
                      <stop offset="45%" stopColor="#14565B" />
                      <stop offset="100%" stopColor="#0B373B" />
                    </linearGradient>

                    <filter id="soft3DShadow" x="-15%" y="-15%" width="135%" height="145%">
                      <feDropShadow dx="0" dy="7" stdDeviation="4.5" floodColor="#14565B" floodOpacity="0.22" />
                    </filter>
                  </defs>

                  <g filter="url(#soft3DShadow)">
                    <path
                      d="M49 84 C49 84 53 114 55 121 C57 128 63 131 69 129.5 L74 128 C79.5 126.5 82 121 80 114.5 L73 82 Z"
                      fill="url(#handle3D)"
                    />
                    <path
                      d="M55 88 L60 118"
                      stroke="#43C2B7"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      opacity="0.55"
                    />
                    <ellipse cx="61" cy="83" rx="14" ry="6" fill="#0E4B52" />
                    <path
                      d="M15 58 C12 58 10 64 10 71 C10 78 12 84 15 84 L28 86 L28 56 Z"
                      fill="url(#handle3D)"
                    />
                    <ellipse cx="14" cy="71" rx="4" ry="13" fill="#2A858E" />
                    <path
                      d="M26 55 C23 55 21 62 21 71 C21 80 23 87 26 87 L48 92 C45 92 43 82 43 71 C43 60 45 50 48 50 Z"
                      fill="url(#tealCylinder)"
                    />
                    <path
                      d="M46 50 C43 50 41 60 41 71 C41 82 43 92 46 92 L117 116 L117 26 Z"
                      fill="url(#cone3D)"
                    />
                    <path
                      d="M48 54 L111 33 L111 45 L48 61 Z"
                      fill="#FFFFFF"
                      opacity="0.75"
                    />
                    <path
                      d="M47 86 L112 108 L112 114 L46 91 Z"
                      fill="#7EA6A2"
                      opacity="0.35"
                    />
                    <ellipse
                      cx="119"
                      cy="71"
                      rx="14"
                      ry="48"
                      fill="url(#frontRim3D)"
                    />
                    <ellipse
                      cx="120.5"
                      cy="71"
                      rx="10.5"
                      ry="41"
                      fill="url(#innerCavity)"
                    />
                    <ellipse
                      cx="116"
                      cy="71"
                      rx="4.5"
                      ry="13"
                      fill="url(#tealCylinder)"
                    />
                    <ellipse
                      cx="115"
                      cy="69"
                      rx="2"
                      ry="7"
                      fill="#9DE2D5"
                      opacity="0.7"
                    />
                  </g>

                  <path
                    d="M140 46 Q155 71 140 96"
                    stroke="#1D8A96"
                    strokeWidth="6"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d="M153 33 Q173 71 153 109"
                    stroke="#53C9BE"
                    strokeWidth="5.5"
                    strokeLinecap="round"
                    fill="none"
                  />
                </svg>
              </div>

              {/* CLIPBOARD NOTIFICATION */}
              <div className="megaphone-notification">
                <svg viewBox="0 0 50 55">
                  <rect
                    x="8"
                    y="7"
                    width="34"
                    height="43"
                    rx="6"
                    fill="#E6FAF8"
                    stroke="#087F8C"
                    strokeWidth="3"
                  />
                  <rect
                    x="17"
                    y="3"
                    width="16"
                    height="9"
                    rx="3"
                    fill="#087F8C"
                  />
                  <path
                    d="M16 23 H34 M16 30 H34 M16 37 H29"
                    stroke="#087F8C"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="notification-check">✓</span>
              </div>
            </div>

            {/* LANGUAGE SELECTION */}
            <div className="language-list">
              {languages.map((language, index) => (
                <div className="language-pill" key={index}>
                  {language}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* BOTTOM WAVES */}
      <div className="bottom-waves">
        <svg viewBox="0 0 1440 180" preserveAspectRatio="none">
          <path
            d="M0 50 C150 -10 230 150 430 105 C620 55 680 5 850 55 C1050 125 1160 115 1440 5 V180 H0 Z"
            fill="#9DE2D5"
          />
          <path
            d="M0 90 C170 10 250 180 470 120 C650 65 750 45 920 95 C1110 155 1250 100 1440 45 V180 H0 Z"
            fill="#43C2B7"
          />
          <path
            d="M0 125 C160 50 250 180 460 145 C650 105 730 75 900 125 C1100 185 1250 125 1440 85 V180 H0 Z"
            fill="#087F8C"
            opacity="0.8"
          />
        </svg>
      </div>
    </div>
  );
}

export default LandingPage;