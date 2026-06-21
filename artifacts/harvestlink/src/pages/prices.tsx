import { useMemo, useState } from "react";
import { useGetMarketAdvice, useListMarketPrices } from "@workspace/api-client-react";
import type { MarketPrice } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { BrainCircuit, MapPin, Minus, Search, TrendingDown, TrendingUp } from "lucide-react";
import { format } from "date-fns";

const roleCopy = {
  farmer: {
    title: "Farmer Market Prices",
    description: "Compare current prices across PNG and get AI-powered advice before selling your harvest.",
    tableTitle: "PNG Market Price Board",
    tableDescription: "Prices come from HarvestLink market records. Connect a live PNG market feed or officer uploads to keep this board current.",
  },
  buyer: {
    title: "Buyer Price Intelligence",
    description: "Compare PNG crop prices before reserving produce from farmers.",
    tableTitle: "Procurement Benchmarks",
    tableDescription: "Use these prices to compare farmer listings and plan buying by market.",
  },
  officer: {
    title: "Officer Market Monitoring",
    description: "Monitor price movement across PNG markets and identify farmer support needs.",
    tableTitle: "Regional Price Monitoring",
    tableDescription: "Track crop prices and trends for extension support and market reporting.",
  },
} as const;

type AdviceResult = {
  recommendation: string;
  estimatedRevenue: number;
  bestMarkets: string[];
  optimalTiming: string;
  transportTips?: string | null;
};

