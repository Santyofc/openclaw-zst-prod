import { Body, Controller, Get, Headers, Param, Post } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { buildRequestContext } from '../../common/request-context';
import { CreateLeadDto } from './dto/create-lead.dto';
import { LeadsService } from './leads.service';

@Controller('leads')
export class LeadsController {
  constructor(
    private readonly leadsService: LeadsService,
    private readonly configService: ConfigService,
  ) {}

  @Post()
  async create(
    @Headers() headers: Record<string, string | string[] | undefined>,
    @Body() body: CreateLeadDto,
  ) {
    const context = buildRequestContext(
      headers,
      this.configService.getOrThrow<string>('DEFAULT_TENANT_ID'),
    );
    return this.leadsService.createLead(context.tenantId, context.correlationId, body);
  }

  @Get()
  async list(@Headers() headers: Record<string, string | string[] | undefined>) {
    const context = buildRequestContext(
      headers,
      this.configService.getOrThrow<string>('DEFAULT_TENANT_ID'),
    );
    return this.leadsService.listLeads(context.tenantId);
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
    return this.leadsService.getLead(context.tenantId, id);
  }
}

