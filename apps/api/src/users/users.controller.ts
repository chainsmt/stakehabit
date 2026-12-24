import {
  Body,
  Controller,
  Delete,
  HttpCode,
  Inject,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import { nameSchema, type SessionUser } from '../auth/auth.service.js';
import { CurrentUser, SessionGuard } from '../auth/session.guard.js';
import { ZodPipe } from '../zod-pipe.js';
import { UsersService } from './users.service.js';

const renameSchema = z.object({ name: nameSchema });

@Controller('users/me')
@UseGuards(SessionGuard)
export class UsersController {
  constructor(@Inject(UsersService) private readonly users: UsersService) {}

  @Patch()
  rename(
    @CurrentUser() user: SessionUser,
    @Body(new ZodPipe(renameSchema)) body: z.output<typeof renameSchema>,
  ) {
    return this.users.rename(user, body.name);
  }

  @Delete()
  @HttpCode(204)
  close(@CurrentUser() user: SessionUser) {
    return this.users.close(user);
  }
}
