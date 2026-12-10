import { Body, Controller, Get, Headers, Param, ParseUUIDPipe, Patch, Post, Query, Res } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { UserAccountStatus, UserRole, type PaginatedResult, type UserProfileDto } from '@sgl-unsch/contracts';
import { CurrentUser, type AuthenticatedSessionUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/guards/dynamic-rbac.guard';
import { formatEtag, parseIfMatchVersion } from '../../../common/http/etag';
import { UsersService } from '../application/users.service';
import { CreateUserBodyDto, UpdateUserBodyDto, UpdateUserStatusBodyDto } from './identity.dtos';

@ApiTags('M1: Identidad y Gobierno UNSCH')
@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Listar cuentas de usuario, roles y ámbitos (RF-051, RF-002)' })
  listUsers(
    @Query('estadoCuenta') estadoCuenta?: UserAccountStatus,
    @Query('page') page?: number,
    @Query('pageSize') pageSize?: number
  ): Promise<PaginatedResult<UserProfileDto>> {
    return this.usersService.listUsers({ estadoCuenta, page, pageSize });
  }

  @Get(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Consultar detalle de usuario por ID (RF-051)' })
  async getUser(
    @Param('id', ParseUUIDPipe) id: string,
    @Res({ passthrough: true }) res: Response
  ): Promise<UserProfileDto> {
    const user = await this.usersService.getUserById(id);
    res.setHeader('ETag', formatEtag(user.version));
    return user;
  }

  @Post()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Crear cuenta de usuario con roles y ámbitos (RF-051)' })
  createUser(@CurrentUser() actor: AuthenticatedSessionUser, @Body() dto: CreateUserBodyDto): Promise<UserProfileDto> {
    return this.usersService.createUser(actor, dto);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Editar datos de usuario con If-Match (RF-051, RF-039)' })
  async updateUser(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('if-match') ifMatch: string | undefined,
    @Body() dto: UpdateUserBodyDto,
    @Res({ passthrough: true }) res: Response
  ): Promise<UserProfileDto> {
    const version = parseIfMatchVersion(ifMatch, true)!;
    const updated = await this.usersService.updateUser(actor, id, version, dto);
    res.setHeader('ETag', formatEtag(updated.version));
    return updated;
  }

  @Patch(':id/estado')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Cambiar estado de cuenta y revocar sesiones en Redis (RF-051, RN-SEG-15)' })
  async changeStatus(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('if-match') ifMatch: string | undefined,
    @Body() dto: UpdateUserStatusBodyDto,
    @Res({ passthrough: true }) res: Response
  ): Promise<UserProfileDto> {
    const version = parseIfMatchVersion(ifMatch, true)!;
    const updated = await this.usersService.changeUserStatus(actor, id, version, dto.estadoCuenta);
    res.setHeader('ETag', formatEtag(updated.version));
    return updated;
  }
}
