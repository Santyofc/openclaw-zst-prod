import { Global, Module } from '@nestjs/common';

import { LiteLlmService } from './litellm.service';

@Global()
@Module({
  providers: [LiteLlmService],
  exports: [LiteLlmService],
})
export class LlmModule {}

