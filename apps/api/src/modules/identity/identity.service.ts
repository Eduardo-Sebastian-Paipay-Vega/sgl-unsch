import { Injectable } from '@nestjs/common';
import { KyselyIdentityRepository } from './infrastructure/kysely-identity.repository';

/**
 * Puerto público de M1 (IdentityService / OrganizationQueryPort) según boundaries.json.
 */
@Injectable()
export class IdentityService {
  constructor(private readonly repo: KyselyIdentityRepository) {}

  async findLaboratoryById(id: string) {
    return this.repo.findLabById(id);
  }

  async findUserById(id: string) {
    return this.repo.findUserById(id);
  }
}
