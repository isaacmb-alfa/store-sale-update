import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const email = searchParams.get("email")?.toLowerCase().trim();
  const pass = searchParams.get("pass");

  if (!email || !pass) {
    return NextResponse.json({ error: "Missing email or pass params" }, { status: 400 });
  }

  let step = "START";
  let user = null;
  try {
    step = "PRISMA_QUERY";
    user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return NextResponse.json({ 
        status: "FAIL", 
        reason: "User not found", 
        tried_email: email 
      });
    }

    step = "BCRYPT_COMPARE";
    // Forzado a string para evitar nulos
    const passwordHash = user.password || "";
    const match = await bcrypt.compare(pass, passwordHash);
    
    step = "SERIALIZATION";
    const response = {
      status: match ? "SUCCESS" : "FAIL",
      reason: match ? "Login would work" : "Password mismatch",
      user_data: {
        id: user.id || "no-id",
        email: user.email || "no-email",
        role: String(user.role) || "no-role",
        has_password: !!user.password
      },
      tried_email: email,
    };
    
    return NextResponse.json(response);
  } catch (error: any) {
    return NextResponse.json({ 
      status: "ERROR", 
      step_failed: step,
      error_message: error?.message || "Unknown error",
      user_found: !!user
    }, { status: 500 });
  }
}
