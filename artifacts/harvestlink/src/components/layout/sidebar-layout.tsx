import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { 
  Leaf, 
  LayoutDashboard, 
  Store, 
  PlusCircle, 
  Stethoscope, 
  Users, 
  LineChart,
  Menu,
  LogOut,
  ClipboardCheck
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/hooks/use-auth";
import { Badge } from "@/components/ui/badge";

const NAV_ITEMS = {
  farmer: [
    { href: "/", label: "Farmer Home", icon: LayoutDashboard },
    { href: "/diagnose", label: "AI Crop Diagnosis", icon: Stethoscope },
    { href: "/list", label: "Post Produce", icon: PlusCircle },
    { href: "/market", label: "Find Buyers", icon: Store },
    { href: "/prices", label: "Market Prices", icon: LineChart },
  ],
  buyer: [
    { href: "/", label: "Buyer Home", icon: LayoutDashboard },
    { href: "/market", label: "Available Produce", icon: Store },
    { href: "/prices", label: "Price Intelligence", icon: LineChart },
    { href: "/farmers", label: "Farmer Directory", icon: Users },
  ],
  officer: [
    { href: "/", label: "Officer Console", icon: LayoutDashboard },
    { href: "/farmers", label: "Farmer Registry", icon: Users },
    { href: "/diagnose", label: "Assist Diagnosis", icon: Stethoscope },
    { href: "/prices", label: "Market Monitoring", icon: LineChart },
    { href: "/market", label: "Listings Review", icon: ClipboardCheck },
  ],
};

export function SidebarLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const navItems = NAV_ITEMS[user?.role as keyof typeof NAV_ITEMS] ?? NAV_ITEMS.farmer;

  const NavLinks = () => (
    <nav className="space-y-1 p-4">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = location === item.href;
        return (
          <Link key={item.href} href={item.href}>
            <div
              className={`flex items-center gap-3 px-3 py-2.5 rounded-md cursor-pointer transition-colors ${
                isActive 
                  ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" 
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
              }`}
              data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </div>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-[100dvh] bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-sidebar border-r border-sidebar-border shrink-0 fixed inset-y-0 left-0">
        <div className="h-16 flex items-center px-6 border-b border-sidebar-border">
          <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer">
              <div className="bg-sidebar-primary p-1.5 rounded-md">
                <Leaf className="w-5 h-5 text-sidebar-primary-foreground" />
              </div>
              <span className="font-serif font-bold text-xl text-sidebar-foreground tracking-tight">HarvestLink</span>
            </div>
          </Link>
        </div>
        <div className="flex-1 overflow-y-auto">
          <NavLinks />
        </div>
        <div className="p-4 border-t border-sidebar-border">
          {user ? (
            <div className="flex flex-col space-y-3">
              <div className="flex items-center gap-3 px-2">
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-sidebar-foreground">{user.displayName}</span>
                  <Badge variant="outline" className="mt-1 w-fit capitalize bg-background/10 text-[10px] py-0">{user.role}</Badge>
                </div>
              </div>
              <Button variant="ghost" className="w-full justify-start text-sidebar-foreground/80 hover:text-sidebar-foreground hover:bg-sidebar-accent/50" onClick={logout}>
                <LogOut className="w-4 h-4 mr-2" />
                Sign out
              </Button>
              <div className="text-[10px] text-sidebar-foreground/40 px-2 mt-2">
                USAII Global AI Hackathon
              </div>
            </div>
          ) : (
            <div className="text-xs text-sidebar-foreground/60 px-3">
              USAII Global AI Hackathon
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-16 bg-sidebar border-b border-sidebar-border z-50 flex items-center justify-between px-4">
        <Link href="/">
          <div className="flex items-center gap-2 cursor-pointer">
            <div className="bg-sidebar-primary p-1 rounded-md">
              <Leaf className="w-4 h-4 text-sidebar-primary-foreground" />
            </div>
            <span className="font-serif font-bold text-lg text-sidebar-foreground">HarvestLink</span>
          </div>
        </Link>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="text-sidebar-foreground">
              <Menu className="w-6 h-6" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 p-0 bg-sidebar border-r-sidebar-border flex flex-col">
            <div className="h-16 flex items-center px-6 border-b border-sidebar-border shrink-0">
              <span className="font-serif font-bold text-xl text-sidebar-foreground">Menu</span>
            </div>
            <div className="flex-1 overflow-y-auto">
              <NavLinks />
            </div>
            <div className="p-4 border-t border-sidebar-border shrink-0">
              {user ? (
                <div className="flex flex-col space-y-3">
                  <div className="flex items-center gap-3 px-2">
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-sidebar-foreground">{user.displayName}</span>
                      <Badge variant="outline" className="mt-1 w-fit capitalize bg-background/10 text-[10px] py-0">{user.role}</Badge>
                    </div>
                  </div>
                  <Button variant="ghost" className="w-full justify-start text-sidebar-foreground/80 hover:text-sidebar-foreground hover:bg-sidebar-accent/50" onClick={logout}>
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign out
                  </Button>
                </div>
              ) : null}
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {/* Main Content */}
      <main className="flex-1 md:pl-64 pt-16 md:pt-0">
        <div className="h-full">
          {children}
        </div>
      </main>
    </div>
  );
}
