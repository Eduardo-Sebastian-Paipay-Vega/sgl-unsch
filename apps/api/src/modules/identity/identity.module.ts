import { Module } from '@nestjs/common';
import { AuthService } from './application/auth.service';
import { PasswordResetService } from './application/password-reset.service';
import { OrganizationService } from './application/organization.service';
import { UsersService } from './application/users.service';
import { IdentityService } from './identity.service';
import { KyselyIdentityRepository } from './infrastructure/kysely-identity.repository';
import { TurnstileVerifierService } from './infrastructure/turnstile-verifier.service';
import { AuthController } from './presentation/auth.controller';
import { IntegracionController } from './presentation/integracion.controller';
import { OrganizacionController } from './presentation/organizacion.controller';
import { UsuariosController } from './presentation/usuarios.controller';

@Module({
  controllers: [AuthController, IntegracionController, OrganizacionController, UsuariosController],
  providers: [KyselyIdentityRepository, TurnstileVerifierService, AuthService, PasswordResetService, OrganizationService, UsersService, IdentityService],
  exports: [IdentityService, AuthService]
})
export class IdentityModule {}
