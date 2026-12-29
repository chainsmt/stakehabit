import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Post,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import type { SessionUser } from '../auth/auth.service.js';
import { CurrentUser, SessionGuard } from '../auth/session.guard.js';
import { ZodPipe } from '../zod-pipe.js';
import { NotificationsService } from './notifications.service.js';

/** Push services of the browsers. The API must not call any other address. */
const PUSH_HOSTS =
  /^(fcm\.googleapis\.com|([\w-]+\.)*(push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com))$/;

const endpoint = z.url().max(1_000).refine((value) => {
  const { protocol, hostname, port } = new URL(value);
  return protocol === 'https:' && port === '' && PUSH_HOSTS.test(hostname);
});
const key = z.string().max(200).regex(/^[\w-]+=*$/);
const subscribeSchema = z.object({
  endpoint,
  keys: z.object({ p256dh: key, auth: key }),
  language: z.enum(['en', 'tr']).default('en'),
});
const unsubscribeSchema = z.object({ endpoint: z.string().max(1_000) });

@Controller('notifications')
export class NotificationsController {
  constructor(
    @Inject(NotificationsService)
    private readonly notifications: NotificationsService,
  ) {}

  /** Null when this server cannot send notifications. */
  @Get('key')
  key() {
    return { publicKey: this.notifications.publicKey };
  }

  @Post('subscriptions')
  @UseGuards(SessionGuard)
  @HttpCode(204)
  subscribe(
    @CurrentUser() user: SessionUser,
    @Body(new ZodPipe(subscribeSchema)) body: z.output<typeof subscribeSchema>,
  ) {
    return this.notifications.subscribe(user, body);
  }

  @Delete('subscriptions')
  @UseGuards(SessionGuard)
  @HttpCode(204)
  unsubscribe(
    @CurrentUser() user: SessionUser,
    @Body(new ZodPipe(unsubscribeSchema))
    body: z.output<typeof unsubscribeSchema>,
  ) {
    return this.notifications.unsubscribe(user, body.endpoint);
  }
}
