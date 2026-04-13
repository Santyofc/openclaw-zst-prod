import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateLeadActionDto {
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
  @MaxLength(160)
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string;

  @IsOptional()
  @IsString()
  budgetHint?: string;
}
