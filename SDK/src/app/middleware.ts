// middleware.ts
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { NextResponse } from "next/server";

const redis = Redis.fromEnv();

// 10 requests per 1 minute per IP
const ratelimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "1 m"),
});

export default async function middleware(req: Request) {
  if (!req.url.includes("/api/")) {
    return NextResponse.next(); // only limit API routes
  }

  const ip = req.headers.get("x-forwarded-for") ?? "127.0.0.1";
  const { success, reset } = await ratelimit.limit(ip);

  if (!success) {
    return new NextResponse("Too Many Requests", {
      status: 429,
      headers: { "Retry-After": reset.toString() },
    });
  }

  return NextResponse.next();
}

// Apply only to /api/*
export const config = {
  matcher: ["/api/:path*"],
};
