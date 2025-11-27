import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/db";
import { GrievanceStatus } from "@prisma/client";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const grievance = await prisma.grievance.findUnique({
      where: { id },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        assignedTo: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        documents: true,
        comments: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                role: true,
              },
            },
          },
          orderBy: {
            createdAt: "asc",
          },
        },
      },
    });

    if (!grievance) {
      return NextResponse.json(
        { error: "Grievance not found" },
        { status: 404 }
      );
    }

    // Check if user has access
    if (user.role === "STUDENT" && grievance.studentId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Filter comments for students (hide internal comments)
    if (user.role === "STUDENT") {
      grievance.comments = grievance.comments.filter(
        (comment) => !comment.isInternal
      );
    }

    return NextResponse.json(grievance);
  } catch (error) {
    console.error("Error fetching grievance:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user || (user.role !== "ADMIN" && user.role !== "DEPARTMENT_HEAD")) {
      return NextResponse.json(
        { error: "Only admins can update grievances" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { status, assignedToId } = body;

    const updateData: any = {};
    if (status) {
      updateData.status = status as GrievanceStatus;
      if (status === "RESOLVED") {
        updateData.resolvedAt = new Date();
      }
    }
    if (assignedToId !== undefined) {
      updateData.assignedToId = assignedToId || null;
    }

    const grievance = await prisma.grievance.update({
      where: { id },
      data: updateData,
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        assignedTo: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    // Create notification for student
    if (status && grievance.studentId) {
      await prisma.notification.create({
        data: {
          title: "Grievance Status Updated",
          message: `Your grievance "${grievance.title}" status has been updated to ${status}`,
          type: "STATUS_UPDATE",
          userId: grievance.studentId,
          grievanceId: grievance.id,
        },
      });
    }

    // Create notification for assigned user
    if (assignedToId && assignedToId !== grievance.assignedToId) {
      await prisma.notification.create({
        data: {
          title: "Grievance Assigned",
          message: `You have been assigned to grievance "${grievance.title}"`,
          type: "ASSIGNMENT",
          userId: assignedToId,
          grievanceId: grievance.id,
        },
      });
    }

    return NextResponse.json(grievance);
  } catch (error) {
    console.error("Error updating grievance:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
