import { NextResponse } from "next/server";

import { HttpError } from "@/utils/errors";

export function jsonResponse(data: unknown, status = 200): NextResponse {
  return NextResponse.json(data, { status });
}

export function routeErrorResponse(error: unknown): NextResponse {
  if (error instanceof HttpError) {
    return jsonResponse({ error: error.message }, error.status);
  }

  return jsonResponse(
    {
      error: error instanceof Error ? error.message : "Unexpected server error."
    },
    500
  );
}

export function assertMutationAuthorized(request: Request): void {
  const configuredToken = process.env.WCP_MUTATION_TOKEN;
  if (!configuredToken) {
    return;
  }

  const bearer = request.headers.get("authorization");
  const headerToken = request.headers.get("x-wcp-token");
  const requestToken =
    headerToken ??
    (bearer?.startsWith("Bearer ") ? bearer.slice("Bearer ".length).trim() : undefined);

  if (requestToken !== configuredToken) {
    throw new HttpError("Mutation token is missing or invalid.", 401);
  }
}
