import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query
} from '@nestjs/common';
import { ApiBearerAuth, ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@sgl-unsch/contracts';
import {
  CurrentUser,
  type AuthenticatedSessionUser
} from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/guards/dynamic-rbac.guard';
import { AcademicService } from '../academic.service';
import {
  CloseSessionBodyDto,
  CreateEnrollmentBodyDto,
  DispatchSessionSupplyDto,
  ListGroupsQueryDto,
  ListSessionsQueryDto,
  OpenSessionBodyDto
} from './academic.dtos';

@ApiTags('Academic Labs (M6)')
@ApiBearerAuth()
@ApiCookieAuth('sgl_session')
@Controller('academico')
export class AcademicoController {
  constructor(private readonly academicService: AcademicService) {}

  @Get('grupos')
  // PD-R04: alineado a la matriz rol × operación (A, L).
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Listar grupos de práctica académica' })
  listGroups(
    @CurrentUser() user: AuthenticatedSessionUser,
    @Query() query: ListGroupsQueryDto
  ) {
    return this.academicService.listGroups(user, query);
  }

  @Get('sesiones')
  // PD-R04: alineado a la matriz rol × operación (A, L).
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Listar sesiones de práctica de laboratorio (RF-055)' })
  listSessions(
    @CurrentUser() user: AuthenticatedSessionUser,
    @Query() query: ListSessionsQueryDto
  ) {
    return this.academicService.listSessions(user, query);
  }

  @Post('sesiones/abrir')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Abrir sesión de práctica en bitácora (RF-055)' })
  openSession(
    @CurrentUser() user: AuthenticatedSessionUser,
    @Body() dto: OpenSessionBodyDto,
    @Headers('idempotency-key') idempotencyKey?: string
  ) {
    return this.academicService.openSession(user, dto, idempotencyKey);
  }

  @Post('sesiones/cerrar')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cerrar sesión de práctica y sellar bitácora SHA-256 (RF-055)' })
  closeSession(
    @CurrentUser() user: AuthenticatedSessionUser,
    @Body() dto: CloseSessionBodyDto,
    @Headers('if-match') ifMatchHeader?: string
  ) {
    return this.academicService.closeSession(user, dto, ifMatchHeader);
  }

  @Get('laboratorios/:id/puestos')
  // PD-R04: alineado a la matriz rol × operación (A, L).
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Listar puestos de trabajo del laboratorio (RF-058)' })
  listLabWorkstations(
    @CurrentUser() user: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string
  ) {
    return this.academicService.listLabWorkstations(user, id);
  }

  @Post('grupos/:id/matriculas')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Asignar estudiante a puesto de trabajo en grupo de práctica (RF-057)' })
  enrollStudent(
    @CurrentUser() user: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateEnrollmentBodyDto,
    @Headers('idempotency-key') idempotencyKey?: string
  ) {
    return this.academicService.enrollStudentInWorkstation(user, id, dto, idempotencyKey);
  }

  @Post('sesiones/:id/despacho-insumos')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Despachar insumos vía Kardex durante sesión de práctica (RF-079)' })
  dispatchSessionSupply(
    @CurrentUser() user: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DispatchSessionSupplyDto,
    @Headers('idempotency-key') idempotencyKey?: string
  ) {
    return this.academicService.dispatchSessionSupply(user, id, dto, idempotencyKey);
  }
}
