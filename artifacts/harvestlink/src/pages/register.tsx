import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Link, useLocation } from "wouter";
import { getGetMeQueryKey, useRegister } from "@workspace/api-client-react";
import type { RegisterInputRole } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Leaf, Sprout, Store, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

const registerSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters"),
  email: z.string().email("Valid email is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  displayName: z.string().min(2, "Display name is required"),
  region: z.string().optional(),
  role: z.enum(["farmer", "buyer", "officer"] as const),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function Register() {
  const { isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const registerMutation = useRegister();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      setLocation("/");
    }
  }, [isAuthenticated, isLoading, setLocation]);

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      username: "",
      email: "",
      password: "",
      displayName: "",
      region: "",
      role: "farmer",
    },
  });

  const onSubmit = (data: RegisterFormValues) => {
    registerMutation.mutate({ 
      data: {
        ...data,
        role: data.role as RegisterInputRole
      }
    }, {
      onSuccess: (user) => {
        queryClient.setQueryData(getGetMeQueryKey(), user);
        queryClient.invalidateQueries();
        setLocation("/");
      }
    });
  };

  const selectedRole = form.watch("role");

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center p-4 bg-background py-10">
      <div className="w-full max-w-xl space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-500">
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="bg-primary/10 p-3 rounded-full">
            <Leaf className="w-10 h-10 text-primary" />
          </div>
          <h1 className="font-serif text-3xl font-bold text-foreground tracking-tight">Join HarvestLink</h1>
          <p className="text-muted-foreground">Create an account to participate in the network.</p>
        </div>

        <Card className="border-border shadow-md">
          <CardHeader>
            <CardTitle className="text-xl">Account Details</CardTitle>
            <CardDescription>Fill out the form below to register.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                
                <div className="space-y-3">
                  <p className="text-sm font-medium leading-none">Select Role</p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div 
                      className={cn(
                        "cursor-pointer border rounded-lg p-3 text-center transition-all",
                        selectedRole === "farmer" 
                          ? "border-primary bg-primary/10 ring-1 ring-primary" 
                          : "border-border hover:border-primary/50"
                      )}
                      onClick={() => form.setValue("role", "farmer")}
                    >
                      <Sprout className={cn("w-6 h-6 mx-auto mb-2", selectedRole === "farmer" ? "text-primary" : "text-muted-foreground")} />
                      <div className="font-medium text-sm">Farmer</div>
                      <div className="text-xs text-muted-foreground mt-1">Post crops & diagnose</div>
                    </div>
                    
                    <div 
                      className={cn(
                        "cursor-pointer border rounded-lg p-3 text-center transition-all",
                        selectedRole === "buyer" 
                          ? "border-secondary bg-secondary/10 ring-1 ring-secondary" 
                          : "border-border hover:border-secondary/50"
                      )}
                      onClick={() => form.setValue("role", "buyer")}
                    >
                      <Store className={cn("w-6 h-6 mx-auto mb-2", selectedRole === "buyer" ? "text-secondary" : "text-muted-foreground")} />
                      <div className="font-medium text-sm">Buyer/Trader</div>
                      <div className="text-xs text-muted-foreground mt-1">Browse & purchase</div>
                    </div>
                    
                    <div 
                      className={cn(
                        "cursor-pointer border rounded-lg p-3 text-center transition-all",
                        selectedRole === "officer" 
                          ? "border-destructive bg-destructive/10 ring-1 ring-destructive" 
                          : "border-border hover:border-destructive/50"
                      )}
                      onClick={() => form.setValue("role", "officer")}
                    >
                      <ShieldCheck className={cn("w-6 h-6 mx-auto mb-2", selectedRole === "officer" ? "text-destructive" : "text-muted-foreground")} />
                      <div className="font-medium text-sm">Officer</div>
                      <div className="text-xs text-muted-foreground mt-1">Monitor & assist</div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="username"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Username</FormLabel>
                        <FormControl>
                          <Input placeholder="johndoe" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input type="email" placeholder="john@example.com" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Password</FormLabel>
                        <FormControl>
                          <Input type="password" placeholder="At least 6 characters" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="displayName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Display Name</FormLabel>
                        <FormControl>
                          <Input placeholder="John Doe" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="region"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>Region (Optional)</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Morobe Province" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <Button type="submit" className="w-full" disabled={registerMutation.isPending}>
                  {registerMutation.isPending ? "Registering..." : "Create Account"}
                </Button>
                {registerMutation.isError && (
                  <Alert variant="destructive">
                    <AlertDescription>
                      Registration failed. Check that the username and email are not already used.
                    </AlertDescription>
                  </Alert>
                )}
              </form>
            </Form>
          </CardContent>
          <CardFooter className="flex justify-center border-t border-border p-4">
            <p className="text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link href="/login" className="text-primary hover:underline font-medium">
                Log in
              </Link>
            </p>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
