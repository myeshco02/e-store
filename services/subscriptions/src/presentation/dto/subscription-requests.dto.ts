import { Type } from 'class-transformer';
import {
  IsDefined,
  IsIn,
  IsInt,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import type { BoxType } from '../../domain/subscription.js';

export class ShippingAddressRequest {
  /** @example "Anna Nowak" */
  @IsString()
  @Matches(/\S/, { message: '$property must not be blank' })
  @MaxLength(200)
  recipient: string;

  /** @example "Kawowa 1" */
  @IsString()
  @Matches(/\S/, { message: '$property must not be blank' })
  @MaxLength(200)
  street: string;

  /** @example "00-001" */
  @Matches(/^\d{2}-\d{3}$/, { message: 'postalCode must look like 00-001' })
  postalCode: string;

  /** @example "Warszawa" */
  @IsString()
  @Matches(/\S/, { message: '$property must not be blank' })
  @MaxLength(100)
  city: string;
}

export class StartSubscriptionRequest {
  /** @example "3f2a9c1e-5b7d-4e8a-9c21-7d4e5f6a8b90" */
  @IsUUID()
  customerId: string;

  /** @example "ESPRESSO" */
  @IsIn(['ESPRESSO', 'FILTER'])
  boxType: BoxType;

  /** Boxes per monthly cycle. @example 2 */
  @IsInt()
  @Min(1)
  boxCount: number;

  /** Shipping week of the month, chosen once. @example 2 */
  @IsInt()
  @Min(1)
  @Max(4)
  shippingRound: number;

  @IsDefined()
  @ValidateNested()
  @Type(() => ShippingAddressRequest)
  address: ShippingAddressRequest;
}

export class ChangeBoxCountRequest {
  /** @example 3 */
  @IsInt()
  @Min(1)
  boxCount: number;
}

export class SubscriptionResponse {
  /** @example "3f2a9c1e-5b7d-4e8a-9c21-7d4e5f6a8b90" */
  id: string;
  /** @example "ESPRESSO" */
  boxType: BoxType;
  /** @example 2 */
  boxCount: number;
  /** @example 2 */
  shippingRound: number;
  /** ACTIVE, IN_PROGRESS, PAUSED or ENDED. @example "ACTIVE" */
  status: string;
  /** BOX_COUNT, PAUSE or CANCELLATION while in progress. @example null */
  plannedChange: string | null;
  /** Cycle (YYYY-MM) whose change close ends a pause. @example null */
  resumeDeadline: string | null;
}

export class ListSubscriptionsQuery {
  /** @example "00000000-0000-4000-8000-0000000000c1" */
  @IsUUID()
  customerId: string;
}
