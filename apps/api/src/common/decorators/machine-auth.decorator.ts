import { SetMetadata } from '@nestjs/common';

export const IS_MACHINE_AUTH_KEY = 'isMachineAuth';
export const MachineAuth = () => SetMetadata(IS_MACHINE_AUTH_KEY, true);
