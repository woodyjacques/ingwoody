import { Controller, Get } from '@nestjs/common';

@Controller()
export class HealthController {
  @Get()
  root() {
    return { ok: true, service: 'talento-api', time: new Date().toISOString() };
  }

  @Get('health')
  health() {
    return { ok: true };
  }
}
