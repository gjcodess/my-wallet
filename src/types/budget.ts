import { getActivityDate, isExpenseActivity } from "./wallet";
import type { ActivityItem } from "./wallet";

export type CategoryLimits = Record<string, number>;

export type CategorySpending = {
  cents: number;
  transactions: ActivityItem[];
};

const LIMIT_PREFIX = "category_limit:";
export const categoryLimitKey = (category: string) => `${LIMIT_PREFIX}${category}`;

export function readCategoryLimits(settings: ReadonlyMap<string, string>): CategoryLimits {
  const limits: CategoryLimits = {};
  for (const [key, raw] of settings) {
    if (!key.startsWith(LIMIT_PREFIX)) continue;
    const category = key.slice(LIMIT_PREFIX.length);
    if (!category) continue;
    const limit = Number(raw);
    if (Number.isFinite(limit) && limit > 0) limits[category] = limit;
  }
  return limits;
}

export function getMonthlySpending(activities: ActivityItem[], month: Date) {
  const categories = new Map<string, CategorySpending>();
  let totalCents = 0;
  for (const item of activities) {
    if (!isExpenseActivity(item)) continue;
    const date = getActivityDate(item, month);
    if (date.getFullYear() !== month.getFullYear() || date.getMonth() !== month.getMonth()) continue;
    const cents = Math.round(Math.abs(item.amount) * 100);
    if (!Number.isFinite(cents)) continue;
    const category = categories.get(item.kind) ?? { cents: 0, transactions: [] };
    category.cents += cents;
    category.transactions.push(item);
    categories.set(item.kind, category);
    totalCents += cents;
  }
  return { categories, spent: totalCents / 100, referenceDate: month,
    monthLabel: month.toLocaleDateString("en-PH", { month: "long" }) };
}

export type MonthlySpending = ReturnType<typeof getMonthlySpending>;

export function getCategoryProgress(limit: number, spending?: CategorySpending) {
  const limitCents = Math.round(limit * 100);
  const spentCents = spending?.cents ?? 0;
  const remainingCents = limitCents - spentCents;
  return {
    spent: spentCents / 100,
    remaining: remainingCents / 100,
    percent: Math.min(100, limitCents > 0 ? (spentCents / limitCents) * 100 : 0),
  };
}
