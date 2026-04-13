import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class InvoiceDraftLineItemDto {
  @IsString()
  @MaxLength(200)
  description!: string;

  @IsInt()
  @Min(1)
  quantity!: number;

  @IsInt()
  @Min(0)
  unitPriceCents!: number;
}

export class CreateInvoiceDraftActionDto {
  @IsString()
  @MaxLength(160)
  customerName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  customerEmail?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  customerTaxId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(8)
  currency?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InvoiceDraftLineItemDto)
  lineItems!: InvoiceDraftLineItemDto[];

  @IsOptional()
  @IsInt()
  @Min(0)
  taxCents?: number;

  @IsOptional()
  @IsString()
  leadId?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
