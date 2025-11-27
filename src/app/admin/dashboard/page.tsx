"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/lib/auth-client";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Link from "next/link";
import { GrievanceStatus, GrievanceCategory } from "@prisma/client";

type Grievance = {
  id: string;
  title: string;
  category: string;
  status: string;
  createdAt: string;
  student: {
    name: string | null;
    email: string;
  };
  assignedTo: {
    name: string | null;
    email: string;
  } | null;
  _count: {
    comments: number;
  };
};

export default function AdminDashboardPage() {
  const { data: session } = useSession();
  const [grievances, setGrievances] = useState<Grievance[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    status: "all",
    category: "all",
    search: "",
  });
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetchGrievances();
  }, [filters, page]);

  const fetchGrievances = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      // Convert "all" to empty string (which means no filter)
      if (filters.status && filters.status !== "all") {
        params.append("status", filters.status);
      }
      if (filters.category && filters.category !== "all") {
        params.append("category", filters.category);
      }
      params.append("page", page.toString());
      params.append("limit", "20");

      const response = await fetch(`/api/grievances?${params}`);
      if (response.ok) {
        const data = await response.json();
        setGrievances(data.grievances || []);
      }
    } catch (error) {
      console.error("Error fetching grievances:", error);
    } finally {
      setLoading(false);
    }
  };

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

  const userRole = session?.user
    ? (session.user as { role?: string }).role
    : null;

  if (!session || (userRole !== "ADMIN" && userRole !== "DEPARTMENT_HEAD")) {
    return (
      <DashboardLayout>
        <div>Access denied. Admin privileges required.</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Admin Dashboard</h1>
            <p className="text-muted-foreground mt-2">
              Manage and resolve student grievances
            </p>
          </div>
          <Link href="/admin/reports">
            <Button variant="outline">View Reports</Button>
          </Link>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Filters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Status</label>
                <Select
                  value={filters.status}
                  onValueChange={(value) =>
                    setFilters({ ...filters, status: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All statuses</SelectItem>
                    <SelectItem value="PENDING">Pending</SelectItem>
                    <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                    <SelectItem value="RESOLVED">Resolved</SelectItem>
                    <SelectItem value="REJECTED">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Category</label>
                <Select
                  value={filters.category}
                  onValueChange={(value) =>
                    setFilters({ ...filters, category: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All categories</SelectItem>
                    <SelectItem value="ADMINISTRATION">
                      Administration
                    </SelectItem>
                    <SelectItem value="HOSTEL">Hostel</SelectItem>
                    <SelectItem value="MESS">Mess</SelectItem>
                    <SelectItem value="ACADEMICS">Academics</SelectItem>
                    <SelectItem value="SPORTS">Sports</SelectItem>
                    <SelectItem value="OTHERS">Others</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Search</label>
                <Input
                  placeholder="Search by title..."
                  value={filters.search}
                  onChange={(e) =>
                    setFilters({ ...filters, search: e.target.value })
                  }
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>All Grievances</CardTitle>
            <CardDescription>
              View and manage all submitted grievances
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div>Loading...</div>
            ) : grievances.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No grievances found
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Student</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Assigned To</TableHead>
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
                        {grievance.student.name || grievance.student.email}
                      </TableCell>
                      <TableCell>
                        <Badge>{grievance.category}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(grievance.status)}>
                          {grievance.status.replace("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {grievance.assignedTo
                          ? grievance.assignedTo.name ||
                            grievance.assignedTo.email
                          : "Unassigned"}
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
