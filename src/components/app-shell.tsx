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

const linkClass = "group flex items-center gap-3 rounded-xl px-3.5 py-3 text-[13px] font-semibold tracking-[0.01em] text-sidebar-foreground/75 transition-all duration-200 hover:bg-white/80 hover:text-foreground hover:shadow-sm";
const activeClass = "bg-white text-primary shadow-[0_4px_18px_-8px_rgba(48,72,140,0.25)] ring-1 ring-primary/10 hover:bg-white";

function NavList({ onNavigate, onAdminLogin, onCustomerLogin }: { onNavigate?: () => void; onAdminLogin: () => void; onCustomerLogin: () => void }) {
  const signOut = useSignOut();
  const email = useAuthEmail();
  const admin = !!email && isAllowedEmail(email);
  return (
    <div className="flex h-full flex-col py-3">
      <button
        type="button"
        onClick={() => { if (!email) { onNavigate?.(); onAdminLogin(); } }}
        className="mb-5 flex min-h-[88px] items-center gap-3 rounded-2xl bg-white/75 px-3 py-3 text-left shadow-sm ring-1 ring-black/[0.03]"
        aria-label={email ? "iPad Service" : "iPad Service Anmeldung"}
      >
        <img src={logo.url} alt="" className="h-14 w-14 shrink-0 object-contain object-center p-1 transition-transform active:scale-95" />
        <span>
          <span className="block text-[17px] font-bold leading-tight tracking-tight">iPad Service</span>
          {email && <span className="block text-xs text-success">{admin ? "Admin angemeldet" : "Kunde angemeldet"}</span>}
        </span>
      </button>
      <nav className="flex-1 space-y-1 overflow-y-auto px-1">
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
      <div className="mb-3 space-y-1 border-t border-sidebar-border/70 px-1 pt-4">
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
  const email = useAuthEmail();
  const location = useLocation();
  const navigate = useNavigate();
  const admin = !!email && isAllowedEmail(email);
  useEffect(() => { const check = async () => { const { data } = await supabase.auth.getSession(); if (!isAllowedEmail(data.session?.user.email ?? "") && location.pathname !== "/reparatur-anfrage" && location.pathname !== "/mein-konto") navigate({ to: "/reparatur-anfrage", replace: true }); }; void check(); const { data } = supabase.auth.onAuthStateChange((_event, session) => { if (!isAllowedEmail(session?.user.email ?? "") && location.pathname !== "/reparatur-anfrage" && location.pathname !== "/mein-konto") navigate({ to: "/reparatur-anfrage", replace: true }); }); return () => data.subscription.unsubscribe(); }, [location.pathname, navigate]);
  const navProps = { onAdminLogin: () => setAdminLogin(true), onCustomerLogin: () => setCustomerLogin(true) };
  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-primary/[0.055] via-background to-background">
      <aside className="fixed inset-y-0 left-0 hidden w-[272px] border-r border-sidebar-border/70 bg-sidebar/90 px-4 shadow-[8px_0_40px_-32px_rgba(30,50,100,0.25)] backdrop-blur-2xl lg:block">
        <NavList {...navProps} />
      </aside>
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border/70 bg-background/85 px-4 shadow-sm backdrop-blur-2xl lg:hidden">
        <button type="button" onClick={() => setOpen(true)} className="rounded-xl p-2.5 text-foreground/80 transition-colors hover:bg-primary/10" aria-label="Menü öffnen">
          <Menu className="h-5 w-5" />
        </button>
        <button type="button" onClick={() => !email && setAdminLogin(true)} className="flex items-center gap-2.5" aria-label="iPad Service Anmeldung">
          <img src={logo.url} alt="" className="h-11 w-11 shrink-0 object-contain object-center p-1" />
          <span className="text-[15px] font-bold tracking-tight">iPad Service</span>
        </button>
        {!email && (
          <Button size="sm" variant="outline" className="ml-auto rounded-full" onClick={() => setCustomerLogin(true)}>
            <UserRound /> Kunde
          </Button>
        )}
      </header>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-80 border-r border-sidebar-border/70 bg-sidebar/95 px-4 backdrop-blur-2xl">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <NavList onNavigate={() => setOpen(false)} {...navProps} />
        </SheetContent>
      </Sheet>
      <main className="lg:pl-[272px]">
        <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7 lg:px-10 lg:py-9">
          <Outlet />
        </div>
      </main>
      <AdminLoginDialog open={adminLogin} onOpenChange={setAdminLogin} />
      <CustomerLoginDialog open={customerLogin} onOpenChange={setCustomerLogin} />
    </div>
  );
}
