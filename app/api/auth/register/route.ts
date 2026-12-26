import { NextResponse } from "next/server";
import { db } from "@/db";
import { profiles as usersTable } from "@/db/schema";
import { eq, or } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { z } from "zod";
import { validatePassword } from "@/lib/password-validation";
import { checkRateLimit } from "@/lib/rate-limit";

const registerSchema = z.object({
  username: z.string().min(3, "ชื่อผู้ใช้ต้องยาวอย่างน้อย 3 ตัวอักษร"),
  email: z.string().email("รูปแบบอีเมลไม่ถูกต้อง"),
  password: z.string().superRefine((pwd, ctx) => {
    const result = validatePassword(pwd);
    if (!result.isValid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: result.errors[0] || "รหัสผ่านยังปลอดภัยไม่พอ",
      });
    }
  }),
});

export async function POST(req: Request) {
  try {
    // Rate limiting: 5 registrations per day per IP
    const ip =
      req.headers.get("x-forwarded-for") ||
      req.headers.get("x-real-ip") ||
      "unknown";
    const limitCheck = await checkRateLimit(
      `register:${ip}`,
      5, // 5 registrations
      24 * 60 * 60 * 1000 // per 24 hours
    );

    if (!limitCheck.allowed) {
      return NextResponse.json(
        { error: "สมัครสมาชิกเกินจำนวนที่กำหนดแล้ว ลองใหม่พรุ่งนี้นะ" },
        { status: 429 }
      );
    }

    const body = await req.json();
    const { username, email, password } = registerSchema.parse(body);

    // Check if user exists
    const existingUser = await db.query.profiles.findFirst({
      where: or(
        eq(usersTable.email, email),
        eq(usersTable.username, username)
      ),
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "อีเมลหรือชื่อผู้ใช้นี้มีคนใช้แล้ว" },
        { status: 400 }
      );
    }

    // Use Better Auth so the credential account and session cookie are created
    // by the same path as the current signup UI.
    return auth.api.signUpEmail({
      asResponse: true, headers: req.headers,
      body: { name: username, username, email, password },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: (error as z.ZodError).issues[0].message },
        { status: 400 }
      );
    }
    console.error("Registration error:", error);
    return NextResponse.json({ error: "สมัครสมาชิกไม่สำเร็จ กรุณาลองใหม่" }, { status: 500 });
  }
}
