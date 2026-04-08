import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const segments = await prisma.segment.findMany({
      include: {
        _count: {
          select: { categories: true },
        },
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json(
      segments.map((seg) => ({
        ...seg,
        categoryCount: seg._count.categories,
      }))
    );
  } catch (error) {
    console.error("Error fetching segments:", error);
    return NextResponse.json(
      { error: "Failed to fetch segments" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { name, slug, color, textColor, description } = body;

    if (!name || !slug) {
      return NextResponse.json(
        { error: "Name and slug are required" },
        { status: 400 }
      );
    }

    const existingSegment = await prisma.segment.findUnique({
      where: { slug },
    });

    if (existingSegment) {
      return NextResponse.json(
        { error: "Slug already exists" },
        { status: 400 }
      );
    }

    const segment = await prisma.segment.create({
      data: {
        name,
        slug,
        color: color || "bg-emerald-100",
        textColor: textColor || "text-emerald-800",
        description: description || "",
      },
    });

    return NextResponse.json(segment, { status: 201 });
  } catch (error) {
    console.error("Error creating segment:", error);
    return NextResponse.json(
      { error: "Failed to create segment" },
      { status: 500 }
    );
  }
}
