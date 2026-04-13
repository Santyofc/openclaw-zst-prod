import { IsObject, IsOptional } from 'class-validator';

export class UpsertAgentContextDto {
  @IsObject()
  value!: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}
