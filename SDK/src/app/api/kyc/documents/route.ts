// app/api/kyc/documents/route.ts
import { kycaidFetch } from "@/lib/kyc";
import { NextResponse } from "next/server";

// Allow the types your tenant accepts. Keep both spellings just in case.
const ALLOWED = new Set([
  "PASSPORT",
  "GOVERNMENT_ID",
  "RESIDENCE_PERMIT",
  "SELFIE_IMAGE",
  "DRIVER_LICENSE",   // some tenants use this
  "DRIVERS_LICENSE",  // yours uses this
]);

function clean<T extends Record<string, unknown>>(obj: T) {
  // Remove empty strings / null / undefined so KYCAID doesn’t 422
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === "" || v === null || v === undefined) continue;
    out[k] = v;
  }
  return out;
}

export async function POST(req: Request) {
  const b = await req.json();

  // Normalize & validate type
  const rawType = String(b.type || "");
  // accept common UI inputs (driver-license etc.), normalize to API
  let type = rawType.replace(/-/g, "_").toUpperCase();
  if (!ALLOWED.has(type)) {
    // Small fallback: if "DRIVER_LICENSE" is sent and your tenant expects "DRIVERS_LICENSE"
    if (type === "DRIVER_LICENSE" && ALLOWED.has("DRIVERS_LICENSE")) type = "DRIVERS_LICENSE";
  }
  if (!ALLOWED.has(type)) {
    return NextResponse.json(
      { error: { type: "validation", errors: [{ parameter: "type", message: `Unsupported type: ${type}` }] } },
      { status: 422 }
    );
  }

  // Build payload with your working fields
  const payload = clean({
    applicant_id: b.applicant_id,                 // required
    type,                                         // "DRIVERS_LICENSE" for your tenant
    front_side_id: b.front_side_id,               // required for doc
    back_side_id: b.back_side_id,                 // recommended for licenses
    document_number: b.document_number,           // optional
    additional_number: b.additional_number,       // optional (your tenant supports this)
    issue_date: b.issue_date,                     // "YYYY-MM-DD" or omit
    expiry_date: b.expiry_date,                   // "YYYY-MM-DD" or omit
    issuing_authority: b.issuing_authority,
    selfie_side_id: b.selfie_side_id,            //facematch
    auto_verify: true,       // optional
  });

  // Guard: front/back must not be identical (often causes validation issues)
  if (payload.front_side_id && payload.back_side_id && payload.front_side_id === payload.back_side_id) {
    return NextResponse.json(
      { error: { type: "validation", errors: [{ parameter: "back_side_id", message: "Back side must be a different file than front side." }] } },
      { status: 422 }
    );
  }

  const r = await kycaidFetch("/documents", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const raw = await r.text();
  let json: unknown = null; try { json = JSON.parse(raw); } catch {}
  if (!r.ok) {
    console.error("KYCAID /documents error", r.status, json ?? raw);
    return NextResponse.json({ error: json ?? raw }, { status: r.status });
  }
  // Expect: { document_id: "..." }
  return NextResponse.json(json);
}
