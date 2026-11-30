import { Prisma } from "../generated/prisma/client";
import type { prisma } from "../config/prisma-config";

/** Maximum number of attempts, including the initial one. */
const MAX_TRANSACTION_ATTEMPTS = 3;

/** Base delay, in milliseconds, before the first retry. */
const BASE_RETRY_DELAY_MS = 50;

/** Maximum delay, in milliseconds, between retries. */
const MAX_RETRY_DELAY_MS = 500;

/** Result of a serializable transaction that can be retried. */
export type SerializableTransactionResult<T> = {
  value: T;
};

/** Options for a serializable transaction execution. */
export type SerializableTransactionOptions = {
  maxAttempts?: number;
  baseRetryDelayMs?: number;
  maxRetryDelayMs?: number;
};

type PrismaClient = typeof prisma;

/**
 * Runs an interactive transaction with serializable isolation and retries it
 * when Prisma reports a write conflict or deadlock.
 */
export async function runSerializableTransaction<T>(
  prismaClient: PrismaClient,
  transaction: (tx: Prisma.TransactionClient) => Promise<T>,
  options: SerializableTransactionOptions = {},
): Promise<T> {
  const maxAttempts = options.maxAttempts ?? MAX_TRANSACTION_ATTEMPTS;
  const baseRetryDelayMs = options.baseRetryDelayMs ?? BASE_RETRY_DELAY_MS;
  const maxRetryDelayMs = options.maxRetryDelayMs ?? MAX_RETRY_DELAY_MS;

  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await prismaClient.$transaction(transaction, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
    } catch (error) {
      lastError = error;

      if (!isRetryableTransactionError(error) || attempt === maxAttempts) {
        throw error;
      }

      await waitBeforeRetry(attempt, baseRetryDelayMs, maxRetryDelayMs);
    }
  }

  throw lastError;
}

/**
 * Determines whether a Prisma error can be safely retried.
 */
function isRetryableTransactionError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034";
}

/**
 * Waits before retrying a transaction, using exponential backoff with jitter.
 */
async function waitBeforeRetry(
  attempt: number,
  baseRetryDelayMs: number,
  maxRetryDelayMs: number,
): Promise<void> {
  const exponentialDelay = baseRetryDelayMs * 2 ** (attempt - 1);
  const jitter = Math.random() * baseRetryDelayMs;
  const delay = Math.min(exponentialDelay + jitter, maxRetryDelayMs);

  await new Promise((resolve) => setTimeout(resolve, delay));
}
