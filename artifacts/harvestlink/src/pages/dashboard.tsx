import { useGetImpactStats, useGetRecentActivity, useListWeatherAlerts, useListMarketPrices } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Activity, Sprout, TrendingUp, Users, CloudAlert, CheckCircle2, ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { formatDistanceToNow } from "date-fns";
import { useAuth } from "@/hooks/use-auth";

const roleContent = {
  farmer: {
    title: "Farmer Home",
    description: "Diagnose crop problems, post available produce, and check prices before selling.",
    actions: [
      { href: "/diagnose", label: "Diagnose crop issue", detail: "Use live camera AI for pest and disease support." },
      { href: "/list", label: "Post produce", detail: "List surplus crops for buyers and markets." },
      { href: "/prices", label: "Check prices", detail: "Compare current market prices before transport." },
    ],
    panelTitle: "Farmer Toolkit",
    panelItems: ["AI photo diagnosis", "Market price checks", "Buyer discovery", "Produce listing"],
  },
  buyer: {
    title: "Buyer Home",
    description: "Find available crops, compare prices, and connect with reliable farmer suppliers.",
    actions: [
      { href: "/market", label: "Browse produce", detail: "See active crop listings across PNG regions." },
      { href: "/farmers", label: "Find farmers", detail: "Review farmer profiles and crop specializations." },
      { href: "/prices", label: "Price intelligence", detail: "Track price movement before purchasing." },
    ],
    panelTitle: "Buyer Toolkit",
    panelItems: ["Supply discovery", "Farmer directory", "Price comparison", "Regional availability"],
  },
  officer: {
    title: "Officer Console",
    description: "Monitor farmer activity, support diagnosis, and watch food security signals by region.",
    actions: [
      { href: "/farmers", label: "Review farmers", detail: "See registered farmers and crop coverage." },
      { href: "/diagnose", label: "Assist diagnosis", detail: "Use AI to support field extension work." },
      { href: "/market", label: "Review listings", detail: "Monitor supply and surplus movement." },
    ],
    panelTitle: "Officer Toolkit",
    panelItems: ["Farmer registry", "AI-assisted diagnosis", "Weather alerts", "Market monitoring"],
  },
} as const;

export default function Dashboard() {
  const { user } = useAuth();
  const role = user?.role === "buyer" || user?.role === "officer" ? user.role : "farmer";
  const content = roleContent[role];
  const { data: stats, isLoading: statsLoading } = useGetImpactStats();
  const { data: activity, isLoading: activityLoading } = useGetRecentActivity();
  const { data: weather, isLoading: weatherLoading } = useListWeatherAlerts();
  const { data: prices, isLoading: pricesLoading } = useListMarketPrices();

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="font-serif text-4xl font-bold text-foreground tracking-tight">{content.title}</h1>
          <p className="text-muted-foreground mt-1 text-lg">{content.description}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {content.actions.map((action) => (
          <Link key={action.href} href={action.href}>
            <Card className="border-border shadow-sm cursor-pointer transition-colors hover:border-primary/50 hover:bg-muted/30">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center justify-between">
                  {action.label}
                  <ArrowRight className="h-4 w-4 text-primary" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{action.detail}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {weather && weather.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {weather.map((alert) => (
            <Alert key={alert.id} variant={alert.severity === 'high' ? 'destructive' : 'default'} className="bg-card">
              <CloudAlert className="h-4 w-4" />
              <AlertTitle className="font-semibold">{alert.alertType} - {alert.region}</AlertTitle>
              <AlertDescription className="text-sm mt-1">
                {alert.message}
              </AlertDescription>
            </Alert>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title="Farmers Connected" 
          value={stats?.totalFarmers} 
          loading={statsLoading} 
          icon={<Users className="w-5 h-5 text-primary" />}
        />
        <StatCard 
          title="Active Listings" 
          value={stats?.activeListings} 
          loading={statsLoading} 
          icon={<Sprout className="w-5 h-5 text-primary" />}
        />
        <StatCard 
          title="Food Moved (kg)" 
          value={stats?.totalKgConnected?.toLocaleString()} 
          loading={statsLoading} 
          icon={<Activity className="w-5 h-5 text-primary" />}
        />
        <StatCard 
          title="Avg Price Increase" 
          value={stats?.avgPriceImprovement ? `+${stats.avgPriceImprovement}%` : undefined} 
          loading={statsLoading} 
          icon={<TrendingUp className="w-5 h-5 text-primary" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2 border-border shadow-sm">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Live updates from the HarvestLink network</CardDescription>
          </CardHeader>
          <CardContent>
            {activityLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full rounded-md" />)}
              </div>
            ) : activity && activity.length > 0 ? (
              <div className="space-y-4">
                {activity.map((item) => (
                  <div key={item.id} className="flex items-start gap-4 p-4 rounded-lg bg-muted/50 border border-muted-border">
                    <div className="mt-1 bg-background p-2 rounded-full border border-border">
                      {item.type === 'listing_created' && <Sprout className="w-4 h-4 text-primary" />}
                      {item.type === 'listing_sold' && <CheckCircle2 className="w-4 h-4 text-secondary" />}
                      {item.type === 'diagnosis_completed' && <Activity className="w-4 h-4 text-accent-foreground" />}
                      {item.type === 'price_alert' && <TrendingUp className="w-4 h-4 text-chart-4" />}
                      {item.type === 'farmer_joined' && <Users className="w-4 h-4 text-primary" />}
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{item.description}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs bg-background">{item.region}</Badge>
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">No recent activity.</div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-8">
          <Card className="border-border shadow-sm">
            <CardHeader>
              <CardTitle>{content.panelTitle}</CardTitle>
              <CardDescription>Role-specific features available after login</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {content.panelItems.map((item) => (
                  <div key={item} className="flex items-center gap-3 rounded-md border border-border/50 bg-muted/30 p-3">
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                    <span className="text-sm font-medium">{item}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex justify-between items-center">
                <CardTitle>Market Snapshot</CardTitle>
                <Link href="/prices" className="text-sm font-medium text-primary hover:underline flex items-center">
                  View all <ArrowRight className="w-3 h-3 ml-1" />
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {pricesLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full rounded-md" />)}
                </div>
              ) : prices && prices.length > 0 ? (
                <div className="space-y-3">
                  {prices.slice(0, 5).map((price) => (
                    <div key={price.id} className="flex justify-between items-center p-3 rounded-md bg-muted/30 border border-border/50">
                      <div>
                        <div className="font-medium text-sm">{price.cropType}</div>
                        <div className="text-xs text-muted-foreground">{price.market}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold text-primary">K{price.pricePerKg.toFixed(2)}/kg</div>
                        {price.trend === 'up' && <span className="text-xs text-chart-2 font-medium flex items-center justify-end"><TrendingUp className="w-3 h-3 mr-1"/> Rising</span>}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4 text-muted-foreground">No price data available.</div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, loading, icon }: { title: string, value?: string | number, loading: boolean, icon: React.ReactNode }) {
  return (
    <Card className="border-border shadow-sm overflow-hidden relative">
      <div className="absolute top-0 right-0 p-4 opacity-20">{icon}</div>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-24" />
        ) : (
          <div className="text-3xl font-bold tracking-tight text-foreground">{value || '0'}</div>
        )}
      </CardContent>
    </Card>
  );
}
