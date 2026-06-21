import { useState } from "react";
import { useListListings, useUpdateListing } from "@workspace/api-client-react";
import { getListListingsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { MapPin, Scale, Tag, Phone, Search } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";

const marketCopy = {
  farmer: {
    title: "Find Buyers",
    description: "See what produce is already moving in PNG markets before posting your own harvest.",
  },
  buyer: {
    title: "Available Produce",
    description: "Browse fresh produce directly from farmers across PNG and reserve supply.",
  },
  officer: {
    title: "Listings Review",
    description: "Monitor active produce listings and regional food movement across PNG.",
  },
} as const;

export default function Market() {
  const { user } = useAuth();
  const role = user?.role === "buyer" || user?.role === "officer" ? user.role : "farmer";
  const copy = marketCopy[role];
  const [cropFilter, setCropFilter] = useState<string>("");
  const [regionFilter, setRegionFilter] = useState<string>("");
  
  const { data: listings, isLoading } = useListListings({
    ...(cropFilter && cropFilter !== "all" ? { crop_type: cropFilter } : {}),
    ...(regionFilter && regionFilter !== "all" ? { region: regionFilter } : {}),
    status: "available"
  });

  const crops = ["Sweet Potato", "Taro", "Cassava", "Coffee", "Cocoa", "Vanilla", "Bananas"];
  const regions = ["Highlands", "Momase", "Momase Coastal", "New Guinea Islands", "Southern"];

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-foreground">{copy.title}</h1>
        <p className="text-muted-foreground mt-1">{copy.description}</p>
      </div>

      <Card className="bg-card/50 border-border/50">
        <CardContent className="p-4 flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search crops..." className="pl-9 bg-background" />
          </div>
          <Select value={cropFilter} onValueChange={setCropFilter}>
            <SelectTrigger className="w-full sm:w-[200px] bg-background">
              <SelectValue placeholder="All Crops" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Crops</SelectItem>
              {crops.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={regionFilter} onValueChange={setRegionFilter}>
            <SelectTrigger className="w-full sm:w-[200px] bg-background">
              <SelectValue placeholder="All Regions" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Regions</SelectItem>
              {regions.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Card key={i} className="overflow-hidden">
              <Skeleton className="h-48 w-full rounded-none" />
              <CardContent className="p-4 space-y-3">
                <Skeleton className="h-6 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : listings && listings.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {listings.map(listing => (
            <ListingCard key={listing.id} listing={listing} role={role} />
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-card rounded-lg border border-border border-dashed">
          <p className="text-lg text-muted-foreground font-medium">No listings found matching your criteria.</p>
          <Button variant="outline" className="mt-4" onClick={() => { setCropFilter(""); setRegionFilter(""); }}>
            Clear Filters
          </Button>
        </div>
      )}
    </div>
  );
}

function ListingCard({ listing, role }: { listing: any; role: "farmer" | "buyer" | "officer" }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const updateListing = useUpdateListing();
  
  const handleReserve = () => {
    updateListing.mutate({
      id: listing.id,
      data: { status: "reserved" }
    }, {
      onSuccess: () => {
        toast({ title: "Listing Reserved", description: "You have reserved this crop. The farmer will be notified." });
        queryClient.invalidateQueries({ queryKey: getListListingsQueryKey() });
      }
    });
  };

  return (
    <Card className="overflow-hidden flex flex-col border-border hover:border-primary/30 transition-colors shadow-sm hover:shadow-md">
      <div className="h-32 bg-sidebar-accent/30 relative flex items-center justify-center p-6 border-b border-border/50">
        <Badge className="absolute top-3 right-3 bg-secondary text-secondary-foreground border-none">
          {listing.status}
        </Badge>
        <h3 className="font-serif text-3xl font-bold text-primary/80 truncate text-center w-full">
          {listing.cropType}
        </h3>
      </div>
      <CardHeader className="pb-2">
        <CardTitle className="text-xl">{listing.farmerName}</CardTitle>
        <div className="flex items-center text-sm text-muted-foreground mt-1 gap-1">
          <MapPin className="w-3 h-3" /> {listing.village ? `${listing.village}, ` : ''}{listing.region}
        </div>
      </CardHeader>
      <CardContent className="pb-4 flex-1">
        <div className="grid grid-cols-2 gap-y-4 gap-x-2 mt-2">
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground flex items-center gap-1 mb-1"><Scale className="w-3 h-3"/> Quantity</span>
            <span className="font-semibold text-lg">{listing.quantityKg} kg</span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground flex items-center gap-1 mb-1"><Tag className="w-3 h-3"/> Price</span>
            <span className="font-semibold text-lg text-primary">K{listing.pricePerKg.toFixed(2)}/kg</span>
          </div>
        </div>
        {listing.description && (
          <p className="text-sm mt-4 text-muted-foreground line-clamp-2 bg-muted/30 p-2 rounded-md">
            {listing.description}
          </p>
        )}
      </CardContent>
      <CardFooter className="pt-0 border-t border-border/50 mt-auto bg-card">
        {role === "buyer" ? (
          <Button
            className="w-full mt-4"
            onClick={handleReserve}
            disabled={updateListing.isPending}
          >
            {updateListing.isPending ? "Reserving..." : "Reserve Crop"}
          </Button>
        ) : role === "farmer" ? (
          <Button asChild variant="outline" className="w-full mt-4">
            <Link href="/prices">Compare Market Price</Link>
          </Button>
        ) : (
          <Button variant="outline" className="w-full mt-4" disabled>
            Monitoring Record
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
