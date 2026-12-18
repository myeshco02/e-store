import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Res,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { SubscriptionService } from '../application/subscription.service.js';
import {
  ChangeBoxCountRequest,
  StartSubscriptionRequest,
  SubscriptionResponse,
} from './dto/subscription-requests.dto.js';

@ApiTags('subscriptions')
@Controller('subscriptions')
export class SubscriptionsController {
  constructor(
    @Inject(SubscriptionService)
    private readonly subscriptions: SubscriptionService,
  ) {}

  /** Załóż subskrypcję. */
  @Post()
  async start(
    @Body() body: StartSubscriptionRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SubscriptionResponse> {
    const view = await this.subscriptions.start(body);
    response.location(`/api/subscriptions/${view.id}`);
    return view;
  }

  /** Moja subskrypcja. */
  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string): Promise<SubscriptionResponse> {
    return this.subscriptions.get(id);
  }

  /** Zmień liczbę pakietów (only while active). */
  @Post(':id/box-count')
  @HttpCode(200)
  changeBoxCount(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: ChangeBoxCountRequest,
  ): Promise<SubscriptionResponse> {
    return this.subscriptions.changeBoxCount(id, body.boxCount);
  }

  /** Wstrzymaj subskrypcję (only while active). */
  @Post(':id/pause')
  @HttpCode(200)
  pause(@Param('id', ParseUUIDPipe) id: string): Promise<SubscriptionResponse> {
    return this.subscriptions.pause(id);
  }
}
