"use client";

import { useSession } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Link from "next/link";
import { FileText, Shield, Users, BarChart3 } from "lucide-react";

export default function Home() {
  const { data: session, isPending } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (!isPending && session) {
      router.push("/dashboard");
    }
  }, [session, isPending, router]);

  if (isPending) {
    return (
      <div className="min-h-screen bg-background">
        <PublicNavbar />
        <div className="flex min-h-[calc(100vh-64px)] items-center justify-center">
          <div>Loading...</div>
        </div>
      </div>
    );
  }

  if (session) {
    return null; // Will redirect
  }

  return (
    <div className="min-h-screen bg-background">
      <PublicNavbar />
      <main className="container mx-auto px-4 py-16">
        <div className="mx-auto max-w-4xl space-y-12">
          {/* Hero Section */}
          <div className="text-center space-y-6">
            <h1 className="text-5xl font-bold tracking-tight">
              Grievance Management System
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              A comprehensive platform for students to submit grievances and
              administrators to manage and resolve them efficiently.
            </p>
            <div className="flex gap-4 justify-center pt-4">
              <Link href="/register">
                <Button size="lg">Get Started</Button>
              </Link>
              <Link href="/login">
                <Button size="lg" variant="outline">
                  Login
                </Button>
              </Link>
            </div>
          </div>

          {/* Features Section */}
          <div className="grid md:grid-cols-2 gap-6 pt-12">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  <CardTitle>For Students</CardTitle>
                </div>
                <CardDescription>
                  Submit and track your grievances easily
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm">
                  <li>• Submit grievances with categories</li>
                  <li>• Upload supporting documents</li>
                  <li>• Track real-time status updates</li>
                  <li>• View administrative responses</li>
                  <li>• Receive notifications</li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-primary" />
                  <CardTitle>For Administrators</CardTitle>
                </div>
                <CardDescription>
                  Manage and resolve grievances efficiently
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm">
                  <li>• View all grievances with filters</li>
                  <li>• Assign grievances to departments</li>
                  <li>• Add comments and internal notes</li>
                  <li>• Update grievance status</li>
                  <li>• Generate reports and analytics</li>
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Categories Section */}
          <div className="pt-12">
            <h2 className="text-2xl font-bold text-center mb-8">
              Grievance Categories
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {[
                "Administration",
                "Hostel",
                "Mess",
                "Academics",
                "Sports",
                "Others",
              ].map((category) => (
                <Card key={category}>
                  <CardContent className="pt-6 text-center">
                    <p className="font-medium">{category}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