export default function Prices() {
  const { user } = useAuth();
  const role = user?.role === "buyer" || user?.role === "officer" ? user.role : "farmer";
  const copy = roleCopy[role];
  const { data: prices, isLoading } = useListMarketPrices();
  const getAdvice = useGetMarketAdvice();
  const [cropFilter, setCropFilter] = useState("all");
  const [marketFilter, setMarketFilter] = useState("");
  const [adviceQuery, setAdviceQuery] = useState({
    cropType: "",
    quantityKg: "",
    region: user?.region ?? "",
    targetMarket: "",
  });
  const [adviceResult, setAdviceResult] = useState<AdviceResult | null>(null);

  const crops = useMemo(() => uniqueValues(prices, "cropType"), [prices]);
  const markets = useMemo(() => uniqueValues(prices, "market"), [prices]);
  const filteredPrices = useMemo(() => {
    return (prices ?? []).filter((price) => {
      const matchesCrop = cropFilter === "all" || price.cropType === cropFilter;
      const matchesMarket = !marketFilter || price.market.toLowerCase().includes(marketFilter.toLowerCase());
      return matchesCrop && matchesMarket;
    });
  }, [cropFilter, marketFilter, prices]);
  const marketSummary = useMemo(() => buildMarketSummary(prices ?? []), [prices]);

  const handleGetAdvice = () => {
    if (!adviceQuery.cropType || !adviceQuery.quantityKg || !adviceQuery.region) return;

    getAdvice.mutate(
      {
        data: {
          cropType: adviceQuery.cropType,
          quantityKg: Number(adviceQuery.quantityKg),
          region: adviceQuery.region,
          ...(adviceQuery.targetMarket ? { targetMarket: adviceQuery.targetMarket } : {}),
        },
      },
      {
        onSuccess: (res) => setAdviceResult(res),
      },
    );
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="font-serif text-3xl font-bold text-foreground">{copy.title}</h1>
          <Badge variant="outline" className="capitalize">{role}</Badge>
        </div>
        <p className="text-muted-foreground mt-1">{copy.description}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <SummaryCard title="Markets Covered" value={marketSummary.marketCount} detail="PNG locations" loading={isLoading} />
        <SummaryCard title="Crops Tracked" value={marketSummary.cropCount} detail="active crop categories" loading={isLoading} />
        <SummaryCard title="Highest Benchmark" value={marketSummary.highestPrice} detail={marketSummary.highestMarket} loading={isLoading} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className={role === "farmer" ? "lg:col-span-2" : "lg:col-span-3"}>
          <Card className="border-border shadow-sm">
            <CardHeader className="bg-muted/30 border-b border-border/50">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <CardTitle>{copy.tableTitle}</CardTitle>
                  <CardDescription>{copy.tableDescription}</CardDescription>
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Select value={cropFilter} onValueChange={setCropFilter}>
                    <SelectTrigger className="w-full sm:w-[190px] bg-background">
                      <SelectValue placeholder="All crops" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All crops</SelectItem>
                      {crops.map((crop) => <SelectItem key={crop} value={crop}>{crop}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      className="pl-9 bg-background sm:w-[220px]"
                      placeholder="Filter market"
                      value={marketFilter}
                      onChange={(event) => setMarketFilter(event.target.value)}
                    />
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {isLoading ? (
                <div className="p-4 space-y-4">
                  {[1, 2, 3, 4, 5].map((item) => <Skeleton key={item} className="h-10 w-full" />)}
                </div>
              ) : filteredPrices.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-muted/20">
                      <TableRow>
                        <TableHead>Crop</TableHead>
                        <TableHead>Market</TableHead>
                        <TableHead className="text-right">Price per kg</TableHead>
                        <TableHead className="text-center">Trend</TableHead>
                        <TableHead className="text-right">Last Updated</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredPrices.map((price) => (
                        <TableRow key={price.id} className="hover:bg-muted/10">
                          <TableCell className="font-medium text-primary">{price.cropType}</TableCell>
                          <TableCell>
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                              {price.market}
                            </span>
                          </TableCell>
                          <TableCell className="text-right font-bold">K{price.pricePerKg.toFixed(2)}</TableCell>
                          <TableCell className="text-center">
                            <div className="flex justify-center">{getTrendIcon(price.trend)}</div>
                          </TableCell>
                          <TableCell className="text-right text-xs text-muted-foreground">
                            {format(new Date(price.updatedAt), "MMM d, yyyy")}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="p-8 text-center text-muted-foreground">No market prices match these filters.</div>
              )}
            </CardContent>
          </Card>
        </div>

        {role === "farmer" ? (
          <Card className="border-primary/20 shadow-md">
            <CardHeader className="border-b border-border/50 pb-4">
              <CardTitle className="flex items-center gap-2 text-xl font-serif">
                <BrainCircuit className="w-5 h-5 text-primary" />
                AI Sales Advice
              </CardTitle>
              <CardDescription>Get advice on where, when, and how to sell using current PNG price records.</CardDescription>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">Crop Type</label>
                  <Input
                    list="price-crops"
                    placeholder="e.g. Sweet Potato"
                    value={adviceQuery.cropType}
                    onChange={(event) => setAdviceQuery((prev) => ({ ...prev, cropType: event.target.value }))}
                  />
                  <datalist id="price-crops">
                    {crops.map((crop) => <option key={crop} value={crop} />)}
                  </datalist>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm font-medium mb-1 block">Quantity (kg)</label>
                    <Input
                      type="number"
                      min="1"
                      placeholder="kg"
                      value={adviceQuery.quantityKg}
                      onChange={(event) => setAdviceQuery((prev) => ({ ...prev, quantityKg: event.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1 block">Your Region</label>
                    <Input
                      placeholder="e.g. Highlands"
                      value={adviceQuery.region}
                      onChange={(event) => setAdviceQuery((prev) => ({ ...prev, region: event.target.value }))}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Target Market</label>
                  <Input
                    list="price-markets"
                    placeholder="Optional"
                    value={adviceQuery.targetMarket}
                    onChange={(event) => setAdviceQuery((prev) => ({ ...prev, targetMarket: event.target.value }))}
                  />
                  <datalist id="price-markets">
                    {markets.map((market) => <option key={market} value={market} />)}
                  </datalist>
                </div>
                <Button
                  className="w-full mt-2"
                  onClick={handleGetAdvice}
                  disabled={getAdvice.isPending || !adviceQuery.cropType || !adviceQuery.quantityKg || !adviceQuery.region}
                >
                  {getAdvice.isPending ? "Analyzing Markets..." : "Get Sales Advice"}
                </Button>
              </div>

              {adviceResult ? (
                <div className="mt-6 pt-6 border-t border-border animate-in fade-in slide-in-from-bottom-4">
                  <div className="bg-primary/5 border border-primary/20 rounded-md p-4 mb-4">
                    <h4 className="text-sm text-primary font-bold mb-1">Estimated Revenue</h4>
                    <p className="text-3xl font-bold font-serif">K{adviceResult.estimatedRevenue.toFixed(2)}</p>
                  </div>

                  <div className="space-y-4 text-sm">
                    <div>
                      <h4 className="font-semibold text-foreground mb-1">Recommendation</h4>
                      <p className="text-muted-foreground">{adviceResult.recommendation}</p>
                    </div>
                    <div>
                      <h4 className="font-semibold text-foreground mb-1">Best Markets</h4>
                      <div className="flex flex-wrap gap-2">
                        {adviceResult.bestMarkets.map((market) => <Badge key={market} variant="secondary">{market}</Badge>)}
                      </div>
                    </div>
                    <div>
                      <h4 className="font-semibold text-foreground mb-1">Optimal Timing</h4>
                      <p className="text-muted-foreground">{adviceResult.optimalTiming}</p>
                    </div>
                    {adviceResult.transportTips ? (
                      <div className="bg-muted p-3 rounded-md border border-border/50 text-xs">
                        <strong className="block mb-1">Transport Tip:</strong>
                        {adviceResult.transportTips}
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>
        ) : null}
      </div>
    </div>
  );
}

function SummaryCard({ title, value, detail, loading }: { title: string; value: string | number; detail: string; loading: boolean }) {
  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? <Skeleton className="h-8 w-24" /> : <div className="text-3xl font-bold tracking-tight">{value}</div>}
        <p className="text-xs text-muted-foreground mt-1">{detail}</p>
      </CardContent>
    </Card>
  );
}

function getTrendIcon(trend?: string | null) {
  if (trend === "up") return <TrendingUp className="w-4 h-4 text-chart-2" />;
  if (trend === "down") return <TrendingDown className="w-4 h-4 text-destructive" />;
  return <Minus className="w-4 h-4 text-muted-foreground" />;
}

function uniqueValues(prices: MarketPrice[] | undefined, key: "cropType" | "market") {
  return Array.from(new Set((prices ?? []).map((price) => price[key]))).sort();
}

function buildMarketSummary(prices: MarketPrice[]) {
  const cropCount = new Set(prices.map((price) => price.cropType)).size;
  const marketCount = new Set(prices.map((price) => price.market)).size;
  const highest = prices.reduce<MarketPrice | null>((best, price) => {
    if (!best || price.pricePerKg > best.pricePerKg) return price;
    return best;
  }, null);

  return {
    cropCount,
    marketCount,
    highestPrice: highest ? `K${highest.pricePerKg.toFixed(2)}` : "K0.00",
    highestMarket: highest ? `${highest.cropType} at ${highest.market}` : "No market records",
  };
}
