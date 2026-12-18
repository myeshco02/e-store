import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { SubscriptionQueries } from '../application/ports.js';
import { SubscriptionService } from '../application/subscription.service.js';
import { CustomerId } from '../domain/ids.js';
import {
  ChangeBoxCountRequest,
  ListSubscriptionsQuery,
  StartSubscriptionRequest,
  SubscriptionResponse,
} from './dto/subscription-requests.dto.js';

@ApiTags('subscriptions')
@Controller('subscriptions')
export class SubscriptionsController {
  constructor(
    @Inject(SubscriptionService)
    private readonly subscriptions: SubscriptionService,
    @Inject(SubscriptionQueries)
    private readonly queries: SubscriptionQueries,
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

  /** Subscriptions of one customer (read side, no aggregates). */
  @Get()
  list(
    @Query() query: ListSubscriptionsQuery,
  ): Promise<SubscriptionResponse[]> {
    return this.queries.listByCustomer(CustomerId(query.customerId));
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

  /** Zrezygnuj z subskrypcji (only while active or paused). */
  @Post(':id/cancel')
  @HttpCode(200)
  cancel(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<SubscriptionResponse> {
    return this.subscriptions.cancel(id);
  }
}
