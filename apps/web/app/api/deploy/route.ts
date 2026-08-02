import { NextRequest, NextResponse } from "next/server";

const API_BASE = process.env.NEXT_PUBLIC_LEMONHUB_API_URL || "http://127.0.0.1:8787";

export async function POST(request: NextRequest) {
  const session = request.cookies.get("lemonhub_session")?.value;
  if (!session) {
    return NextResponse.json({ success: false, error: "未登录" }, { status: 401 });
  }

  const projectId = request.nextUrl.searchParams.get("projectId");
  if (!projectId) {
    return NextResponse.json({ success: false, error: "缺少 projectId" }, { status: 400 });
  }

  const formData = await request.formData();

  const res = await fetch(`${API_BASE}/api/projects/${projectId}/deploy`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${session}`,
    },
    body: formData,
  });

  const data = await res.json().catch(() => ({ error: "未知错误" }));
  return NextResponse.json(data, { status: res.status });
}
