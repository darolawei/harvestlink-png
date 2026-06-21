import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarLayout } from "@/components/layout/sidebar-layout";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { Spinner } from "@/components/ui/spinner";
import NotFound from "@/pages/not-found";

import Dashboard from "@/pages/dashboard";
import Market from "@/pages/market";
import PostListing from "@/pages/post-listing";
import Diagnose from "@/pages/diagnose";
import Farmers from "@/pages/farmers";
import Prices from "@/pages/prices";
import Login from "@/pages/login";
import Register from "@/pages/register";

const queryClient = new QueryClient();

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex h-[100dvh] w-full items-center justify-center">
        <Spinner className="size-10" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Redirect to="/login" />;
  }

  return (
    <SidebarLayout>
      <Component />
    </SidebarLayout>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/" component={() => <ProtectedRoute component={Dashboard} />} />
      <Route path="/market" component={() => <ProtectedRoute component={Market} />} />
      <Route path="/list" component={() => <ProtectedRoute component={PostListing} />} />
      <Route path="/diagnose" component={() => <ProtectedRoute component={Diagnose} />} />
      <Route path="/farmers" component={() => <ProtectedRoute component={Farmers} />} />
      <Route path="/prices" component={() => <ProtectedRoute component={Prices} />} />
      <Route component={() => (
        <SidebarLayout>
          <NotFound />
        </SidebarLayout>
      )} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
            <Toaster />
          </AuthProvider>
        </WouterRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
