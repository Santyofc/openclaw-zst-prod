import 'reflect-metadata';

import { ConfigService } from '@nestjs/config';

import { OpenClawService } from '../modules/openclaw/openclaw.service';

async function main() {
  const configService = new ConfigService(process.env);
  const service = new OpenClawService(configService);
  const result = await service.probe();

  // eslint-disable-next-line no-console
  console.log(JSON.stringify(result, null, 2));

  if (!result.ok) {
    process.exit(1);
  }
}

main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exit(1);
});
