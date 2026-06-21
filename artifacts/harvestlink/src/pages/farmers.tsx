import { useListFarmers, useCreateFarmer } from "@workspace/api-client-react";
import { getListFarmersQueryKey } from "@workspace/api-client-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { MapPin, Phone, UserPlus, Sprout, Calendar } from "lucide-react";
import { format } from "date-fns";
import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";

const farmerSchema = z.object({
  name: z.string().min(2, "Name is required"),
  region: z.string().min(2, "Region is required"),
  village: z.string().optional(),
  phone: z.string().min(6, "Phone number is required"),
  bio: z.string().optional(),
  cropTypes: z.string().optional(), // We'll split this by comma before sending
});

type FarmerFormValues = z.infer<typeof farmerSchema>;

export default function Farmers() {
  const { user } = useAuth();
  const role = user?.role === "buyer" || user?.role === "officer" ? user.role : "farmer";
  const { data: farmers, isLoading } = useListFarmers();
  const createFarmer = useCreateFarmer();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const form = useForm<FarmerFormValues>({
    resolver: zodResolver(farmerSchema),
    defaultValues: {
      name: "",
      region: "",
      village: "",
      phone: "",
      bio: "",
      cropTypes: "",
    },
  });

  const onSubmit = (data: FarmerFormValues) => {
    const cropTypesArray = data.cropTypes ? data.cropTypes.split(',').map(s => s.trim()).filter(Boolean) : [];
    
    createFarmer.mutate(
      { 
        data: {
          ...data,
          cropTypes: cropTypesArray
        } 
      },
      {
        onSuccess: () => {
          toast({ title: "Farmer Registered", description: "Successfully added to the registry." });
          queryClient.invalidateQueries({ queryKey: getListFarmersQueryKey() });
          setOpen(false);
          form.reset();
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to register farmer.", variant: "destructive" });
        }
      }
    );
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="font-serif text-3xl font-bold text-foreground">
            {role === "buyer" ? "Farmer Directory" : role === "officer" ? "Farmer Registry" : "Farmer Network"}
          </h1>
          <p className="text-muted-foreground mt-1">
            {role === "buyer"
              ? "Find reliable producer contacts and crop specializations across PNG."
              : role === "officer"
                ? "Register and monitor agricultural producers across PNG."
                : "See farmer network coverage and common crop specializations across PNG."}
          </p>
        </div>
        
        {role === "officer" ? (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <UserPlus className="w-4 h-4" /> Register Farmer
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Register New Farmer</DialogTitle>
                <DialogDescription>Add a farmer to the network so they can post listings and get market intelligence.</DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                  <FormField control={form.control} name="name" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}/>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="region" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Region</FormLabel>
                        <FormControl><Input placeholder="e.g. Highlands" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}/>
                    <FormField control={form.control} name="village" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Village/District</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}/>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="phone" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone Number</FormLabel>
                        <FormControl><Input placeholder="+675..." {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}/>
                    <FormField control={form.control} name="cropTypes" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Primary Crops (comma separated)</FormLabel>
                        <FormControl><Input placeholder="Coffee, Taro, Cocoa" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}/>
                  </div>

                  <FormField control={form.control} name="bio" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bio / Notes</FormLabel>
                      <FormControl><Textarea className="resize-none" placeholder="Farming experience, farm size, etc." {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}/>

                  <Button type="submit" className="w-full" disabled={createFarmer.isPending}>
                    {createFarmer.isPending ? "Registering..." : "Register Farmer"}
                  </Button>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        ) : null}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4].map(i => (
            <Card key={i}><CardContent className="p-6 space-y-4"><Skeleton className="h-12 w-12 rounded-full"/><Skeleton className="h-6 w-1/2"/><Skeleton className="h-4 w-full"/></CardContent></Card>
          ))}
        </div>
      ) : farmers && farmers.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {farmers.map(farmer => (
            <Card key={farmer.id} className="border-border hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center shrink-0 border border-primary/20">
                    <span className="text-xl font-serif font-bold text-primary">{farmer.name.charAt(0)}</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-foreground">{farmer.name}</h3>
                    <div className="text-sm text-muted-foreground flex flex-col gap-1 mt-1">
                      <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> {farmer.village ? `${farmer.village}, ` : ''}{farmer.region}</span>
                      <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /> {farmer.phone}</span>
                      <span className="flex items-center gap-1.5 text-xs mt-1"><Calendar className="w-3.5 h-3.5" /> Joined {format(new Date(farmer.createdAt), 'MMM yyyy')}</span>
                    </div>
                  </div>
                </div>
                
                {farmer.cropTypes && farmer.cropTypes.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-border/50">
                    <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1"><Sprout className="w-3 h-3"/> Main Crops</p>
                    <div className="flex flex-wrap gap-1.5">
                      {farmer.cropTypes.map(crop => (
                        <span key={crop} className="text-xs bg-secondary/10 text-secondary-foreground px-2 py-0.5 rounded-md border border-secondary/20">
                          {crop}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                
                {farmer.bio && (
                  <p className="text-sm mt-4 text-muted-foreground italic bg-muted/30 p-2 rounded">"{farmer.bio}"</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-card rounded-lg border border-border border-dashed">
          <p className="text-lg text-muted-foreground font-medium">No farmers registered yet.</p>
        </div>
      )}
    </div>
  );
}
