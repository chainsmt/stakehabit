import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import { nameSchema, type SessionUser } from '../auth/auth.service.js';
import {
  CurrentUser,
  SessionGuard,
  SessionToken,
} from '../auth/session.guard.js';
import { ZodPipe } from '../zod-pipe.js';
import { PasskeysService } from './passkeys.service.js';

const hash = z.string().regex(/^[0-9a-f]{64}$/i);
const addSchema = z.object({
  credentialId: z.string().max(1_400).regex(/^[\w-]+$/),
  name: nameSchema,
  birth: z.object({
    birthWasmHash: hash,
    creationTransactionHash: hash,
    creationLedger: z.int().positive(),
    birthConstructorArgsHash: hash,
  }),
});

@Controller('wallet/me/passkeys')
@UseGuards(SessionGuard)
export class PasskeysController {
  constructor(
    @Inject(PasskeysService) private readonly passkeys: PasskeysService,
  ) {}

  @Get()
  list(@CurrentUser() user: SessionUser) {
    return this.passkeys.list(user);
  }

  @Post()
  @HttpCode(204)
  add(
    @CurrentUser() user: SessionUser,
    @Body(new ZodPipe(addSchema)) body: z.output<typeof addSchema>,
  ) {
    return this.passkeys.add(user, body);
  }

  @Delete(':credentialId')
  @HttpCode(204)
  remove(
    @CurrentUser() user: SessionUser,
    @SessionToken() token: string,
    @Param('credentialId') credentialId: string,
  ) {
    return this.passkeys.remove(user, token, credentialId);
  }
}
