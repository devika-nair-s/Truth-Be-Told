import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Lock } from "lucide-react";

interface AdminAuthProps {
  onAuthenticate: () => void;
}

export default function AdminAuth({ onAuthenticate }: AdminAuthProps) {
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Simulate small delay for UX
    await new Promise(resolve => setTimeout(resolve, 300));

    if (password === "TBTmumbaihacks") {
      localStorage.setItem("tbt_admin_authenticated", "true");
      setPassword("");
      onAuthenticate();
      toast({
        title: "Authenticated",
        description: "Welcome to Admin Dashboard",
      });
    } else {
      toast({
        title: "Incorrect Password",
        description: "The password you entered is incorrect. Try again.",
        variant: "destructive",
      });
      setPassword("");
    }

    setIsSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted flex items-center justify-center px-4">
      <Card className="w-full max-w-md p-8">
        <div className="space-y-6">
          <div className="space-y-2 text-center">
            <div className="flex justify-center mb-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Lock className="h-6 w-6 text-primary" />
              </div>
            </div>
            <h1 className="text-2xl font-bold">Admin Access</h1>
            <p className="text-muted-foreground">
              Enter the password to access the admin dashboard
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium">
                Password
              </label>
              <Input
                id="password"
                type="password"
                placeholder="Enter admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isSubmitting}
                data-testid="input-admin-password"
              />
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={isSubmitting || !password}
              data-testid="button-admin-submit"
            >
              {isSubmitting ? "Authenticating..." : "Access Admin Dashboard"}
            </Button>
          </form>

          <div className="text-center text-sm text-muted-foreground">
            Unauthorized access is prohibited
          </div>
        </div>
      </Card>
    </div>
  );
}
