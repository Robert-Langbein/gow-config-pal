import { RollbackService } from "@/services/rollback.service";
import { assertMutationAuthorized, jsonResponse, routeErrorResponse } from "@/utils/http";

export async function POST(request: Request): Promise<Response> {
  try {
    assertMutationAuthorized(request);
    const body = (await request.json()) as { backupId?: string };
    const service = new RollbackService();
    const result = await service.rollback(body.backupId);
    return jsonResponse(result, result.ok ? 200 : 500);
  } catch (error) {
    return routeErrorResponse(error);
  }
}
