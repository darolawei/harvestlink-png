import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useCreateListing, useListFarmers } from "@workspace/api-client-react";
import { Link, useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Sprout } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

const listingSchema = z.object({
  farmerId: z.coerce.number().min(1, "Please select a farmer"),
  cropType: z.string().min(2, "Crop type is required"),
  quantityKg: z.coerce.number().min(1, "Quantity must be at least 1 kg"),
  pricePerKg: z.coerce.number().min(0.1, "Price must be greater than 0"),
  region: z.string().min(2, "Region is required"),
  village: z.string().optional(),
  description: z.string().optional(),
  harvestDate: z.string().optional(),
});

type ListingFormValues = z.infer<typeof listingSchema>;

export default function PostListing() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const createListing = useCreateListing();
  const { data: farmers, isLoading: farmersLoading } = useListFarmers();

  const form = useForm<ListingFormValues>({
    resolver: zodResolver(listingSchema),
    defaultValues: {
      cropType: "",
      quantityKg: 0,
      pricePerKg: 0,
      region: "",
      village: "",
      description: "",
      harvestDate: new Date().toISOString().split('T')[0],
    },
  });

  if (user?.role === "buyer") {
    return (
      <div className="p-6 md:p-8 max-w-3xl mx-auto">
        <Card className="border-border shadow-md">
          <CardHeader>
            <CardTitle>Buyer Workspace</CardTitle>
            <CardDescription>Buyers reserve available produce from farmer listings instead of posting harvests.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link href="/market">Browse Available Produce</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const onSubmit = (data: ListingFormValues) => {
    createListing.mutate(
      { data },
      {
        onSuccess: () => {
          toast({
            title: "Listing Created",
            description: "Your crop surplus is now visible to buyers.",
          });
          setLocation("/market");
        },
        onError: () => {
          toast({
            title: "Error",
            description: "Failed to create listing. Please try again.",
            variant: "destructive",
          });
        }
      }
    );
  };

  return (
    <div className="p-6 md:p-8 max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="font-serif text-3xl font-bold text-foreground flex items-center gap-2">
          <Sprout className="h-8 w-8 text-primary" />
          Post Crop Surplus
        </h1>
        <p className="text-muted-foreground mt-2 text-lg">
          List your harvest to connect with urban buyers and secure a better price.
        </p>
      </div>

      <Card className="border-border shadow-md">
        <CardHeader className="bg-muted/30 border-b border-border/50">
          <CardTitle>Listing Details</CardTitle>
          <CardDescription>Provide accurate information to attract buyers.</CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              
              <FormField
                control={form.control}
                name="farmerId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Farmer</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      value={field.value ? field.value.toString() : ""}
                      disabled={farmersLoading}
                    >
                      <FormControl>
                        <SelectTrigger className="bg-background">
                          <SelectValue placeholder="Select farmer profile" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {farmers?.map(farmer => (
                          <SelectItem key={farmer.id} value={farmer.id.toString()}>
                            {farmer.name} ({farmer.region})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="cropType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Crop Type</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Sweet Potato" {...field} className="bg-background" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="harvestDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Harvest Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} className="bg-background" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="quantityKg"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Quantity (kg)</FormLabel>
                      <FormControl>
                        <Input type="number" min="1" {...field} className="bg-background" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="pricePerKg"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Price per kg (Kina)</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.1" min="0.1" {...field} className="bg-background" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="region"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Region</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="bg-background">
                            <SelectValue placeholder="Select region" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Highlands">Highlands</SelectItem>
                          <SelectItem value="Momase">Momase</SelectItem>
                          <SelectItem value="Momase Coastal">Momase Coastal</SelectItem>
                          <SelectItem value="New Guinea Islands">New Guinea Islands</SelectItem>
                          <SelectItem value="Southern">Southern</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="village"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Village / District (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Mt Hagen" {...field} className="bg-background" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Add details about crop quality, readiness, or transport availability..." 
                        className="resize-none h-24 bg-background"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button type="submit" className="w-full text-lg h-12" disabled={createListing.isPending}>
                {createListing.isPending ? "Posting Listing..." : "Post Listing"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
