import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type Wallet,
} from "../types/wallet";
import { supabase, supabaseUrl } from "./supabase";

export async function checkAiConnection(timeoutMs = 2500): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    await fetch(`${supabaseUrl}/functions/v1/parse-transactions`, {
      method: "OPTIONS",
      signal: controller.signal,
    });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export type ParsedTransactionDraft = {
  tempId: string;
  type: "expense" | "income" | "transfer";
  title: string;
  amount: number;
  category: string;
  icon: string;
  walletId: number | null;
  destWalletId: number | null;
  occurredAt: string;
  confidence: number;
  included: boolean;
};

type EdgeFunctionTx = {
  type: "expense" | "income" | "transfer";
  title: string;
  amount: number;
  category: string;
  wallet: string;
  destWallet?: string | null;
  occurredAt: string;
  confidence: number;
};

function toLocalIsoWithOffset(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const offsetMin = -date.getTimezoneOffset();
  const sign = offsetMin >= 0 ? "+" : "-";
  const absOffset = Math.abs(offsetMin);
  const offH = pad(Math.floor(absOffset / 60));
  const offM = pad(absOffset % 60);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(
    date.getSeconds()
  )}${sign}${offH}:${offM}`;
}

function matchWalletId(rawName: string | null | undefined, wallets: Wallet[]): number | null {
  const target = (rawName ?? "").trim().toLowerCase();
  if (!target) return null;

  // 1. Exact case-insensitive match
  const exact = wallets.find((w) => w.name.trim().toLowerCase() === target);
  if (exact) return exact.id;

  // 2. Prefix / substring fuzzy match (e.g. "bpi" -> "BPI Savings")
  const partial = wallets.find((w) => {
    const wn = w.name.trim().toLowerCase();
    return wn.includes(target) || target.includes(wn);
  });
  return partial ? partial.id : null;
}

function resolveCategoryIcon(
  type: "expense" | "income" | "transfer",
  category: string,
  expenseCategories: [string, string][] = EXPENSE_CATEGORIES,
  incomeCategories: [string, string][] = INCOME_CATEGORIES
): string {
  if (type === "transfer") return "swap";
  const list = type === "income" ? incomeCategories : expenseCategories;
  const match = list.find(
    ([label]) => label.toLowerCase() === category.toLowerCase()
  );
  return match ? match[1] : type === "income" ? "arrow-down" : "bag";
}

export async function parseTransactionsWithAI(
  text: string,
  wallets: Wallet[],
  customExpenseCategories: [string, string][] = EXPENSE_CATEGORIES,
  customIncomeCategories: [string, string][] = INCOME_CATEGORIES
): Promise<{
  transactions: ParsedTransactionDraft[];
  error?: string;
}> {
  const trimmed = text.trim();
  if (!trimmed) {
    return { transactions: [], error: "Please enter a transaction description." };
  }

  const expenseCategories = customExpenseCategories.map(([label]) => label);
  const incomeCategories = customIncomeCategories.map(([label]) => label);
  const walletNames = wallets.map((w) => w.name);

  try {
    const { data, error } = await supabase.functions.invoke<{
      transactions?: EdgeFunctionTx[];
      error?: string;
    }>("parse-transactions", {
      body: {
        text: trimmed,
        wallets: walletNames,
        expenseCategories,
        incomeCategories,
        localNowIso: toLocalIsoWithOffset(new Date()),
      },
    });

    if (error) {
      const ctxMsg =
        typeof (error as { context?: { json?: () => Promise<{ error?: string }> } }).context?.json === "function"
          ? await (error as { context: { json: () => Promise<{ error?: string }> } }).context
              .json()
              .then((j) => j?.error)
              .catch(() => undefined)
          : undefined;
      return {
        transactions: [],
        error:
          ctxMsg ||
          "Could not reach the AI parser. Make sure the Edge Function is deployed and you're online.",
      };
    }

    if (data?.error) {
      return { transactions: [], error: data.error };
    }

    const rawList = Array.isArray(data?.transactions) ? data.transactions : [];
    const stamp = Date.now();
    const mapped: ParsedTransactionDraft[] = rawList.map((item, idx) => {
      const type =
        item.type === "income" || item.type === "transfer"
          ? item.type
          : "expense";
      const walletId =
        matchWalletId(item.wallet, wallets) ??
        (wallets.length === 1 ? wallets[0].id : null);
      let destWalletId =
        type === "transfer" ? matchWalletId(item.destWallet, wallets) : null;
      if (type === "transfer" && destWalletId !== null && destWalletId === walletId) {
        destWalletId = null;
      }

      const validCats =
        type === "transfer"
          ? ["Transfer"]
          : type === "income"
            ? incomeCategories
            : expenseCategories;
      const category = validCats.includes(item.category)
        ? item.category
        : validCats[0] || (type === "income" ? "Support" : "Repairs");

      const validDate =
        item.occurredAt && !Number.isNaN(new Date(item.occurredAt).getTime())
          ? item.occurredAt
          : new Date().toISOString();

      return {
        tempId: `ai-${stamp}-${idx}`,
        type,
        title: item.title?.trim() || category,
        amount: Number(Number(item.amount).toFixed(2)),
        category,
        icon: resolveCategoryIcon(
          type,
          category,
          customExpenseCategories,
          customIncomeCategories
        ),
        walletId,
        destWalletId,
        occurredAt: validDate,
        confidence: typeof item.confidence === "number" ? item.confidence : 0.8,
        included: true,
      };
    });

    if (!mapped.length) {
      return {
        transactions: [],
        error:
          "No transactions found. Try including an amount (e.g. \"mcdonalds 199 gcash\").",
      };
    }

    return { transactions: mapped };
  } catch {
    return {
      transactions: [],
      error: "Network error while contacting AI parser. Check your internet connection.",
    };
  }
}
