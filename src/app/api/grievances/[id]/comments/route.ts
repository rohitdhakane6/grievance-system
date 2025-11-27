import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/db";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { content, isInternal } = body;

    if (!content) {
      return NextResponse.json(
        { error: "Content is required" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Only admins can add internal comments
    if (isInternal && user.role === "STUDENT") {
      return NextResponse.json(
        { error: "Students cannot add internal comments" },
        { status: 403 }
      );
    }

    const grievance = await prisma.grievance.findUnique({
      where: { id },
      include: {
        student: true,
      },
    });

    if (!grievance) {
      return NextResponse.json(
        { error: "Grievance not found" },
        { status: 404 }
      );
    }

    // Check access
    if (user.role === "STUDENT" && grievance.studentId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const comment = await prisma.comment.create({
      data: {
        content,
        isInternal: isInternal || false,
        grievanceId: id,
        userId: session.user.id,
      },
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
    });

    // Create notification for student if comment is not internal
    if (!isInternal && grievance.studentId !== session.user.id) {
      await prisma.notification.create({
        data: {
          title: "New Comment on Your Grievance",
          message: `A new comment has been added to your grievance "${grievance.title}"`,
          type: "COMMENT",
          userId: grievance.studentId,
          grievanceId: grievance.id,
        },
      });
    }

    return NextResponse.json(comment, { status: 201 });
  } catch (error) {
    console.error("Error creating comment:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
