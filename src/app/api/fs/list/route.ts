import { PathBrowserService } from "@/services/path-browser.service";
import { jsonResponse, routeErrorResponse } from "@/utils/http";

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const pathParam = url.searchParams.get("path") ?? undefined;
    const service = new PathBrowserService();
    const payload = await service.list(pathParam);
    return jsonResponse(payload);
  } catch (error) {
    return routeErrorResponse(error);
  }
}
