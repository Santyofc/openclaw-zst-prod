import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateLeadDto {
  @IsString()
  @MaxLength(160)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  company?: string;

  @IsString()
  @MaxLength(80)
  contactChannel!: string;

  @IsString()
  @MaxLength(80)
  source!: string;

  @IsString()
  message!: string;

  @IsOptional()
  @IsString()
  budgetHint?: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  phone?: string;
}

