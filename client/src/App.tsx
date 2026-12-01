import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Header } from "@/components/Header";
import { useState, useEffect } from "react";
import Home from "@/pages/Home";
import Dashboard from "@/pages/Dashboard";
import Portal from "@/pages/Portal";
import Admin from "@/pages/Admin";
import AdminAuth from "@/pages/AdminAuth";
import NotFound from "@/pages/not-found";

function AdminProtected() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const isAuth = localStorage.getItem("tbt_admin_authenticated") === "true";
    setIsAuthenticated(isAuth);
    setIsLoading(false);
  }, []);

  if (isLoading) {
    return null;
  }

  if (!isAuthenticated) {
    return <AdminAuth onAuthenticate={() => setIsAuthenticated(true)} />;
  }

  return <Admin />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/portal" component={Portal} />
      <Route path="/admin" component={AdminProtected} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="min-h-screen flex flex-col">
          <Header />
          <main className="flex-1">
            <Router />
          </main>
        </div>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
