declare const brand: unique symbol;
type Brand<T, Name extends string> = T & { readonly [brand]: Name };

export type SubscriptionId = Brand<string, 'SubscriptionId'>;
export type CustomerId = Brand<string, 'CustomerId'>;

export const SubscriptionId = (value: string) => value as SubscriptionId;
export const CustomerId = (value: string) => value as CustomerId;
