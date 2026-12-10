
import { NextRequest, NextResponse } from "next/server";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"
).replace(/\/+$/, "");

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

async function proxy(request: NextRequest, context: RouteContext) {
  try {
    const { path } = await context.params;

    const incomingUrl = new URL(request.url);
    const backendPath = path.map(encodeURIComponent).join("/");
    const trailingSlash = incomingUrl.pathname.endsWith("/") || backendPath === "query";

    const backendUrl = `${API_BASE_URL}/${backendPath}${trailingSlash ? "/" : ""}${incomingUrl.search}`;

    const headers = new Headers();

    const contentType = request.headers.get("content-type");
    const cookie = request.headers.get("cookie");
    const authorization = request.headers.get("authorization");

    if (contentType) headers.set("content-type", contentType);
    if (cookie) headers.set("cookie", cookie);
    if (authorization) headers.set("authorization", authorization);

    const upstream = await fetch(backendUrl, {
      method: request.method,
      headers,
      body:
        request.method === "GET" || request.method === "HEAD"
          ? undefined
          : await request.arrayBuffer(),
      cache: "no-store",
      redirect: "manual",
    });

    const responseHeaders = new Headers();

    const upstreamContentType = upstream.headers.get("content-type");
    if (upstreamContentType) {
      responseHeaders.set("content-type", upstreamContentType);
    }

    const cookies = upstream.headers.getSetCookie();
    for (const cookieValue of cookies) {
      responseHeaders.append("set-cookie", cookieValue);
    }

    return new NextResponse(
      request.method === "HEAD" ? null : upstream.body,
      {
        status: upstream.status,
        headers: responseHeaders,
      }
    );
  } catch (error) {
    console.error("API Proxy Error:", error);

    return NextResponse.json(
      { detail: "Could not reach the backend server." },
      { status: 502 }
    );
  }
}

export {
  proxy as GET,
  proxy as POST,
  proxy as PUT,
  proxy as PATCH,
  proxy as DELETE,
  proxy as OPTIONS,
  proxy as HEAD,
};
