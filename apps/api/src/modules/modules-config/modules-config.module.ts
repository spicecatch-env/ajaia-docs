import { Module } from "@nestjs/common";
import { ModulesConfigService } from "./modules-config.service";

@Module({
  providers: [ModulesConfigService],
  exports: [ModulesConfigService]
})
export class ModulesConfigModule {}
