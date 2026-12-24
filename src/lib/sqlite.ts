import * as SQLite from "expo-sqlite";
import { Platform } from "react-native";
import { Directory, Paths } from "expo-file-system";
import type { Schedule } from "../types/schedule";
import { categoryLimitKey, readCategoryLimits } from "../types/budget";
import type { CategoryLimits } from "../types/budget";
import { favoriteKey, readFavorites } from "../types/favorite";
import type { Favorite } from "../types/favorite";
import { HomeSectionConfig, normalizeHomeSections } from "../types/homeLayout";
import { type PayLaterAccount, readPayLaterAccounts } from "../types/paylater";
import { type CategoriesConfig, readCategoriesConfig } from "../types/categories";
import type { PitakaBackupPayload } from "./backup";
import { AccentPaletteId, isAccentPaletteId } from "../components/SharedUI";
import {
  ActivityItem,
  initialActivities,
  initialWallets,
  Tone,
  UserProfile,
  Wallet,
} from "../types/wallet";

let dbInstance: SQLite.SQLiteDatabase | null = null;
let writeQueue: Promise<void> = Promise.resolve();

/** Serializes SQLite write transactions so concurrent React effects never collide on BEGIN/COMMIT. */
function runSerialized<T>(fn: () => Promise<T>): Promise<T> {
  const result = writeQueue.then(fn, fn);
  writeQueue = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) return dbInstance;
  dbInstance = await SQLite.openDatabaseAsync("my_wallet_v2.db");
  await dbInstance.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS kv_settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS schedules (
      id TEXT PRIMARY KEY NOT NULL,
      details TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS wallets (
      id INTEGER PRIMARY KEY NOT NULL,
      local_id TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      balance REAL NOT NULL DEFAULT 0,
      mark TEXT NOT NULL,
      tone TEXT NOT NULL DEFAULT 'blue',
      account TEXT NOT NULL DEFAULT 'Personal',
      logo_key TEXT NOT NULL DEFAULT '',
      is_hidden INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      synced INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS activities (
      id INTEGER PRIMARY KEY NOT NULL,
      local_id TEXT UNIQUE NOT NULL,
      wallet_local_id TEXT NOT NULL DEFAULT '',
      dest_wallet_local_id TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL,
      wallet TEXT NOT NULL,
      date TEXT NOT NULL,
      amount REAL NOT NULL,
      icon TEXT NOT NULL,
      kind TEXT NOT NULL,
      attachments TEXT NOT NULL DEFAULT '[]',
      occurred_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      synced INTEGER NOT NULL DEFAULT 0
    );
  `);

  try {
    await dbInstance.execAsync(
      "ALTER TABLE activities ADD COLUMN attachments TEXT NOT NULL DEFAULT '[]';"
    );
  } catch {
    // Column already exists on fresh DBs
  }

  try {
    await dbInstance.execAsync(
      "ALTER TABLE wallets ADD COLUMN logo_key TEXT NOT NULL DEFAULT '';"
    );
  } catch {
    // Column already exists on fresh DBs
  }

  try {
    await dbInstance.execAsync(
      "ALTER TABLE wallets ADD COLUMN is_hidden INTEGER NOT NULL DEFAULT 0;"
    );
  } catch {
    // Column already exists on fresh DBs
  }

  try {
    await dbInstance.execAsync(
      "ALTER TABLE activities ADD COLUMN dest_wallet_local_id TEXT NOT NULL DEFAULT '';"
    );
  } catch {
    // Column already exists on fresh DBs
  }

  const countRow = await dbInstance.getFirstAsync<{ count: number }>(
    "SELECT COUNT(*) as count FROM wallets"
  );
  const seededRow = await dbInstance.getFirstAsync<{ value: string }>(
    "SELECT value FROM kv_settings WHERE key = 'seeded'"
  );
  if ((!countRow || countRow.count === 0) && !seededRow) {
    const now = new Date().toISOString();
    for (let i = 0; i < initialWallets.length; i++) {
      const w = initialWallets[i];
      await dbInstance.runAsync(
        `INSERT OR IGNORE INTO wallets (id, local_id, name, type, balance, mark, tone, account, logo_key, sort_order, updated_at, synced)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
        [
          w.id,
          w.localId || `wallet-${w.id}`,
          w.name,
          w.type,
          w.balance,
          w.mark,
          w.tone,
          w.account,
          w.logoKey || "",
          i,
          now,
        ]
      );
    }
    for (let i = 0; i < initialActivities.length; i++) {
      const a = initialActivities[i];
      await dbInstance.runAsync(
        `INSERT OR IGNORE INTO activities (id, local_id, wallet_local_id, dest_wallet_local_id, title, wallet, date, amount, icon, kind, attachments, occurred_at, updated_at, synced)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
        [
          a.id,
          a.localId || `tx-${a.id}`,
          a.walletLocalId || "",
          a.destWalletLocalId || "",
          a.title,
          a.wallet,
          a.date,
          a.amount,
          a.icon,
          a.kind,
          JSON.stringify(a.attachments ?? []),
          now,
          now,
        ]
      );
    }
    await dbInstance.runAsync(
      "INSERT OR REPLACE INTO kv_settings (key, value) VALUES ('seeded', '1')"
    );
  } else if (countRow && countRow.count > 0 && !seededRow) {
    await dbInstance.runAsync(
      "INSERT OR REPLACE INTO kv_settings (key, value) VALUES ('seeded', '1')"
    );
  }

  return dbInstance;
}

function parseAttachmentsJson(raw?: string | null): string[] | undefined {
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return undefined;
    const valid = parsed.filter((x): x is string => typeof x === "string" && x.length > 0);
    return valid.length ? valid : undefined;
  } catch {
    return undefined;
  }
}

export async function loadLocalState(): Promise<{
  wallets: Wallet[];
  activities: ActivityItem[];
  dark: boolean;
  hidden: boolean;
  accentColor: AccentPaletteId;
  leatherFinish: string | null;
  profile: UserProfile;
  appLockPin: string | null;
  biometricsEnabled: boolean;
  monthlyBudget: number | null;
  categoryLimits: CategoryLimits;
  favorites: Favorite[];
  homeSections: HomeSectionConfig[];
  payLaterAccounts: PayLaterAccount[];
  categories: CategoriesConfig;
  onboardingSeen: boolean;
}> {
  const db = await getDb();
  const walletRows = await db.getAllAsync<{
    id: number;
    local_id: string;
    name: string;
    type: string;
    balance: number;
    mark: string;
    tone: string;
    account: string;
    logo_key?: string;
    is_hidden?: number;
    updated_at: string;
    synced: number;
  }>("SELECT * FROM wallets ORDER BY sort_order ASC, id ASC");

  const activityRows = await db.getAllAsync<{
    id: number;
    local_id: string;
    wallet_local_id: string;
    dest_wallet_local_id?: string;
    title: string;
    wallet: string;
    date: string;
    amount: number;
    icon: string;
    kind: string;
    attachments?: string;
    occurred_at: string;
    updated_at: string;
    synced: number;
  }>("SELECT * FROM activities ORDER BY id DESC");

  const settingsRows = await db.getAllAsync<{ key: string; value: string }>(
    "SELECT key, value FROM kv_settings"
  );
  const settingsMap = new Map(settingsRows.map((r) => [r.key, r.value]));

  const wallets: Wallet[] = walletRows.map((r) => ({
    id: r.id,
    localId: r.local_id,
    name: r.name,
    type: r.type,
    balance: Number(r.balance),
    mark: r.mark,
    tone: (r.tone as Tone) || "blue",
    account: r.account,
    logoKey: r.logo_key || undefined,
    isHidden: r.is_hidden === 1,
    updatedAt: r.updated_at,
    synced: r.synced === 1,
  }));

  const activities: ActivityItem[] = activityRows.map((r) => ({
    id: r.id,
    localId: r.local_id,
    walletLocalId: r.wallet_local_id,
    destWalletLocalId: r.dest_wallet_local_id || undefined,
    title: r.title,
    wallet: r.wallet,
    date: r.date,
    amount: Number(r.amount),
    icon: r.icon,
    kind: r.kind,
    attachments: parseAttachmentsJson(r.attachments),
    occurredAt: r.occurred_at,
    updatedAt: r.updated_at,
    synced: r.synced === 1,
  }));

  const isSeeded = settingsMap.get("seeded") === "1";

  const rawBudget = Number(settingsMap.get("monthly_budget") || "");
  const monthlyBudget =
    Number.isFinite(rawBudget) && rawBudget > 0 ? rawBudget : null;

  const rawAccent = settingsMap.get("accent_color");
  const accentColor: AccentPaletteId = isAccentPaletteId(rawAccent)
    ? rawAccent
    : "coral";

  const rawHomeSections = settingsMap.get("home_sections");
  let parsedHomeSections: unknown = null;
  if (rawHomeSections) {
    try {
      parsedHomeSections = JSON.parse(rawHomeSections);
    } catch {
      parsedHomeSections = null;
    }
  }

  return {
    wallets: wallets.length || isSeeded ? wallets : initialWallets,
    activities: activities.length || isSeeded ? activities : initialActivities,
    dark: settingsMap.get("dark_mode") !== "false",
    hidden: settingsMap.get("hide_balances") === "true",
    accentColor,
    leatherFinish: settingsMap.get("leather_finish") ?? null,
    profile: {
      fullName: settingsMap.get("full_name") || "Justin Santos",
      initials: settingsMap.get("initials") || "JS",
    },
    appLockPin: settingsMap.get("app_lock_pin") || null,
    biometricsEnabled: settingsMap.get("app_lock_biometrics") === "true",
    monthlyBudget,
    categoryLimits: readCategoryLimits(settingsMap),
    favorites: readFavorites(settingsMap),
    homeSections: normalizeHomeSections(parsedHomeSections),
    payLaterAccounts: readPayLaterAccounts(settingsMap),
    categories: readCategoriesConfig(settingsMap),
    onboardingSeen: settingsMap.get("onboarding_seen") === "1",
  };
}

export async function loadSchedules(): Promise<Schedule[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ details: string }>("SELECT details FROM schedules");
  return rows.map(({ details }) => JSON.parse(details) as Schedule);
}

export async function saveSchedule(schedule: Schedule): Promise<void> {
  return runSerialized(async () => {
    const db = await getDb();
    await db.runAsync("INSERT OR REPLACE INTO schedules (id, details) VALUES (?, ?)", [
      schedule.id, JSON.stringify(schedule),
    ]);
  });
}

export async function deleteSchedule(id: string): Promise<void> {
  return runSerialized(async () => {
    const db = await getDb();
    await db.runAsync("DELETE FROM schedules WHERE id = ?", [id]);
  });
}

export async function recordWalletActivity(item: ActivityItem): Promise<number> {
  return runSerialized(async () => {
    const db = await getDb();
    let balance = 0;
    const write = async (tx: SQLite.SQLiteDatabase) => {
      const walletId = item.walletLocalId ?? "";
      const result = await tx.runAsync(
        `UPDATE wallets SET balance = ROUND(balance + ?, 2), updated_at = ?, synced = 0
         WHERE local_id = ? AND (? > 0 OR balance >= -?)`,
        [item.amount, item.updatedAt ?? "", walletId, item.amount, item.amount],
      );
      if (!result.changes) throw new Error("Wallet is missing or has insufficient funds");
      await tx.runAsync(
        `INSERT INTO activities (id, local_id, wallet_local_id, title, wallet, date, amount, icon, kind, attachments, occurred_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [item.id, item.localId ?? "", walletId, item.title, item.wallet, item.date,
         item.amount, item.icon, item.kind, JSON.stringify(item.attachments ?? []), item.occurredAt ?? "", item.updatedAt ?? ""],
      );
      const row = await tx.getFirstAsync<{ balance: number }>("SELECT balance FROM wallets WHERE local_id = ?", [walletId]);
      if (!row) throw new Error("Wallet is missing");
      balance = row.balance;
    };
    if (Platform.OS === "web") await db.withTransactionAsync(() => write(db));
    else await db.withExclusiveTransactionAsync(write);
    return balance;
  });
}

