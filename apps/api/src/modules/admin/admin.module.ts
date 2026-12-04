import { Module } from '@nestjs/common';
import { AdminAuthController } from './admin-auth.controller';
import { AdminAuthService } from './admin-auth.service';
import { AdminAuthGuard } from './admin-auth.guard';
import { AdminController } from './admin.controller';

@Module({
  controllers: [AdminAuthController, AdminController],
  providers: [AdminAuthService, AdminAuthGuard],
})
export class AdminModule {}
