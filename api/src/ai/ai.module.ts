import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiUsage } from './entities/ai-usage.entity';
import { AI_PROVIDER, AiService } from './ai.service';
import { AnthropicProvider } from './providers/anthropic.provider';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([AiUsage])],
  providers: [{ provide: AI_PROVIDER, useClass: AnthropicProvider }, AiService],
  exports: [AiService],
})
export class AiModule {}