export async function saveSettingToSQLite(key: string, value: string): Promise<void> {
  return runSerialized(async () => {
    const db = await getDb();
    await db.runAsync(
      "INSERT OR REPLACE INTO kv_settings (key, value) VALUES (?, ?)",
      [key, value]
    );
  });
}

/** Returns true and clears the flag if QuickAiOverlayActivity saved rows while backgrounded. */
export async function consumeQuickAiDirtyFlag(): Promise<boolean> {
  return runSerialized(async () => {
    const db = await getDb();
    const row = await db.getFirstAsync<{ value: string }>(
      "SELECT value FROM kv_settings WHERE key = 'quick_ai_dirty'"
    );
    if (row?.value !== "1") return false;
    await db.runAsync("DELETE FROM kv_settings WHERE key = 'quick_ai_dirty'");
    return true;
  });
}

export async function saveWalletsToSQLite(wallets: Wallet[]): Promise<void> {
  return runSerialized(async () => {
    const db = await getDb();
    const now = new Date().toISOString();
    await db.withTransactionAsync(async () => {
      const keepIds = new Set<string>();
      for (let i = 0; i < wallets.length; i++) {
        const w = wallets[i];
        const localId = w.localId || `wallet-${w.id}`;
        keepIds.add(localId);
        await db.runAsync(
          `INSERT OR REPLACE INTO wallets (id, local_id, name, type, balance, mark, tone, account, logo_key, is_hidden, sort_order, updated_at, synced)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            w.id,
            localId,
            w.name,
            w.type,
            w.balance,
            w.mark,
            w.tone,
            w.account,
            w.logoKey || "",
            w.isHidden ? 1 : 0,
            i,
            w.updatedAt || now,
            w.synced ? 1 : 0,
          ]
        );
      }
      const existingRows = await db.getAllAsync<{ local_id: string }>(
        "SELECT local_id FROM wallets"
      );
      for (const row of existingRows) {
        if (!keepIds.has(row.local_id)) {
          await db.runAsync("DELETE FROM wallets WHERE local_id = ?", [
            row.local_id,
          ]);
        }
      }
    });
  });
}

export async function saveActivitiesToSQLite(activities: ActivityItem[]): Promise<void> {
  return runSerialized(async () => {
    const db = await getDb();
    const now = new Date().toISOString();
    await db.withTransactionAsync(async () => {
      const keepIds = new Set<string>();
      for (const a of activities) {
        const localId = a.localId || `tx-${a.id}`;
        keepIds.add(localId);
        await db.runAsync(
          `INSERT OR REPLACE INTO activities (id, local_id, wallet_local_id, dest_wallet_local_id, title, wallet, date, amount, icon, kind, attachments, occurred_at, updated_at, synced)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            a.id,
            localId,
            a.walletLocalId || "",
            a.destWalletLocalId || "",
            a.title,
            a.wallet,
            a.date,
            a.amount,
            a.icon,
            a.kind,
            JSON.stringify(a.attachments ?? []),
            a.occurredAt || now,
            a.updatedAt || now,
            a.synced ? 1 : 0,
          ]
        );
      }
      const existingRows = await db.getAllAsync<{ local_id: string }>(
        "SELECT local_id FROM activities"
      );
      for (const row of existingRows) {
        if (!keepIds.has(row.local_id)) {
          await db.runAsync("DELETE FROM activities WHERE local_id = ?", [
            row.local_id,
          ]);
        }
      }
    });
  });
}

