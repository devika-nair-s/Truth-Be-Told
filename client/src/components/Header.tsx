import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "./ThemeToggle";
import { RealTimeIndicator } from "./RealTimeIndicator";
import { Shield } from "lucide-react";

export function Header() {
  const [location] = useLocation();

  const navItems = [
    { path: "/", label: "Home" },
    { path: "/dashboard", label: "Dashboard" },
    { path: "/portal", label: "Portal" },
    { path: "/admin", label: "Admin" },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link href="/">
          <div className="flex items-center gap-2 hover-elevate px-3 py-2 rounded-md transition-all cursor-pointer" data-testid="link-home">
            <Shield className="h-6 w-6 text-primary" aria-hidden="true" />
            <span className="font-bold text-xl">TruthBeTold</span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => (
            <Button
              key={item.path}
              asChild
              variant={location === item.path ? "secondary" : "ghost"}
              className={location === item.path ? "font-semibold" : ""}
              data-testid={`link-${item.label.toLowerCase()}`}
            >
              <Link href={item.path}>
                {item.label}
              </Link>
            </Button>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          {(location === "/dashboard" || location === "/admin") && <RealTimeIndicator />}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
