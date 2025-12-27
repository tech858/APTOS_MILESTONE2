import { NextResponse } from "next/server";
import { kycaidFetch } from "@/lib/kyc";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
};

// Handle CORS preflight
export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}



export async function POST(req:Request) {
  try {
    console.log("=== /api/kyc/files POST ===");

    // Step 1: Parse form data
    const form = await req.formData();
    const file = form.get("file");
    console.log("Form keys:", Array.from(form.keys()));

    if (!(file instanceof Blob)) {
      console.error("No file received or file is not a Blob");
      return NextResponse.json(
        { error: "Missing file" },
        { status: 400, headers: corsHeaders }
      );
    }

    // Step 2: Determine filename
    let filename = "upload.jpg";
    if ("name" in file && typeof file.name === "string") {
      filename = file.name;
    }

    console.log("File received:", {
      type: file.type,
      size: file.size,
      filename,
    });

    // Step 3: Prepare FormData to send to KYCAID
    const fd = new FormData();
    fd.append("file", file, filename);
    console.log("FormData prepared, sending to KYCAID...");

    // Step 4: Call KYCAID
    const r = await kycaidFetch("/files", { method: "POST", body: fd });
    console.log("KYCAID response status:", r.status);

    const raw = await r.text();
    console.log("KYCAID raw response:", raw);

    let json = null;
    try {
      json = JSON.parse(raw);
    } catch {
      console.warn("KYCAID response is not JSON, returning raw");
    }

    if (!r.ok) {
      console.error("KYCAID /files error:", r.status, json || raw);
      return NextResponse.json(
        { error: json || raw },
        { status: r.status, headers: corsHeaders }
      );
    }

    console.log("Upload successful:", json);
    return NextResponse.json(json, { headers: corsHeaders });
  } catch (error) {
    console.error("Unhandled error in /api/kyc/files:", error); 
    return NextResponse.json( { error: error instanceof Error ? error.message : "Internal server error" },
       { status: 500, headers: corsHeaders } );

  }
}
