import { IsOptional, IsString, MaxLength } from 'class-validator';

export class IssueInvoiceActionDto {
  @IsString()
  draftId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  requestedBy?: string;
}
