import { useEffect, useState } from "react";
import { Link, Outlet, useNavigate, useLocation } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  LayoutDashboard, Users, Wrench, ShoppingBag, Package, Repeat, BarChart3, Settings, LogOut, Menu, UserRound, UserCircle,
} from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { AdminLoginDialog, CustomerLoginDialog } from "@/components/login-dialogs";
import { isAllowedEmail } from "@/lib/app";
import logo from "@/assets/ipad-service-logo.png.asset.json";

const nav = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/kunden", label: "Kunden", icon: Users },
  { to: "/auftraege", label: "Aufträge", icon: Wrench },
  { to: "/reparaturanfragen", label: "Reparaturanfragen", icon: Wrench },
  { to: "/verkaeufe", label: "Verkäufe", icon: ShoppingBag },
  { to: "/produkte", label: "Produkte", icon: Package },
  { to: "/pfand", label: "Pfandverwaltung", icon: Repeat },
  { to: "/statistiken", label: "Statistiken", icon: BarChart3 },
  { to: "/einstellungen", label: "Einstellungen", icon: Settings },
] as const;

export function useAuthEmail() {
  const [email, setEmail] = useState<string | null>(null);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setEmail(data.session?.user.email ?? null));
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setEmail(session?.user.email ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  return email;
}

export function useSignOut() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/dashboard", replace: true });
  };
}

const linkClass = "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent";
const activeClass = "bg-card text-primary shadow-card hover:bg-card";

function NavList({ onNavigate, onAdminLogin, onCustomerLogin }: { onNavigate?: () => void; onAdminLogin: () => void; onCustomerLogin: () => void }) {
  const signOut = useSignOut();
  const email = useAuthEmail();
  const admin = !!email && isAllowedEmail(email);
  return (
    <div className="flex h-full flex-col">
      <button
        type="button"
        onClick={() => { if (!email) { onNavigate?.(); onAdminLogin(); } }}
        className="flex items-center gap-3 rounded-xl px-3 py-4 text-left"
        aria-label={email ? "iPad Service" : "iPad Service Anmeldung"}
      >
        <img src={logo.url} alt="" className="h-9 w-9 transition-transform active:scale-90" />
        <span>
          <span className="block text-lg font-semibold leading-tight tracking-tight">iPad Service</span>
          {email && <span className="block text-xs text-success">{admin ? "Admin angemeldet" : "Kunde angemeldet"}</span>}
        </span>
      </button>
      <nav className="mt-2 flex-1 space-y-1 overflow-y-auto">
        {(admin ? nav : [{ to: "/reparatur-anfrage", label: "Reparatur anfragen", icon: Wrench }]).map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to as any} onClick={onNavigate} className={linkClass} activeProps={{ className: activeClass }}>
            <Icon className="h-[18px] w-[18px]" />
            {label}
          </Link>
        ))}
        {email && !admin && (
          <Link to="/mein-konto" onClick={onNavigate} className={linkClass} activeProps={{ className: activeClass }}>
            <UserCircle className="h-[18px] w-[18px]" />
            Mein Konto
          </Link>
        )}
      </nav>
      <div className="mb-3 space-y-1 border-t pt-3">
        {email ? (
          <button type="button" onClick={() => { onNavigate?.(); void signOut(); }} className={`${linkClass} w-full text-destructive hover:bg-destructive-soft`}>
            <LogOut className="h-[18px] w-[18px]" />
            Abmelden
          </button>
        ) : (
          <Button variant="outline" className="w-full rounded-xl" onClick={() => { onNavigate?.(); onCustomerLogin(); }}>
            <UserRound /> Kundenanmeldung
          </Button>
        )}
      </div>
    </div>
  );
}

export function AppShell() {
  const [open, setOpen] = useState(false);
  const [adminLogin, setAdminLogin] = useState(false);
  const [customerLogin, setCustomerLogin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const email = useAuthEmail();
  const location = useLocation();
  const navigate = useNavigate();
  const admin = !!email && isAllowedEmail(email);
  useEffect(() => { const check = async () => { const { data } = await supabase.auth.getSession(); setAuthReady(true); if (!isAllowedEmail(data.session?.user.email ?? "") && location.pathname !== "/reparatur-anfrage" && location.pathname !== "/mein-konto") navigate({ to: "/reparatur-anfrage", replace: true }); }; void check(); const { data } = supabase.auth.onAuthStateChange((_event, session) => { setAuthReady(true); if (!isAllowedEmail(session?.user.email ?? "") && location.pathname !== "/reparatur-anfrage" && location.pathname !== "/mein-konto") navigate({ to: "/reparatur-anfrage", replace: true }); }); return () => data.subscription.unsubscribe(); }, [location.pathname, navigate]);
  const navProps = { onAdminLogin: () => setAdminLogin(true), onCustomerLogin: () => setCustomerLogin(true) };
  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-sidebar-border bg-sidebar px-3 lg:block">
        <NavList {...navProps} />
      </aside>
      <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/85 px-3 backdrop-blur-xl lg:hidden">
        <button type="button" onClick={() => setOpen(true)} className="rounded-lg p-2 hover:bg-muted" aria-label="Menü öffnen">
          <Menu className="h-5 w-5" />
        </button>
        <button type="button" onClick={() => !email && setAdminLogin(true)} className="flex items-center gap-2" aria-label="iPad Service Anmeldung">
          <img src={logo.url} alt="" className="h-7 w-7" />
          <span className="font-semibold">iPad Service</span>
        </button>
        {!email && (
          <Button size="sm" variant="outline" className="ml-auto rounded-full" onClick={() => setCustomerLogin(true)}>
            <UserRound /> Kunde
          </Button>
        )}
      </header>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 bg-sidebar px-3">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <NavList onNavigate={() => setOpen(false)} {...navProps} />
        </SheetContent>
      </Sheet>
      <main className="lg:pl-64">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
          <Outlet />
        </div>
      </main>
      <AdminLoginDialog open={adminLogin} onOpenChange={setAdminLogin} />
      <CustomerLoginDialog open={customerLogin} onOpenChange={setCustomerLogin} />
    </div>
  );
}
