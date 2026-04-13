import { Controller, Get, Headers, NotFoundException, Param } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { buildRequestContext } from '../../common/request-context';
import { AgentsService } from './agents.service';

@Controller('agent-tasks')
export class AgentsController {
  constructor(
    private readonly agentsService: AgentsService,
    private readonly configService: ConfigService,
  ) {}

  @Get()
  async list(@Headers() headers: Record<string, string | string[] | undefined>) {
    const context = buildRequestContext(
      headers,
      this.configService.getOrThrow<string>('DEFAULT_TENANT_ID'),
    );
    return this.agentsService.listTasks(context.tenantId);
  }

  @Get(':id')
  async get(
    @Headers() headers: Record<string, string | string[] | undefined>,
    @Param('id') id: string,
  ) {
    const context = buildRequestContext(
      headers,
      this.configService.getOrThrow<string>('DEFAULT_TENANT_ID'),
    );
    const task = await this.agentsService.getTask(context.tenantId, id);
    if (!task) {
      throw new NotFoundException(`Agent task ${id} not found`);
    }
    return task;
  }
}

