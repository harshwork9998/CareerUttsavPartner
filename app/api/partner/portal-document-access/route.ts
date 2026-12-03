import { NextResponse } from "next/server";

import { fetchAdminPortalDocumentAccessUrl } from "@/lib/admin-api";
import { requirePortalPartner } from "@/lib/portal-route-auth";

export async function GET(request: Request) {
  const auth = await requirePortalPartner();
  if (!auth.ok) return auth.response;
  const { partner } = auth;

  const kind = new URL(request.url).searchParams.get("kind")?.trim() ?? "";
  if (!kind) {
    return NextResponse.json({ error: "Invalid kind" }, { status: 400 });
  }

  const result = await fetchAdminPortalDocumentAccessUrl(partner.id, kind);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ url: result.url });
}
