import { useMemo } from "react";
import { useLocation } from "wouter";
import { ArrowRight, Building2, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth";
import { useListUsers } from "@workspace/api-client-react";

export default function LoginPage() {
  const { loginAs } = useAuth();
  const { data: users = [] } = useListUsers();
  const [, setLocation] = useLocation();

  const demoAccounts = useMemo(
    () => users.filter((user) => user.role === "admin" || user.role === "user"),
    [users],
  );

  const handleLogin = (email: string, destination: string) => {
    loginAs(email);
    setLocation(destination);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 py-10">
      <div className="grid w-full max-w-6xl gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-[2rem] border border-border bg-card/80 p-8 shadow-sm backdrop-blur lg:p-12">
          <Badge variant="outline" className="mb-5 border-primary/20 bg-primary/10 text-primary">
            Production-Shaped Demo
          </Badge>
          <h1 className="max-w-xl font-display text-5xl font-bold tracking-tight text-foreground">
            Run customer operations and admin control from separate workspaces.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground">
            This demo now behaves like a real multi-role logistics portal: account-scoped shipments, tickets, invoices,
            addresses, and a dedicated admin console for support and operations.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-border bg-background/70 p-5">
              <Building2 className="mb-4 h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold">Customer Portal</h2>
              <p className="mt-2 text-sm text-muted-foreground">Track shipments, manage addresses, raise tickets, and monitor billing.</p>
            </div>
            <div className="rounded-2xl border border-border bg-background/70 p-5">
              <ShieldCheck className="mb-4 h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold">Admin Console</h2>
              <p className="mt-2 text-sm text-muted-foreground">Oversee customers, update shipment statuses, and resolve support queues.</p>
            </div>
          </div>
        </div>

        <Card className="border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-2xl font-display">Choose a demo account</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {demoAccounts.map((account) => {
              const destination = account.role === "admin" ? "/admin" : "/";
              return (
                <div key={account.id} className="rounded-2xl border border-border bg-background/70 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-base font-semibold">{account.name}</p>
                      <p className="text-sm text-muted-foreground">{account.email}</p>
                    </div>
                    <Badge variant="secondary" className="capitalize">
                      {account.role}
                    </Badge>
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground">
                    {account.role === "admin" ? account.department : account.company}
                  </p>
                  <Button className="mt-4 w-full justify-between bg-primary text-primary-foreground" onClick={() => handleLogin(account.email, destination)}>
                    Continue as {account.role === "admin" ? "admin" : "customer"}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
