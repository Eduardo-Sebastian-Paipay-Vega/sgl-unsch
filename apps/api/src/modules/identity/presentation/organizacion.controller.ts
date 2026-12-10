import { Body, Controller, Delete, Get, Headers, Param, ParseUUIDPipe, Patch, Post, Query, Res } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { UserRole, type FacultyDto, type LabCustodianDto, type LaboratoryDto, type SchoolDto } from '@sgl-unsch/contracts';
import { CurrentUser, type AuthenticatedSessionUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/guards/dynamic-rbac.guard';
import { formatEtag, parseIfMatchVersion } from '../../../common/http/etag';
import { OrganizationService } from '../application/organization.service';
import {
  AssignCustodianBodyDto,
  CreateFacultyBodyDto,
  CreateLaboratoryBodyDto,
  CreateSchoolBodyDto,
  UpdateFacultyBodyDto,
  UpdateLaboratoryBodyDto,
  UpdateSchoolBodyDto
} from './identity.dtos';

@ApiTags('M1: Identidad y Gobierno UNSCH')
@Controller()
export class OrganizacionController {
  constructor(private readonly orgService: OrganizationService) {}

  @Get('facultades')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Listar facultades universitarias (RF-003)' })
  listFaculties(): Promise<FacultyDto[]> {
    return this.orgService.listFaculties();
  }

  @Post('facultades')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Crear facultad universitaria (RF-003)' })
  createFaculty(
    @CurrentUser() user: AuthenticatedSessionUser,
    @Body() dto: CreateFacultyBodyDto,
    @Headers('idempotency-key') idempotencyKey?: string
  ): Promise<FacultyDto> {
    return this.orgService.createFaculty(user, dto, idempotencyKey);
  }

  @Patch('facultades/:id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Actualizar facultad universitaria con If-Match (RF-003, RF-039)' })
  async updateFaculty(
    @CurrentUser() user: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('if-match') ifMatch: string | undefined,
    @Body() dto: UpdateFacultyBodyDto,
    @Res({ passthrough: true }) res: Response
  ): Promise<FacultyDto> {
    const version = parseIfMatchVersion(ifMatch, true)!;
    const updated = await this.orgService.updateFaculty(user, id, version, dto);
    res.setHeader('ETag', formatEtag(updated.version));
    return updated;
  }

  @Get('escuelas')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Listar escuelas profesionales (RF-004)' })
  listSchools(@Query('facultadId') facultadId?: string): Promise<SchoolDto[]> {
    return this.orgService.listSchools(facultadId);
  }

  @Post('escuelas')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Crear escuela profesional (RF-004)' })
  createSchool(@CurrentUser() user: AuthenticatedSessionUser, @Body() dto: CreateSchoolBodyDto): Promise<SchoolDto> {
    return this.orgService.createSchool(user, dto);
  }

  @Patch('escuelas/:id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Actualizar escuela profesional con If-Match (RF-004, RF-039)' })
  async updateSchool(
    @CurrentUser() user: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('if-match') ifMatch: string | undefined,
    @Body() dto: UpdateSchoolBodyDto,
    @Res({ passthrough: true }) res: Response
  ): Promise<SchoolDto> {
    const version = parseIfMatchVersion(ifMatch, true)!;
    const updated = await this.orgService.updateSchool(user, id, version, dto);
    res.setHeader('ETag', formatEtag(updated.version));
    return updated;
  }

  @Get('laboratorios')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Listar laboratorios filtrados por ámbito (RF-005)' })
  listLabs(@CurrentUser() user: AuthenticatedSessionUser): Promise<LaboratoryDto[]> {
    return this.orgService.listLaboratories(user);
  }

  @Get('laboratorios/:id')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Detalle de laboratorio (RF-005)' })
  async getLab(@Param('id', ParseUUIDPipe) id: string, @Res({ passthrough: true }) res: Response): Promise<LaboratoryDto> {
    const lab = await this.orgService.getLaboratoryById(id);
    res.setHeader('ETag', formatEtag(lab.version));
    return lab;
  }

  @Post('laboratorios')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Crear laboratorio o depósito (RF-005)' })
  createLab(@CurrentUser() user: AuthenticatedSessionUser, @Body() dto: CreateLaboratoryBodyDto): Promise<LaboratoryDto> {
    return this.orgService.createLaboratory(user, dto);
  }

  @Patch('laboratorios/:id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Actualizar laboratorio con If-Match (RF-005, RF-039)' })
  async updateLab(
    @CurrentUser() user: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('if-match') ifMatch: string | undefined,
    @Body() dto: UpdateLaboratoryBodyDto,
    @Res({ passthrough: true }) res: Response
  ): Promise<LaboratoryDto> {
    const version = parseIfMatchVersion(ifMatch, true)!;
    const updated = await this.orgService.updateLaboratory(user, id, version, dto);
    res.setHeader('ETag', formatEtag(updated.version));
    return updated;
  }

  @Get('laboratorios/:id/responsables')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Historial y custodios vigentes del laboratorio (RF-006)' })
  listCustodians(@Param('id', ParseUUIDPipe) id: string): Promise<LabCustodianDto[]> {
    return this.orgService.listCustodians(id);
  }

  @Post('laboratorios/:id/responsables')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Designar responsable custodio del laboratorio (RF-006)' })
  assignCustodian(
    @CurrentUser() user: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignCustodianBodyDto
  ): Promise<LabCustodianDto> {
    return this.orgService.assignCustodian(user, id, dto);
  }

  @Delete('laboratorios/:id/responsables/:usuarioId')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Desvincular responsable custodio del laboratorio (RF-006)' })
  removeCustodian(
    @CurrentUser() user: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('usuarioId', ParseUUIDPipe) usuarioId: string
  ): Promise<{ ok: true }> {
    return this.orgService.removeCustodian(user, id, usuarioId);
  }
}
