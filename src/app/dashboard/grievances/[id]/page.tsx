"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { MessageSquare, FileText, Download } from "lucide-react";
import Link from "next/link";

type Comment = {
  id: string;
  content: string;
  isInternal: boolean;
  createdAt: string;
  user: {
    id: string;
    name: string | null;
    email: string;
    role: string;
  };
};

type Document = {
  id: string;
  fileName: string;
  fileUrl: string;
  mimeType: string;
};

type Grievance = {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  student: {
    id: string;
    name: string | null;
    email: string;
  };
  assignedTo: {
    id: string;
    name: string | null;
    email: string;
  } | null;
  comments: Comment[];
  documents: Document[];
};

export default function GrievanceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { data: session } = useSession();
  const [grievance, setGrievance] = useState<Grievance | null>(null);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [updating, setUpdating] = useState(false);

  const userRole = session?.user
    ? (session.user as { role?: string }).role
    : null;
  const isAdmin = userRole === "ADMIN" || userRole === "DEPARTMENT_HEAD";

  useEffect(() => {
    fetchGrievance();
  }, [params.id]);

  const fetchGrievance = async () => {
    try {
      const response = await fetch(`/api/grievances/${params.id}`);
      if (response.ok) {
        const data = await response.json();
        setGrievance(data);
      }
    } catch (error) {
      console.error("Error fetching grievance:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (status: string) => {
    setUpdating(true);
    try {
      const response = await fetch(`/api/grievances/${params.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status }),
      });

      if (response.ok) {
        await fetchGrievance();
      }
    } catch (error) {
      console.error("Error updating status:", error);
    } finally {
      setUpdating(false);
    }
  };

  const handleAssign = async (userId: string) => {
    setUpdating(true);
    try {
      const response = await fetch(`/api/grievances/${params.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ assignedToId: userId }),
      });

      if (response.ok) {
        await fetchGrievance();
      }
    } catch (error) {
      console.error("Error assigning grievance:", error);
    } finally {
      setUpdating(false);
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;

    setSubmitting(true);
    try {
      const response = await fetch(`/api/grievances/${params.id}/comments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          content: comment,
          isInternal: isInternal && isAdmin,
        }),
      });

      if (response.ok) {
        setComment("");
        setIsInternal(false);
        await fetchGrievance();
      }
    } catch (error) {
      console.error("Error submitting comment:", error);
    } finally {
      setSubmitting(false);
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

  if (loading) {
    return (
      <DashboardLayout>
        <div>Loading...</div>
      </DashboardLayout>
    );
  }

  if (!grievance) {
    return (
      <DashboardLayout>
        <div>Grievance not found</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">{grievance.title}</h1>
            <p className="text-muted-foreground mt-2">
              Submitted on {new Date(grievance.createdAt).toLocaleDateString()}
            </p>
          </div>
          <Link href="/dashboard">
            <Button variant="outline">Back to Dashboard</Button>
          </Link>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Grievance Details</CardTitle>
              <Badge className={getStatusColor(grievance.status)}>
                {grievance.status.replace("_", " ")}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-muted-foreground">Category</Label>
              <p className="font-medium">{grievance.category}</p>
            </div>
            <div>
              <Label className="text-muted-foreground">Description</Label>
              <p className="whitespace-pre-wrap">{grievance.description}</p>
            </div>
            {isAdmin && (
              <div>
                <Label className="text-muted-foreground">Student</Label>
                <p>{grievance.student.name || grievance.student.email}</p>
              </div>
            )}
            {grievance.assignedTo && (
              <div>
                <Label className="text-muted-foreground">Assigned To</Label>
                <p>{grievance.assignedTo.name || grievance.assignedTo.email}</p>
              </div>
            )}
            {grievance.documents.length > 0 && (
              <div>
                <Label className="text-muted-foreground">Documents</Label>
                <div className="mt-2 space-y-2">
                  {grievance.documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center gap-2 p-2 border rounded"
                    >
                      <FileText className="h-4 w-4" />
                      <span className="flex-1">{doc.fileName}</span>
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button variant="ghost" size="sm">
                          <Download className="h-4 w-4" />
                        </Button>
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {isAdmin && (
          <Card>
            <CardHeader>
              <CardTitle>Admin Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Update Status</Label>
                <Select
                  value={grievance.status}
                  onValueChange={handleStatusUpdate}
                  disabled={updating}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PENDING">Pending</SelectItem>
                    <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                    <SelectItem value="RESOLVED">Resolved</SelectItem>
                    <SelectItem value="REJECTED">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Comments ({grievance.comments.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleCommentSubmit} className="space-y-4">
              <div className="space-y-2">
                <Textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Add a comment..."
                  rows={3}
                />
                {isAdmin && (
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="internal"
                      checked={isInternal}
                      onChange={(e) => setIsInternal(e.target.checked)}
                    />
                    <Label htmlFor="internal" className="text-sm">
                      Internal note (only visible to admins)
                    </Label>
                  </div>
                )}
              </div>
              <Button type="submit" disabled={submitting || !comment.trim()}>
                {submitting ? "Submitting..." : "Add Comment"}
              </Button>
            </form>

            <Separator />

            <div className="space-y-4">
              {grievance.comments.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">
                  No comments yet
                </p>
              ) : (
                grievance.comments.map((comment) => (
                  <div
                    key={comment.id}
                    className={`p-4 border rounded ${
                      comment.isInternal ? "bg-muted" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <p className="font-medium">
                          {comment.user.name || comment.user.email}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(comment.createdAt).toLocaleString()}
                        </p>
                      </div>
                      {comment.isInternal && (
                        <Badge variant="secondary">Internal</Badge>
                      )}
                    </div>
                    <p className="whitespace-pre-wrap">{comment.content}</p>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
