import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/db";
import { GrievanceStatus, GrievanceCategory } from "@prisma/client";

export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") as GrievanceStatus | null;
    const category = searchParams.get("category") as GrievanceCategory | null;
    const assignedTo = searchParams.get("assignedTo");
    const studentId = searchParams.get("studentId");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const skip = (page - 1) * limit;

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Build where clause based on user role
    const where: any = {};

    if (user.role === "STUDENT") {
      // Students can only see their own grievances
      where.studentId = session.user.id;
    } else {
      // Admins and Department Heads can see all grievances
      if (studentId) {
        where.studentId = studentId;
      }
      if (status) {
        where.status = status;
      }
      if (category) {
        where.category = category;
      }
      if (assignedTo) {
        where.assignedToId = assignedTo;
      }
    }

    const [grievances, total] = await Promise.all([
      prisma.grievance.findMany({
        where,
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
          _count: {
            select: {
              comments: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        skip,
        take: limit,
      }),
      prisma.grievance.count({ where }),
    ]);

    return NextResponse.json({
      grievances,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching grievances:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user || user.role !== "STUDENT") {
      return NextResponse.json(
        { error: "Only students can submit grievances" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { title, description, category, documents } = body;

    if (!title || !description || !category) {
      return NextResponse.json(
        { error: "Title, description, and category are required" },
        { status: 400 }
      );
    }

    const grievance = await prisma.grievance.create({
      data: {
        title,
        description,
        category: category as GrievanceCategory,
        studentId: String(session.user.id),
        documents: documents
          ? {
              create: documents.map((doc: any) => ({
                fileName: doc.fileName,
                fileUrl: doc.fileUrl,
                fileSize: doc.fileSize,
                mimeType: doc.mimeType,
              })),
            }
          : undefined,
      },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        documents: true,
      },
    });

    // Create notification for admins
    const admins = await prisma.user.findMany({
      where: {
        role: {
          in: ["ADMIN", "DEPARTMENT_HEAD"],
        },
      },
    });

    if (admins.length > 0) {
      await prisma.notification.createMany({
        data: admins.map((admin) => ({
          title: "New Grievance Submitted",
          message: `A new grievance "${title}" has been submitted in ${category}`,
          type: "NEW_GRIEVANCE",
          userId: admin.id,
          grievanceId: grievance.id,
        })),
      });
    }

    return NextResponse.json(grievance, { status: 201 });
  } catch (error) {
    console.error("Error creating grievance:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
