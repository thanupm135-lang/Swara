import React, { useState } from "react";
import LandingPage from "./LandingPage";
import LoginPage from "./Loginpage";

function App() {
  const [page, setPage] = useState("landing");

  return (
    <>
      {page === "landing" && (
        <LandingPage onGetStarted={() => setPage("login")} />
      )}
      {page === "login" && (
        <LoginPage
          onNavigateHome={() => setPage("landing")}
          onNavigateRegister={() => setPage("register")}
          onNavigateForgotPassword={() => setPage("forgot")}
          onLoginSuccess={(user) => console.log("Logged in:", user)}
        />
      )}
      
    </>
  );
}

export default App;