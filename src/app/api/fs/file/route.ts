import { NextResponse } from "next/server";

import { PathBrowserService } from "@/services/path-browser.service";
import { routeErrorResponse } from "@/utils/http";

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const pathParam = url.searchParams.get("path");
    if (!pathParam) {
      return NextResponse.json({ error: "Missing path query parameter." }, { status: 400 });
    }

    const service = new PathBrowserService();
    const file = await service.readFileForPreview(pathParam);

    const contentType =
      file.extension === ".png"
        ? "image/png"
        : file.extension === ".jpg" || file.extension === ".jpeg"
          ? "image/jpeg"
          : file.extension === ".svg"
            ? "image/svg+xml"
            : "text/plain; charset=utf-8";

    return new NextResponse(new Uint8Array(file.content), {
      status: 200,
      headers: {
        "Content-Type": contentType
      }
    });
  } catch (error) {
    return routeErrorResponse(error);
  }
}
