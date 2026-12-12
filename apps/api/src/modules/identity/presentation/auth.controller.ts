import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query, Req, Res } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { UserRole, type LoginResponseDto, type PublicTenantContextDto, type UserProfileDto } from '@sgl-unsch/contracts';
import { CurrentUser, type AuthenticatedSessionUser } from '../../../common/decorators/current-user.decorator';
import { Public } from '../../../common/decorators/public.decorator';
import { Roles } from '../../../common/guards/dynamic-rbac.guard';
import { extractTenantSubdomain } from '../../../infrastructure/database/tenant-context';
import { AuthService } from '../application/auth.service';
import { PasswordResetService } from '../application/password-reset.service';
import { JitProvisionBodyDto, LoginBodyDto, RequestPasswordResetBodyDto, ResetPasswordBodyDto } from './identity.dtos';
import { TurnstileVerifierService } from '../infrastructure/turnstile-verifier.service';

@ApiTags('M1: Identidad y Gobierno UNSCH')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly passwordReset: PasswordResetService,
    private readonly turnstile: TurnstileVerifierService
  ) {}

  @Get('tenant')
  @Public()
  @ApiOperation({ summary: 'Resolución pública de tenant/carrera/facultad por subdominio (RF-001)' })
  resolveTenant(
    @Req() req: Request,
    @Query('subdominio') subdominio?: string
  ): Promise<PublicTenantContextDto> {
    return this.authService.resolvePublicTenant(req, subdominio);
  }

  @Post('login')
  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Inicio de sesión institucional con cookie HttpOnly sgl_sid (RF-001)' })
  async login(
    @Body() dto: LoginBodyDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response
  ): Promise<LoginResponseDto> {
    await this.turnstile.verify(dto.turnstileToken, 'login', req.ip);
    return this.authService.login(dto.email, dto.password, req, res);
  }

  @Post('jit')
  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Auto-registro automático (JIT) para docentes y estudiantes @unsch.edu.pe (P-03)' })
  async jitProvision(
    @Body() dto: JitProvisionBodyDto,
    @Req() req: Request & { id?: unknown }
  ) {
    return this.authService.provisionJitAccount(dto, {
      ip: req.ip ?? null,
      userAgent: req.header('user-agent') ?? null,
      correlationId: req.id ? String(req.id) : null,
      subdomain: extractTenantSubdomain(
        req.header('x-forwarded-host') ?? req.header('host'),
        req.header('x-tenant-subdomain')
      )
    });
  }

  @Post('recuperar-contrasena')
  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Solicitar enlace de recuperación de contraseña; responde igual exista o no la cuenta (RF-001, CHG-0008)' })
  async requestPasswordReset(
    @Body() dto: RequestPasswordResetBodyDto,
    @Req() req: Request & { id?: unknown }
  ): Promise<{ accepted: true }> {
    await this.turnstile.verify(dto.turnstileToken, 'password-reset', req.ip);
    await this.passwordReset.requestReset(dto.email, {
      ip: req.ip ?? null,
      userAgent: req.header('user-agent') ?? null,
      correlationId: req.id ? String(req.id) : null
    });
    return { accepted: true };
  }

  @Post('restablecer-contrasena')
  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Fijar una contraseña nueva con el token recibido por correo; cierra todas las sesiones (RF-001, CHG-0008)' })
  async resetPassword(@Body() dto: ResetPasswordBodyDto, @Req() req: Request & { id?: unknown }): Promise<void> {
    await this.passwordReset.resetPassword(dto.token, dto.newPassword, {
      ip: req.ip ?? null,
      userAgent: req.header('user-agent') ?? null,
      correlationId: req.id ? String(req.id) : null
    });
  }

  @Post('logout')
  @Roles(
    UserRole.ADMIN,
    UserRole.RESPONSABLE_FACULTAD,
    UserRole.RESPONSABLE_LAB,
    UserRole.TECNICO,
    UserRole.DOCENTE,
    UserRole.ESTUDIANTE
  )
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cierre de sesión y revocación inmediata en Redis (RF-001)' })
  async logout(
    @CurrentUser() user: AuthenticatedSessionUser,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response
  ): Promise<{ ok: true }> {
    return this.authService.logout(user, req, res);
  }

  @Get('me')
  @Roles(
    UserRole.ADMIN,
    UserRole.RESPONSABLE_FACULTAD,
    UserRole.RESPONSABLE_LAB,
    UserRole.TECNICO,
    UserRole.DOCENTE,
    UserRole.ESTUDIANTE
  )
  @ApiOperation({ summary: 'Perfil de sesión activa, roles y ámbitos (RF-001, RF-002)' })
  async me(@CurrentUser() user: AuthenticatedSessionUser): Promise<UserProfileDto> {
    return this.authService.getMe(user);
  }
}
