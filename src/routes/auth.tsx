import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { signIn, signUp } from "@/lib/api/auth.functions";
import { setSignedIn, useAuth } from "@/hooks/useAuth";
import { errorMessage } from "@/lib/errors";

type AuthSearch = { mode?: "login" | "register" | undefined };

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): AuthSearch => ({
    mode: search["mode"] === "register" ? "register" : "login",
  }),
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Login or Register — Theresa Foundation" },
      {
        name: "description",
        content:
          "Sign in to your Theresa Foundation donor account to track donations, receipts and supporter t-shirt orders.",
      },
      { property: "og:title", content: "Login or Register — Theresa Foundation" },
      {
        property: "og:description",
        content: "Access your donor dashboard, receipts and t-shirt orders.",
      },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { mode } = Route.useSearch();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (user) navigate({ to: "/dashboard" });
  }, [user, navigate]);

  async function login(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const signedIn = await signIn({
        data: { email: String(fd.get("email")), password: String(fd.get("password")) },
      });
      setSignedIn(signedIn);
    } catch (error) {
      toast.error(errorMessage(error));
      return;
    } finally {
      setBusy(false);
    }
    toast.success("Welcome back!");
    navigate({ to: "/dashboard" });
  }

  async function register(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const created = await signUp({
        data: {
          email: String(fd.get("email")),
          password: String(fd.get("password")),
          full_name: String(fd.get("full_name")),
        },
      });
      setSignedIn(created);
    } catch (error) {
      toast.error(errorMessage(error));
      return;
    } finally {
      setBusy(false);
    }
    toast.success("Account created. Welcome!");
    navigate({ to: "/dashboard" });
  }

  return (
    <SiteLayout>
      <section className="container-page flex justify-center py-10 sm:py-16">
        <Card className="w-full max-w-md p-5 sm:p-8">
          <h1 className="text-2xl font-bold">Donor account</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track your donations, receipts and t-shirt orders.
          </p>

          <Tabs
            value={mode ?? "login"}
            onValueChange={(v) =>
              void navigate({
                to: "/auth",
                search: { mode: v === "register" ? "register" : "login" },
                replace: true,
              })
            }
            className="mt-6"
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Login</TabsTrigger>
              <TabsTrigger value="register">Register</TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <form className="space-y-4 pt-4" onSubmit={login}>
                <div className="space-y-2">
                  <Label htmlFor="login-email">Email</Label>
                  <Input id="login-email" name="email" type="email" autoComplete="email" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="login-password">Password</Label>
                  <PasswordInput
                    id="login-password"
                    autoComplete="current-password"
                    show={showPassword}
                    onToggle={() => setShowPassword((v) => !v)}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? "Signing in…" : "Sign in"}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="register">
              <form className="space-y-4 pt-4" onSubmit={register}>
                <div className="space-y-2">
                  <Label htmlFor="reg-name">Full name</Label>
                  <Input id="reg-name" name="full_name" autoComplete="name" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reg-email">Email</Label>
                  <Input id="reg-email" name="email" type="email" autoComplete="email" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reg-password">Password</Label>
                  <PasswordInput
                    id="reg-password"
                    autoComplete="new-password"
                    minLength={6}
                    show={showPassword}
                    onToggle={() => setShowPassword((v) => !v)}
                  />
                  <p className="text-xs text-muted-foreground">At least 6 characters.</p>
                </div>
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? "Creating account…" : "Create account"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </Card>
      </section>
    </SiteLayout>
  );
}

function PasswordInput({
  id,
  autoComplete,
  minLength,
  show,
  onToggle,
}: {
  id: string;
  autoComplete: string;
  minLength?: number;
  show: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="relative">
      <Input
        id={id}
        name="password"
        type={show ? "text" : "password"}
        autoComplete={autoComplete}
        minLength={minLength}
        className="pr-10"
        required
      />
      <button
        type="button"
        onClick={onToggle}
        aria-label={show ? "Hide password" : "Show password"}
        aria-pressed={show}
        className="absolute inset-y-0 right-0 grid w-10 place-items-center rounded-r-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}
