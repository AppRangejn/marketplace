import { Prisma } from '../../generated/prisma/client.js';

type DecimalLike = Prisma.Decimal | number | string;

export function toMoney(value: DecimalLike): number {
  return new Prisma.Decimal(value).toDecimalPlaces(2).toNumber();
}
