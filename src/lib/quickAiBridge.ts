import { NativeModules, Platform } from "react-native";
import { supabaseKey, supabaseUrl } from "./supabase";
import type { ActivityItem, Wallet } from "../types/wallet";
import { getWalletLocalId } from "../types/wallet";
import { formatActivityDateLabel } from "../components/DateTimePicker";

export type PendingQuickAiTx = {
  localId: string;
  type: "expense" | "income" | "transfer";
  title: string;
  amount: number;
  category: string;
  icon: string;
  walletId: number;
  walletLocalId?: string;
  destWalletId?: number | null;
  destWalletLocalId?: string;
  occurredAt: string;
  createdAt?: string;
};

type QuickAiNativeBridge = {
  saveSnapshot: (snapshotJson: string) => void;
  consumePendingTransactions: () => Promise<string>;
  getWidgetVisibilityState?: () => string;
};

const bridge: QuickAiNativeBridge | null =
  Platform.OS === "android"
    ? ((NativeModules.QuickAiBridge as QuickAiNativeBridge | undefined) ?? null)
    : null;

function toMonthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function toDayKey(d: Date): string {
  return `${toMonthKey(d)}-${String(d.getDate()).padStart(2, "0")}`;
}

export function syncQuickAiSnapshot(params: {
  wallets: Wallet[];
  monthlyBudget: number | null;
  hidden: boolean;
  hasAppLockPin: boolean;
  leatherId: string;
  monthEarned: number;
  monthSpent: number;
  todaySpent: number;
  expenseCategories?: [string, string][];
  incomeCategories?: [string, string][];
}): void {
  if (!bridge || typeof bridge.saveSnapshot !== "function") return;
  try {
    const now = new Date();
    const payload = {
      updatedAt: now.toISOString(),
      monthKey: toMonthKey(now),
      dayKey: toDayKey(now),
      leatherId: params.leatherId || "black",
      hideBalances: params.hidden,
      hasAppLockPin: params.hasAppLockPin,
      monthlyBudget:
        params.monthlyBudget !== null && params.monthlyBudget > 0
          ? params.monthlyBudget
          : null,
      monthEarned: params.monthEarned,
      monthSpent: params.monthSpent,
      todaySpent: params.todaySpent,
      supabaseUrl,
      supabaseKey,
      ...(params.expenseCategories?.length
        ? { expenseCategories: params.expenseCategories }
        : {}),
      ...(params.incomeCategories?.length
        ? { incomeCategories: params.incomeCategories }
        : {}),
      wallets: params.wallets
        .filter((w) => !w.isHidden)
        .map((w) => ({
          id: w.id,
          localId: w.localId || `wallet-${w.id}`,
          name: w.name,
          type: w.type,
          balance: w.balance,
          logoKey: w.logoKey || "",
          tone: w.tone || "blue",
          isHidden: false,
        })),
    };
    bridge.saveSnapshot(JSON.stringify(payload));
  } catch {
    // Ignore transient bridge errors
  }
}

export function getWidgetVisibilityMap(): Record<string, boolean> {
  if (!bridge || typeof bridge.getWidgetVisibilityState !== "function") {
    return {};
  }
  try {
    const raw = bridge.getWidgetVisibilityState();
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const out: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === "boolean") out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

export async function consumePendingQuickAiTransactions(): Promise<
  PendingQuickAiTx[]
> {
  if (!bridge || typeof bridge.consumePendingTransactions !== "function") {
    return [];
  }
  try {
    const raw = await bridge.consumePendingTransactions();
    if (!raw || raw === "[]") return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is PendingQuickAiTx =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof item.localId === "string" &&
        typeof item.amount === "number" &&
        Number.isFinite(item.amount) &&
        item.amount > 0 &&
        typeof item.walletId === "number"
    );
  } catch {
    return [];
  }
}

/**
 * Pure merge helper that applies queued Quick AI transactions onto the current
 * wallets & activities arrays without duplicates (keyed by `localId`).
 */
export function applyPendingQuickAiTransactions(
  currentWallets: Wallet[],
  currentActivities: ActivityItem[],
  pending: PendingQuickAiTx[]
): {
  wallets: Wallet[];
  activities: ActivityItem[];
  added: ActivityItem[];
} {
  if (!pending.length) {
    return { wallets: currentWallets, activities: currentActivities, added: [] };
  }

  const existingLocalIds = new Set(
    currentActivities.map((a) => a.localId || `tx-${a.id}`)
  );
  const deltas = new Map<number, number>();
  const added: ActivityItem[] = [];
  const baseMaxId = currentActivities.reduce(
    (max, a) => (a.id > max ? a.id : max),
    0
  );
  const stamp = Date.now();
  const nowIso = new Date().toISOString();

  pending.forEach((tx, idx) => {
    if (existingLocalIds.has(tx.localId)) return;
    const src =
      currentWallets.find((w) => w.id === tx.walletId) ||
      (tx.walletLocalId
        ? currentWallets.find((w) => getWalletLocalId(w) === tx.walletLocalId)
        : undefined);
    if (!src) return;

    const occurredDate = new Date(tx.occurredAt);
    const validDate = Number.isNaN(occurredDate.getTime())
      ? new Date()
      : occurredDate;
    const occurredIso = validDate.toISOString();
    const updatedIso = tx.createdAt || nowIso;
    const amt = Math.abs(tx.amount);

    if (tx.type === "transfer") {
      const dest =
        (typeof tx.destWalletId === "number"
          ? currentWallets.find((w) => w.id === tx.destWalletId)
          : undefined) ||
        (tx.destWalletLocalId
          ? currentWallets.find(
              (w) => getWalletLocalId(w) === tx.destWalletLocalId
            )
          : undefined);
      if (!dest || dest.id === src.id) return;
      deltas.set(src.id, (deltas.get(src.id) ?? 0) - amt);
      deltas.set(dest.id, (deltas.get(dest.id) ?? 0) + amt);
      added.push({
        id: Math.max(stamp, baseMaxId + 1) + idx,
        localId: tx.localId,
        walletLocalId: getWalletLocalId(src),
        destWalletLocalId: getWalletLocalId(dest),
        title: tx.title || `${src.name} to ${dest.name}`,
        wallet: src.name,
        date: formatActivityDateLabel(validDate),
        amount: -amt,
        icon: "swap",
        kind: "Transfer",
        occurredAt: occurredIso,
        updatedAt: updatedIso,
        synced: false,
      });
    } else {
      const signed = tx.type === "income" ? amt : -amt;
      deltas.set(src.id, (deltas.get(src.id) ?? 0) + signed);
      added.push({
        id: Math.max(stamp, baseMaxId + 1) + idx,
        localId: tx.localId,
        walletLocalId: getWalletLocalId(src),
        title: tx.title || tx.category,
        wallet: src.name,
        date: formatActivityDateLabel(validDate),
        amount: signed,
        icon: tx.icon || "more",
        kind: tx.category || "Other",
        occurredAt: occurredIso,
        updatedAt: updatedIso,
        synced: false,
      });
    }
    existingLocalIds.add(tx.localId);
  });

  if (!added.length) {
    return { wallets: currentWallets, activities: currentActivities, added: [] };
  }

  const nextWallets = currentWallets.map((w) => {
    const delta = deltas.get(w.id);
    return delta
      ? {
          ...w,
          balance: Number((w.balance + delta).toFixed(2)),
          updatedAt: nowIso,
          synced: false,
        }
      : w;
  });

  // Sort newest first by id so newly queued items sit cleanly at the top
  const nextActivities = [...added.reverse(), ...currentActivities];
  return { wallets: nextWallets, activities: nextActivities, added };
}
