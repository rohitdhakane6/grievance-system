"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Plus, FileText } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type Grievance = {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  createdAt: string;
  _count: {
    comments: number;
  };
};

export default function DashboardPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [grievances, setGrievances] = useState<Grievance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchGrievances = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/grievances", {
        credentials: "include", // Include cookies for session
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error("Error fetching grievances:", response.status, errorData);
        setError(
          errorData.error || `Failed to fetch grievances (${response.status})`
        );
        setGrievances([]);
        return;
      }

      const data = await response.json();
      console.log("Fetched grievances:", data); // Debug log
      setGrievances(data.grievances || []);
    } catch (error) {
      console.error("Error fetching grievances:", error);
      setError("Failed to fetch grievances. Please try again.");
      setGrievances([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session) {
      fetchGrievances();
    }
  }, [session, fetchGrievances]);

  // Redirect admins to admin dashboard - must be before early return
  useEffect(() => {
    if (session?.user) {
      const userRole = (session.user as { role?: string }).role;
      const isAdmin = userRole === "ADMIN" || userRole === "DEPARTMENT_HEAD";
      if (isAdmin) {
        router.push("/admin/dashboard");
      }
    }
  }, [session, router]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PENDING":
        return "bg-yellow-500";
      case "IN_PROGRESS":
        return "bg-blue-500";
      case "RESOLVED":
        return "bg-green-500";
      case "REJECTED":
        return "bg-red-500";
      default:
        return "bg-gray-500";
    }
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      ADMINISTRATION: "bg-purple-500",
      HOSTEL: "bg-orange-500",
      MESS: "bg-pink-500",
      ACADEMICS: "bg-blue-500",
      SPORTS: "bg-green-500",
      OTHERS: "bg-gray-500",
    };
    return colors[category] || "bg-gray-500";
  };

  if (!session) {
    return null;
  }

  const userRole = (session.user as { role?: string }).role;
  const isStudent =
    userRole === "STUDENT" || userRole === undefined || userRole === null;
  const isAdmin = userRole === "ADMIN" || userRole === "DEPARTMENT_HEAD";

  // Debug: Log session info to help diagnose role issues
  console.log("Session user:", session.user);
  console.log("User role:", userRole);
  console.log("Is student:", isStudent);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">
              {isStudent ? "My Grievances" : "All Grievances"}
            </h1>
            <p className="text-muted-foreground mt-2">
              {isStudent
                ? "Track and manage your submitted grievances"
                : "Manage and resolve student grievances"}
            </p>
          </div>
          {/* Show button for students (default role is STUDENT) */}
          {isStudent && (
            <Link href="/dashboard/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Submit New Grievance
              </Button>
            </Link>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Grievances</CardTitle>
            <CardDescription>
              {isStudent
                ? "Your submitted grievances and their status"
                : "All grievances in the system"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <div className="mb-4 p-4 bg-destructive/10 text-destructive rounded-md">
                <p className="font-medium">Error</p>
                <p className="text-sm">{error}</p>
              </div>
            )}
            {loading ? (
              <div>Loading...</div>
            ) : grievances.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <FileText className="mx-auto h-12 w-12 mb-4 opacity-50" />
                <p>No grievances found</p>
                {isStudent && (
                  <Link href="/dashboard/new">
                    <Button variant="outline" className="mt-4">
                      Submit your first grievance
                    </Button>
                  </Link>
                )}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Comments</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {grievances.map((grievance) => (
                    <TableRow key={grievance.id}>
                      <TableCell className="font-medium">
                        {grievance.title}
                      </TableCell>
                      <TableCell>
                        <Badge className={getCategoryColor(grievance.category)}>
                          {grievance.category}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(grievance.status)}>
                          {grievance.status.replace("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell>{grievance._count.comments}</TableCell>
                      <TableCell>
                        {new Date(grievance.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <Link href={`/dashboard/grievances/${grievance.id}`}>
                          <Button variant="outline" size="sm">
                            View
                          </Button>
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
