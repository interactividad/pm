"use client";

import { useEffect, useState } from "react";
import { KanbanBoard } from "@/components/KanbanBoard";
import { LoginForm } from "@/components/LoginForm";

export default function Home() {
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    setAuthenticated(sessionStorage.getItem("pm-session") === "active");
  }, []);

  const handleLogin = (username: string, password: string) => {
    if (username === "user" && password === "password") {
      sessionStorage.setItem("pm-session", "active");
      setAuthenticated(true);
      return true;
    }
    return false;
  };

  const handleLogout = () => {
    sessionStorage.removeItem("pm-session");
    setAuthenticated(false);
  };

  return authenticated ? (
    <KanbanBoard onLogout={handleLogout} />
  ) : (
    <LoginForm onLogin={handleLogin} />
  );
}
