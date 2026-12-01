import { useState, useEffect } from "react";

const ADMIN_AUTH_KEY = "tbt_admin_authenticated";
const ADMIN_PASSWORD = "TBTmumbaihacks";

export function useAdminAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check if already authenticated from localStorage
    const isAuth = localStorage.getItem(ADMIN_AUTH_KEY) === "true";
    setIsAuthenticated(isAuth);
    setIsLoading(false);
  }, []);

  const authenticate = (password: string): boolean => {
    if (password === ADMIN_PASSWORD) {
      localStorage.setItem(ADMIN_AUTH_KEY, "true");
      setIsAuthenticated(true);
      return true;
    }
    return false;
  };

  const logout = () => {
    localStorage.removeItem(ADMIN_AUTH_KEY);
    setIsAuthenticated(false);
  };

  return { isAuthenticated, isLoading, authenticate, logout };
}
