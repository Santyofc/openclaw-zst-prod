import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { buildRequestContext } from '../../common/request-context';
import { AgentActionsService } from './agent-actions.service';
import { AuditLogQueryDto } from './dto/audit-log-query.dto';
import { CreateInvoiceDraftActionDto } from './dto/create-invoice-draft-action.dto';
import { CreateLeadActionDto } from './dto/create-lead-action.dto';
import { CreateTicketActionDto } from './dto/create-ticket-action.dto';
import { IssueInvoiceActionDto } from './dto/issue-invoice-action.dto';
import { UpsertAgentContextDto } from './dto/upsert-agent-context.dto';
import { ValidateInvoiceActionDto } from './dto/validate-invoice-action.dto';

@Controller('agent')
export class AgentActionsController {
  constructor(
    private readonly agentActionsService: AgentActionsService,
    private readonly configService: ConfigService,
  ) {}

  @Post('actions/create_lead')
  async createLead(
    @Headers() headers: Record<string, string | string[] | undefined>,
    @Body() body: CreateLeadActionDto,
  ) {
    const context = this.getContext(headers);
    return this.agentActionsService.createLead(context, body);
  }

  @Post('actions/create_ticket')
  async createTicket(
    @Headers() headers: Record<string, string | string[] | undefined>,
    @Body() body: CreateTicketActionDto,
  ) {
    const context = this.getContext(headers);
    return this.agentActionsService.createTicket(context, body);
  }

  @Post('actions/create_invoice_draft')
  async createInvoiceDraft(
    @Headers() headers: Record<string, string | string[] | undefined>,
    @Body() body: CreateInvoiceDraftActionDto,
  ) {
    const context = this.getContext(headers);
    return this.agentActionsService.createInvoiceDraft(context, body);
  }

  @Post('actions/validate_invoice')
  async validateInvoice(
    @Headers() headers: Record<string, string | string[] | undefined>,
    @Body() body: ValidateInvoiceActionDto,
  ) {
    const context = this.getContext(headers);
    return this.agentActionsService.validateInvoice(context, body);
  }

  @Post('actions/issue_invoice')
  async issueInvoice(
    @Headers() headers: Record<string, string | string[] | undefined>,
    @Body() body: IssueInvoiceActionDto,
  ) {
    const context = this.getContext(headers);
    return this.agentActionsService.issueInvoice(context, body);
  }

  @Post('actions/run_health_check')
  async runHealthCheck(@Headers() headers: Record<string, string | string[] | undefined>) {
    const context = this.getContext(headers);
    return this.agentActionsService.runHealthCheck(context);
  }

  @Get('context/:agentKey/:contextKey')
  async getContextEntry(
    @Headers() headers: Record<string, string | string[] | undefined>,
    @Param('agentKey') agentKey: string,
    @Param('contextKey') contextKey: string,
  ) {
    const context = this.getContext(headers);
    return this.agentActionsService.getContext(context, agentKey, contextKey);
  }

  @Put('context/:agentKey/:contextKey')
  async upsertContextEntry(
    @Headers() headers: Record<string, string | string[] | undefined>,
    @Param('agentKey') agentKey: string,
    @Param('contextKey') contextKey: string,
    @Body() body: UpsertAgentContextDto,
  ) {
    const context = this.getContext(headers);
    return this.agentActionsService.upsertContext(context, agentKey, contextKey, body);
  }

  @Delete('context/:agentKey/:contextKey')
  async deleteContextEntry(
    @Headers() headers: Record<string, string | string[] | undefined>,
    @Param('agentKey') agentKey: string,
    @Param('contextKey') contextKey: string,
  ) {
    const context = this.getContext(headers);
    return this.agentActionsService.deleteContext(context, agentKey, contextKey);
  }

  @Get('audit-log')
  async auditLog(
    @Headers() headers: Record<string, string | string[] | undefined>,
    @Query() query: AuditLogQueryDto,
  ) {
    const context = this.getContext(headers);
    return this.agentActionsService.listAuditLog(context, query);
  }

  private getContext(headers: Record<string, string | string[] | undefined>) {
    const base = buildRequestContext(
      headers,
      this.configService.getOrThrow<string>('DEFAULT_TENANT_ID'),
    );
    const rawAgentKey = headers['x-agent-key'];
    const agentKey =
      (Array.isArray(rawAgentKey) ? rawAgentKey[0] : rawAgentKey) ?? 'zen';

    return {
      tenantId: base.tenantId,
      correlationId: base.correlationId,
      agentKey,
    };
  }
}
