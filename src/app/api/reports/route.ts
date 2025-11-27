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

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user || (user.role !== "ADMIN" && user.role !== "DEPARTMENT_HEAD")) {
      return NextResponse.json(
        { error: "Only admins can access reports" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    const dateFilter: any = {};
    if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) {
        dateFilter.createdAt.gte = new Date(startDate);
      }
      if (endDate) {
        dateFilter.createdAt.lte = new Date(endDate);
      }
    }

    // Grievances by category
    const byCategory = await prisma.grievance.groupBy({
      by: ["category"],
      where: dateFilter,
      _count: {
        id: true,
      },
    });

    // Grievances by status
    const byStatus = await prisma.grievance.groupBy({
      by: ["status"],
      where: dateFilter,
      _count: {
        id: true,
      },
    });

    // Total grievances
    const totalGrievances = await prisma.grievance.count({
      where: dateFilter,
    });

    // Pending grievances
    const pendingGrievances = await prisma.grievance.count({
      where: {
        ...dateFilter,
        status: "PENDING",
      },
    });

    // Resolved grievances
    const resolvedGrievances = await prisma.grievance.count({
      where: {
        ...dateFilter,
        status: "RESOLVED",
      },
    });

    // Average resolution time
    const resolvedGrievancesWithTime = await prisma.grievance.findMany({
      where: {
        ...dateFilter,
        status: "RESOLVED",
        resolvedAt: {
          not: null,
        },
      },
      select: {
        createdAt: true,
        resolvedAt: true,
      },
    });

    const averageResolutionTime =
      resolvedGrievancesWithTime.length > 0
        ? resolvedGrievancesWithTime.reduce((acc, g) => {
            const diff = g.resolvedAt!.getTime() - g.createdAt.getTime();
            return acc + diff;
          }, 0) / resolvedGrievancesWithTime.length
        : 0;

    // Grievances by month (last 12 months)
    const last12Months = Array.from({ length: 12 }, (_, i) => {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      return date;
    }).reverse();

    const byMonth = await Promise.all(
      last12Months.map(async (month) => {
        const start = new Date(month.getFullYear(), month.getMonth(), 1);
        const end = new Date(month.getFullYear(), month.getMonth() + 1, 0);
        const count = await prisma.grievance.count({
          where: {
            createdAt: {
              gte: start,
              lte: end,
            },
          },
        });
        return {
          month: month.toISOString().slice(0, 7),
          count,
        };
      })
    );

    return NextResponse.json({
      summary: {
        total: totalGrievances,
        pending: pendingGrievances,
        resolved: resolvedGrievances,
        averageResolutionTimeMs: averageResolutionTime,
        averageResolutionTimeDays:
          averageResolutionTime / (1000 * 60 * 60 * 24),
      },
      byCategory: byCategory.map((item) => ({
        category: item.category,
        count: item._count.id,
      })),
      byStatus: byStatus.map((item) => ({
        status: item.status,
        count: item._count.id,
      })),
      byMonth,
    });
  } catch (error) {
    console.error("Error generating reports:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
