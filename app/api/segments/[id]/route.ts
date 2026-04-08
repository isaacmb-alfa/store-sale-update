import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { name, slug, color, textColor, description } = body;

    const existingSegment = await prisma.segment.findUnique({
      where: { id },
    });

    if (!existingSegment) {
      return NextResponse.json(
        { error: "Segment not found" },
        { status: 404 }
      );
    }

    if (slug && slug !== existingSegment.slug) {
      const duplicateSlug = await prisma.segment.findUnique({
        where: { slug },
      });

      if (duplicateSlug) {
        return NextResponse.json(
          { error: "Slug already exists" },
          { status: 400 }
        );
      }
    }

    const updatedSegment = await prisma.segment.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(slug && { slug }),
        ...(color && { color }),
        ...(textColor && { textColor }),
        ...(description !== undefined && { description }),
      },
    });

    return NextResponse.json(updatedSegment);
  } catch (error) {
    console.error("Error updating segment:", error);
    return NextResponse.json(
      { error: "Failed to update segment" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const segment = await prisma.segment.findUnique({
      where: { id },
      include: { _count: { select: { categories: true } } },
    });

    if (!segment) {
      return NextResponse.json(
        { error: "Segment not found" },
        { status: 404 }
      );
    }

    if (segment._count.categories > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete. This segment has ${segment._count.categories} category(ies)`,
        },
        { status: 400 }
      );
    }

    await prisma.segment.delete({
      where: { id },
    });

    return NextResponse.json({ message: "Segment deleted" });
  } catch (error) {
    console.error("Error deleting segment:", error);
    return NextResponse.json(
      { error: "Failed to delete segment" },
      { status: 500 }
    );
  }
}
