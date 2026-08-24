import { Module } from "@nestjs/common";
import { AuthModule } from "./modules/auth/auth.module";
import { TenantsModule } from "./modules/tenants/tenants.module";
import { UsersModule } from "./modules/users/users.module";
import { RolesModule } from "./modules/roles/roles.module";
import { PermissionsModule } from "./modules/permissions/permissions.module";
import { ModulesConfigModule } from "./modules/modules-config/modules-config.module";
import { RecordsModule } from "./modules/records/records.module";
import { PromptEngineModule } from "./modules/prompt-engine/prompt-engine.module";

@Module({
  imports: [
    AuthModule,
    TenantsModule,
    UsersModule,
    RolesModule,
    PermissionsModule,
    ModulesConfigModule,
    RecordsModule,
    PromptEngineModule
  ]
})
export class AppModule {}