async function getQueuedDeletedIds(key: string): Promise<string[]> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM kv_settings WHERE key = ?",
    [key]
  );
  if (!row?.value) return [];
  try {
    const parsed = JSON.parse(row.value);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export async function queueDeletedActivityIds(localIds: string[]): Promise<void> {
  if (!localIds.length) return;
  const existing = await getQueuedDeletedIds("deleted_activity_ids");
  const merged = Array.from(new Set([...existing, ...localIds]));
  await saveSettingToSQLite("deleted_activity_ids", JSON.stringify(merged));
}

export async function queueDeletedWalletIds(localIds: string[]): Promise<void> {
  if (!localIds.length) return;
  const existing = await getQueuedDeletedIds("deleted_wallet_ids");
  const merged = Array.from(new Set([...existing, ...localIds]));
  await saveSettingToSQLite("deleted_wallet_ids", JSON.stringify(merged));
}

export async function restoreLocalStateToSQLite(
  payload: PitakaBackupPayload
): Promise<void> {
  return runSerialized(async () => {
  const db = await getDb();
  const now = new Date().toISOString();
  const {
    wallets,
    activities,
    schedules,
    profile,
    leatherFinish,
    hidden,
    monthlyBudget,
    categoryLimits,
    favorites,
  } = payload.data;

  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      DELETE FROM wallets;
      DELETE FROM activities;
      DELETE FROM schedules;
      DELETE FROM kv_settings;
    `);

    await db.runAsync(
      "INSERT OR REPLACE INTO kv_settings (key, value) VALUES ('seeded', '1')"
    );
    await db.runAsync(
      "INSERT OR REPLACE INTO kv_settings (key, value) VALUES ('full_name', ?)",
      [profile.fullName]
    );
    await db.runAsync(
      "INSERT OR REPLACE INTO kv_settings (key, value) VALUES ('initials', ?)",
      [profile.initials]
    );
    await db.runAsync(
      "INSERT OR REPLACE INTO kv_settings (key, value) VALUES ('leather_finish', ?)",
      [leatherFinish]
    );
    await db.runAsync(
      "INSERT OR REPLACE INTO kv_settings (key, value) VALUES ('hide_balances', ?)",
      [hidden ? "true" : "false"]
    );
    await db.runAsync(
      "INSERT OR REPLACE INTO kv_settings (key, value) VALUES ('monthly_budget', ?)",
      [monthlyBudget && monthlyBudget > 0 ? String(monthlyBudget) : ""]
    );

    for (const [cat, limit] of Object.entries(categoryLimits)) {
      if (limit > 0) {
        await db.runAsync(
          "INSERT OR REPLACE INTO kv_settings (key, value) VALUES (?, ?)",
          [categoryLimitKey(cat), String(limit)]
        );
      }
    }

    for (const fav of favorites) {
      await db.runAsync(
        "INSERT OR REPLACE INTO kv_settings (key, value) VALUES (?, ?)",
        [favoriteKey(fav.id), JSON.stringify(fav)]
      );
    }

    for (let i = 0; i < wallets.length; i++) {
      const w = wallets[i];
      await db.runAsync(
        `INSERT OR REPLACE INTO wallets (id, local_id, name, type, balance, mark, tone, account, logo_key, is_hidden, sort_order, updated_at, synced)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
        [
          w.id,
          w.localId || `wallet-${w.id}`,
          w.name,
          w.type,
          w.balance,
          w.mark,
          w.tone,
          w.account,
          w.logoKey || "",
          w.isHidden ? 1 : 0,
          i,
          w.updatedAt || now,
        ]
      );
    }

    for (const a of activities) {
      await db.runAsync(
        `INSERT OR REPLACE INTO activities (id, local_id, wallet_local_id, dest_wallet_local_id, title, wallet, date, amount, icon, kind, attachments, occurred_at, updated_at, synced)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
        [
          a.id,
          a.localId || `tx-${a.id}`,
          a.walletLocalId || "",
          a.destWalletLocalId || "",
          a.title,
          a.wallet,
          a.date,
          a.amount,
          a.icon,
          a.kind,
          JSON.stringify(a.attachments ?? []),
          a.occurredAt || now,
          a.updatedAt || now,
        ]
      );
    }

    for (const s of schedules) {
      await db.runAsync(
        "INSERT OR REPLACE INTO schedules (id, details) VALUES (?, ?)",
        [s.id, JSON.stringify(s)]
      );
    }
  });
  });
}

export async function eraseAllLocalData(): Promise<void> {
  return runSerialized(async () => {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      DELETE FROM wallets;
      DELETE FROM activities;
      DELETE FROM schedules;
      DELETE FROM kv_settings;
    `);
    await db.runAsync(
      "INSERT OR REPLACE INTO kv_settings (key, value) VALUES ('seeded', '1')"
    );
  });

  if (Platform.OS !== "web") {
    for (const folder of ["attachments", "card_bgs"]) {
      try {
        const dir = new Directory(Paths.document, folder);
        if (dir.exists) {
          dir.delete();
        }
      } catch {
        // Ignore directory cleanup errors
      }
    }
  }
  });
}
