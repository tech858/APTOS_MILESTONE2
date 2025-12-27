// Lazy-load KYCAID config to avoid accessing server env vars on client
function getKYCAID() {
  // Only access env when actually needed (server-side only)
  if (typeof window !== 'undefined') {
    throw new Error("KYCAID config can only be accessed server-side");
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { env } = require("@/lib/config/env");
  return {
    BASE: env.KYCAID_API_BASE || "",
    TOKEN: env.KYCAID_API_TOKEN || "",
    FORM_ID: env.KYCAID_FORM_ID || "",
    AML_FORM_ID: env.KYCAID_AML_FORM_ID || "",
  };
}

type KYCAIDConfig = ReturnType<typeof getKYCAID>;

// Export KYCAID as a lazy getter for server-side use in API routes
export const KYCAID: KYCAIDConfig = new Proxy({} as KYCAIDConfig, {
  get(_target, prop: keyof KYCAIDConfig) {
    const config = getKYCAID();
    return config[prop];
  }
}) as KYCAIDConfig;

export async function kycaidFetch(path: string, init: RequestInit = {}) {
  const KYCAID = getKYCAID();
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Token ${KYCAID.TOKEN}`); // required
  return fetch(`${KYCAID.BASE}${path}`, { ...init, headers });
}
export async function createApplicant(
  firstName: string,
  lastName: string,
  dob: string,
  email: string,
  userId: string,
  country?: string,
  gender?:string

): Promise<string> {
  const body = {
    first_name: firstName,
    last_name: lastName,
    dob,
    country,
    email,
    userId,
    gender,
  };

  const res = await fetch("/api/kyc/applicants", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(JSON.stringify(data.error));
  }


  console.log("Applicant created with ID:", data.applicant_id);

  return data.applicant_id;
}

