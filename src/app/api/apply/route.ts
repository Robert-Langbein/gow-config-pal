import type { ApplyRequest } from "@/types/wolf";
import { ApplyEngineService } from "@/services/apply-engine.service";
import { assertMutationAuthorized, jsonResponse, routeErrorResponse } from "@/utils/http";

export async function POST(request: Request): Promise<Response> {
  try {
    assertMutationAuthorized(request);
    const body = (await request.json()) as ApplyRequest;
    const service = new ApplyEngineService();
    const result = await service.apply(body);
    return jsonResponse(result, result.ok ? 200 : 500);
  } catch (error) {
    return routeErrorResponse(error);
  }
}
