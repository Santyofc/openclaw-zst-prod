import { IsString } from 'class-validator';

export class ValidateInvoiceActionDto {
  @IsString()
  draftId!: string;
}
