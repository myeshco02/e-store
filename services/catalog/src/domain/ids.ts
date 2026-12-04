declare const brand: unique symbol;
type Brand<T, Name extends string> = T & { readonly [brand]: Name };

export type ProductId = Brand<number, 'ProductId'>;
export type CategoryId = Brand<number, 'CategoryId'>;
export type UserId = Brand<string, 'UserId'>;

export const ProductId = (value: number) => value as ProductId;
export const CategoryId = (value: number) => value as CategoryId;
export const UserId = (value: string) => value as UserId;

/** Author of operations until authentication exists. */
export const SYSTEM_USER_ID = UserId('00000000-0000-0000-0000-000000000000');
