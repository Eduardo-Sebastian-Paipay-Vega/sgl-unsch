import { Controller, Post, Get, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse } from '@nestjs/swagger';
import { IdentityService } from './identity.service';
import { LoginRequestDto, AuthTokenResponseDto, UserProfileDto } from '@sgl-unsch/contracts';

@ApiTags('M1: Identidad y Gobierno UNSCH')
@Controller('auth')
export class IdentityController {
  constructor(private readonly identityService: IdentityService) {}

  @Post('login')
  @ApiOperation({
    summary: 'Autenticación de Usuarios Institucionales (RF-001)',
    description: 'Valida credenciales @unsch.edu.pe y emite tokens JWT seguros'
  })
  @SwaggerResponse({ status: 200, description: 'Sesión iniciada con éxito' })
  async login(@Body() credentials: LoginRequestDto): Promise<AuthTokenResponseDto> {
    return this.identityService.login(credentials);
  }

  @Get('profile/:id')
  @ApiOperation({
    summary: 'Consulta de Perfil de Usuario (RF-003)',
    description: 'Obtiene datos del perfil y roles del usuario en la UNSCH'
  })
  async getProfile(@Param('id') id: string): Promise<UserProfileDto> {
    return this.identityService.findProfile(id);
  }
}
