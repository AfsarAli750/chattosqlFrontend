import { NextRequest, NextResponse } from "next/server";

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/+$/, "");

async function proxy(request: NextRequest, context: { params: { path: string[] } }) {
  const incomingUrl = new URL(request.url);
  const backendUrl = `${API_BASE_URL}/${context.params.path.map(encodeURIComponent).join("/")}${incomingUrl.search}`;
  const headers = new Headers();
  const contentType = request.headers.get("content-type");
  const cookie = request.headers.get("cookie");

  if (contentType) headers.set("content-type", contentType);
  if (cookie) headers.set("cookie", cookie);

  try {
    const upstream = await fetch(backendUrl, {
      method: request.method,
      headers,
      body: request.method === "GET" ? undefined : await request.arrayBuffer(),
      cache: "no-store",
    });
    const responseHeaders = new Headers();
    const upstreamContentType = upstream.headers.get("content-type");
    const setCookie = upstream.headers.get("set-cookie");

    if (upstreamContentType) responseHeaders.set("content-type", upstreamContentType);
    if (setCookie) responseHeaders.set("set-cookie", setCookie);

    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Unknown network error";
    return NextResponse.json(
      { detail: `Could not reach the backend at ${API_BASE_URL}: ${reason}` },
      { status: 502 },
    );
  }
}

export function GET(request: NextRequest, context: { params: { path: string[] } }) {
  return proxy(request, context);
}

export function POST(request: NextRequest, context: { params: { path: string[] } }) {
  return proxy(request, context);
}
