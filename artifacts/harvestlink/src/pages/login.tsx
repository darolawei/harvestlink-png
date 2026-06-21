import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Link, useLocation } from "wouter";
import { getGetMeQueryKey, useLogin } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Leaf, Sprout, Store, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function Login() {
  const { isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const loginMutation = useLogin();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      setLocation("/");
    }
  }, [isAuthenticated, isLoading, setLocation]);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const onSubmit = (data: LoginFormValues) => {
    loginMutation.mutate({ data }, {
      onSuccess: (user) => {
        queryClient.setQueryData(getGetMeQueryKey(), user);
        queryClient.invalidateQueries();
        setLocation("/");
      }
    });
  };

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center p-4 bg-background">
      <div className="w-full max-w-md space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-500">
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="bg-primary/10 p-3 rounded-full">
            <Leaf className="w-10 h-10 text-primary" />
          </div>
          <h1 className="font-serif text-3xl font-bold text-foreground tracking-tight">HarvestLink</h1>
          <p className="text-muted-foreground">Connecting PNG farmers with markets.</p>
        </div>

        <Card className="border-border shadow-md">
          <CardHeader>
            <CardTitle className="text-xl text-center">Welcome back</CardTitle>
            <CardDescription className="text-center">Log in to your account</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Username</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter your username" {...field} />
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
                        <Input type="password" placeholder="Enter your password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={loginMutation.isPending}>
                  {loginMutation.isPending ? "Logging in..." : "Log in"}
                </Button>
                {loginMutation.isError && (
                  <Alert variant="destructive">
                    <AlertDescription>
                      Login failed. Check your username and password, or register an account first.
                    </AlertDescription>
                  </Alert>
                )}
              </form>
            </Form>
          </CardContent>
          <CardFooter className="flex justify-center border-t border-border p-4">
            <p className="text-sm text-muted-foreground">
              Don't have an account?{" "}
              <Link href="/register" className="text-primary hover:underline font-medium">
                Register
              </Link>
            </p>
          </CardFooter>
        </Card>

        <div className="space-y-4 pt-4">
          <h3 className="text-sm font-semibold text-center text-muted-foreground uppercase tracking-wider">Account Types</h3>
          <div className="grid gap-3">
            <Card className="bg-muted/30 border-border shadow-sm">
              <CardContent className="p-4 flex items-start gap-3">
                <div className="bg-primary/10 p-2 rounded-md shrink-0">
                  <Sprout className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h4 className="font-medium text-foreground">Farmer</h4>
                  <p className="text-xs text-muted-foreground leading-snug mt-0.5">Post surplus crops to the market and get AI-powered disease diagnosis.</p>
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-muted/30 border-border shadow-sm">
              <CardContent className="p-4 flex items-start gap-3">
                <div className="bg-secondary/10 p-2 rounded-md shrink-0">
                  <Store className="w-5 h-5 text-secondary" />
                </div>
                <div>
                  <h4 className="font-medium text-foreground">Buyer/Trader</h4>
                  <p className="text-xs text-muted-foreground leading-snug mt-0.5">Browse available produce, connect with farmers, and secure purchases.</p>
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-muted/30 border-border shadow-sm">
              <CardContent className="p-4 flex items-start gap-3">
                <div className="bg-destructive/10 p-2 rounded-md shrink-0">
                  <ShieldCheck className="w-5 h-5 text-destructive" />
                </div>
                <div>
                  <h4 className="font-medium text-foreground">Agricultural Officer</h4>
                  <p className="text-xs text-muted-foreground leading-snug mt-0.5">Monitor local prices, issue weather alerts, and assist farmers.</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
