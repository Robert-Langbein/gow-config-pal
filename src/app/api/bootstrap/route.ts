import { BackupService } from "@/services/backup.service";
import { RuntimeTemplateService } from "@/services/runtime-template.service";
import { WolfConfigService } from "@/services/wolf-config.service";
import { jsonResponse, routeErrorResponse } from "@/utils/http";

export async function GET(): Promise<Response> {
  try {
    const runtimeService = new RuntimeTemplateService();
    const backupService = new BackupService();
    const configService = new WolfConfigService();

    const payload = await configService.buildBootstrapPayload(
      await runtimeService.getSnapshot(),
      await backupService.listBackups()
    );

    return jsonResponse(payload);
  } catch (error) {
    return routeErrorResponse(error);
  }
}
