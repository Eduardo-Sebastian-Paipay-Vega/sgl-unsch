import { Injectable, NotImplementedException } from '@nestjs/common';
import { LoginRequestDto, AuthTokenResponseDto, UserProfileDto } from '@sgl-unsch/contracts';

@Injectable()
export class IdentityService {
  async login(_credentials: LoginRequestDto): Promise<AuthTokenResponseDto> {
    // Esqueleto arquitectónico para RF-001 (Autenticación @unsch.edu.pe)
    throw new NotImplementedException(
      'M1_IDENTITY: Implementación del flujo de autenticación pendiente de orquestación con LDAP/OAuth2 UNSCH'
    );
  }

  async findProfile(_userId: string): Promise<UserProfileDto> {
    // Esqueleto arquitectónico para RF-003 (Gestión de Cuentas)
    throw new NotImplementedException(
      'M1_IDENTITY: Consulta de perfil institucional pendiente de conexión a base de datos'
    );
  }
}
