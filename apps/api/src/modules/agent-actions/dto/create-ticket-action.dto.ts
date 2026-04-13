import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateTicketActionDto {
  @IsString()
  @MaxLength(160)
  title!: string;

  @IsString()
  description!: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  priority?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  channel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  externalRef?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  requesterName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  requesterEmail?: string;

  @IsOptional()
  @IsString()
  leadId?: string;
}
