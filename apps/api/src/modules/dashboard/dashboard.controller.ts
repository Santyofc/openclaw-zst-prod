import { Controller, Get, Headers } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { buildRequestContext } from '../../common/request-context';
import { DashboardService } from './dashboard.service';

@Controller('dashboard/agents')
export class DashboardController {
  constructor(
    private readonly dashboardService: DashboardService,
    private readonly configService: ConfigService,
  ) {}

  @Get('summary')
  async summary(@Headers() headers: Record<string, string | string[] | undefined>) {
    const context = buildRequestContext(
      headers,
      this.configService.getOrThrow<string>('DEFAULT_TENANT_ID'),
    );
    return this.dashboardService.getSummary(context.tenantId);
  }
}

