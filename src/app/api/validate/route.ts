import type { ApplyRequest } from "@/types/wolf";
import { ValidationService } from "@/services/validation.service";
import { assertMutationAuthorized, jsonResponse, routeErrorResponse } from "@/utils/http";

export async function POST(request: Request): Promise<Response> {
  try {
    assertMutationAuthorized(request);
    const body = (await request.json()) as ApplyRequest;
    const validationService = new ValidationService();
    const result = await validationService.validateDraft(body);
    return jsonResponse(result, result.ok ? 200 : 422);
  } catch (error) {
    return routeErrorResponse(error);
  }
}
