import { NextResponse } from "next/server";

import { commitAdminAdCreativeUpload } from "@/lib/admin-api";
import { upsertPartnerFromAdminDto } from "@/lib/partner-store";
import { requirePortalPartner } from "@/lib/portal-route-auth";

export async function POST(request: Request) {
  const auth = await requirePortalPartner();
  if (!auth.ok) return auth.response;
  const { partner } = auth;

  const body = await request.json().catch(() => null);
  const result = await commitAdminAdCreativeUpload(partner.id, {
    label: String(body?.label ?? "Advertisement creative"),
    fileName: String(body?.fileName ?? ""),
    mimeType: String(body?.mimeType ?? ""),
    fileSizeBytes: Number(body?.fileSizeBytes) || 0,
    storageBucket: String(body?.storageBucket ?? ""),
    storagePath: String(body?.storagePath ?? ""),
    ifMatchToken:
      body?.ifMatchToken === undefined ? undefined : String(body.ifMatchToken ?? ""),
  });
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, ...(result.partner ?? {}) },
      { status: result.status }
    );
  }

  upsertPartnerFromAdminDto(result.partner);

  return NextResponse.json(result.partner);
}
