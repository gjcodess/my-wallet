import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "./wallet";

export type CategoryEntry = [label: string, icon: string];
export type CategoryDirection = "expense" | "income";

export type CategoriesConfig = {
  expense: CategoryEntry[];
  income: CategoryEntry[];
};

export type CategoryRenameEvent = {
  direction: CategoryDirection;
  oldName: string;
  newName: string;
  newIcon: string;
};

export type CategoryDeleteEvent = {
  direction: CategoryDirection;
  deletedName: string;
  reassignTo?: {
    name: string;
    icon: string;
  };
};

export const CATEGORIES_STORAGE_KEY = "custom_categories_v1";

export const DEFAULT_CATEGORIES: CategoriesConfig = {
  expense: [...EXPENSE_CATEGORIES],
  income: [...INCOME_CATEGORIES],
};

export const CATEGORY_ICON_OPTIONS: string[] = [
  "utensils",
  "cup",
  "cart",
  "car",
  "fuel",
  "bus",
  "bike",
  "plane",
  "bolt",
  "droplet",
  "wifi",
  "phone",
  "home",
  "wrench",
  "bag",
  "shirt",
  "heart",
  "pill",
  "dumbbell",
  "scissors",
  "user",
  "users",
  "paw",
  "cap",
  "book",
  "laptop",
  "film",
  "music",
  "gamepad",
  "gift",
  "card",
  "bank",
  "receipt",
  "tag",
  "wallet",
  "cash",
  "coin",
  "briefcase",
  "percent",
  "trend",
  "pie",
  "star",
  "award",
  "sparkles",
  "sync",
  "swap",
  "arrow-down",
  "arrow-out",
  "check",
  "clock",
  "shield",
  "globe",
  "adjust",
  "more",
];

function sanitizeList(raw: unknown, fallback: CategoryEntry[]): CategoryEntry[] {
  if (!Array.isArray(raw)) return [...fallback];
  const seen = new Set<string>();
  const out: CategoryEntry[] = [];
  for (const entry of raw) {
    if (!Array.isArray(entry) || entry.length < 2) continue;
    const label = String(entry[0] ?? "").trim();
    const icon = String(entry[1] ?? "tag").trim() || "tag";
    if (!label) continue;
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push([label, icon]);
  }
  return out.length > 0 ? out : [...fallback];
}

export function normalizeCategoriesConfig(raw: unknown): CategoriesConfig {
  if (!raw || typeof raw !== "object") {
    return {
      expense: [...EXPENSE_CATEGORIES],
      income: [...INCOME_CATEGORIES],
    };
  }
  const obj = raw as { expense?: unknown; income?: unknown };
  return {
    expense: sanitizeList(obj.expense, EXPENSE_CATEGORIES),
    income: sanitizeList(obj.income, INCOME_CATEGORIES),
  };
}

export function readCategoriesConfig(
  settingsMap: Map<string, string>
): CategoriesConfig {
  const raw = settingsMap.get(CATEGORIES_STORAGE_KEY);
  if (!raw) {
    return {
      expense: [...EXPENSE_CATEGORIES],
      income: [...INCOME_CATEGORIES],
    };
  }
  try {
    return normalizeCategoriesConfig(JSON.parse(raw));
  } catch {
    return {
      expense: [...EXPENSE_CATEGORIES],
      income: [...INCOME_CATEGORIES],
    };
  }
}

export function findCategoryIcon(
  list: CategoryEntry[],
  label: string,
  fallback = "tag"
): string {
  const match = list.find(
    ([name]) => name.toLowerCase() === label.trim().toLowerCase()
  );
  return match ? match[1] : fallback;
}
