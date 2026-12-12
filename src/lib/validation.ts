/**
 * Shared input parsing and domain enum validation helpers.
 */

export const PROJECT_STATUSES = ['onboarding', 'wireframing', 'development', 'testing', 'completed'] as const;
export const MILESTONE_STATUSES = ['pending', 'in_progress', 'completed'] as const;
export const INVOICE_STATUSES = ['unpaid', 'paid', 'overdue'] as const;
export const ASSET_CATEGORIES = ['Logo', 'Content/Copy', 'Credentials', 'Design References', 'Other'] as const;

export function parsePositiveInt(raw: string | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw.trim())) return null;
  const num = Number.parseInt(raw.trim(), 10);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

export function isAllowedValue<T extends string>(value: string, allowed: readonly T[]): value is T {
  return (allowed as readonly string[]).includes(value);
}
