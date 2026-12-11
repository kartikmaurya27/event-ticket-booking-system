import { BadRequestError } from '../errors/AppError';

/**
 * Parses and validates a positive integer route parameter such as `:id`.
 */
export function parsePositiveIntId(rawId: string | string[], entityLabel: string): number {
  const idStr = Array.isArray(rawId) ? rawId[0] : rawId;
  const id = Number(idStr);
  if (!Number.isInteger(id) || id <= 0) {
    throw new BadRequestError(`Invalid ${entityLabel} ID`);
  }
  return id;
}
