import { Platform } from 'react-native';
import {
  getActivityDate,
  isTransferActivity,
  money,
  tonePalette,
  type ActivityItem,
  type Wallet,
} from '../types/wallet';
import type { ThemeColors } from '../components/SharedUI';
import { getWidgetVisibilityMap, syncQuickAiSnapshot } from '../lib/quickAiBridge';
import { walletWordmarkAssets } from '../data/walletPresets';

const PRESET_ASSET_KEYS = new Set([
  'bdo',
  'bpi',
  'cash',
  'chinabank',
  'cimb',
  'coinsph',
  'eastwest',
  'gcash',
  'gotyme',
  'grabpay',
  'landbank',
  'maribank',
  'maya',
  'metrobank',
  'ownbank',
  'paypal',
  'pnb',
  'psbank',
  'rcbc',
  'securitybank',
  'shopeepay',
  'tonik',
  'unionbank',
  'unobank',
  'wise',
]);

function resolveWalletCardKey(wallet: Wallet): string | null {
  const raw = (wallet.logoKey ?? '').split('|')[0].trim().toLowerCase();
  if (raw && PRESET_ASSET_KEYS.has(raw)) return raw;
  const normalized = wallet.name.toLowerCase().replace(/[^a-z]/g, '');
  if (normalized.includes('gcash')) return 'gcash';
  if (normalized.includes('maya')) return 'maya';
  if (normalized.includes('gotyme')) return 'gotyme';
  if (normalized.includes('bpi')) return 'bpi';
  if (normalized.includes('bdo')) return 'bdo';
  if (normalized.includes('unionbank')) return 'unionbank';
  if (normalized.includes('metrobank')) return 'metrobank';
  if (normalized.includes('cash')) return 'cash';
  return null;
}

type WidgetSyncInput = {
  wallets: Wallet[];
  activities: ActivityItem[];
  monthlyBudget: number | null;
  hidden: boolean;
  isLocked: boolean;
  hasAppLockPin?: boolean;
  leather: ThemeColors['leather'];
  expenseCategories?: [string, string][];
  incomeCategories?: [string, string][];
};

// Lazily load widget instances only on Android native builds (never crashes Expo Go).
let cachedWidgets: {
  quickLog: { updateSnapshot: (props: Record<string, any>) => void };
  monthlyPulse: { updateSnapshot: (props: Record<string, any>) => void };
  quickLogCompact: { updateSnapshot: (props: Record<string, any>) => void };
  monthlyPulseCompact: { updateSnapshot: (props: Record<string, any>) => void };
  walletsStack: { updateSnapshot: (props: Record<string, any>) => void };
} | null | false = null;

function getNativeWidgets() {
  if (Platform.OS !== 'android') return null;
  if (cachedWidgets === false) return null;
  if (cachedWidgets) return cachedWidgets;

  try {
    const { QuickLogWidget } = require('./QuickLogWidget');
    const { MonthlyPulseWidget } = require('./MonthlyPulseWidget');
    const { QuickLogCompactWidget } = require('./QuickLogCompactWidget');
    const { MonthlyPulseCompactWidget } = require('./MonthlyPulseCompactWidget');
    const { WalletsStackWidget } = require('./WalletsStackWidget');
    if (
      QuickLogWidget &&
      typeof QuickLogWidget.updateSnapshot === 'function' &&
      MonthlyPulseWidget &&
      typeof MonthlyPulseWidget.updateSnapshot === 'function' &&
      QuickLogCompactWidget &&
      typeof QuickLogCompactWidget.updateSnapshot === 'function' &&
      MonthlyPulseCompactWidget &&
      typeof MonthlyPulseCompactWidget.updateSnapshot === 'function' &&
      WalletsStackWidget &&
      typeof WalletsStackWidget.updateSnapshot === 'function'
    ) {
      cachedWidgets = {
        quickLog: QuickLogWidget,
        monthlyPulse: MonthlyPulseWidget,
        quickLogCompact: QuickLogCompactWidget,
        monthlyPulseCompact: MonthlyPulseCompactWidget,
        walletsStack: WalletsStackWidget,
      };
      return cachedWidgets;
    }
    cachedWidgets = false;
    return null;
  } catch {
    // Expected in Expo Go where native expo-widgets module is not compiled in.
    cachedWidgets = false;
    return null;
  }
}

export function syncHomeWidgets({
  wallets,
  activities,
  monthlyBudget,
  hidden,
  isLocked,
  hasAppLockPin = isLocked,
  leather,
  expenseCategories,
  incomeCategories,
}: WidgetSyncInput): void {
  const widgets = getNativeWidgets();
  if (!widgets) return;

  const mask = hidden || isLocked;
  const total = wallets.reduce((sum, w) => sum + w.balance, 0);
  const visMap = getWidgetVisibilityMap();
  const walletCountText =
    wallets.length === 1
      ? '1 card in your wallet'
      : `${wallets.length} cards in your wallet`;

  const now = new Date();
  const curYear = now.getFullYear();
  const curMonth = now.getMonth();
  const curDay = now.getDate();
  const monthLabel = now.toLocaleDateString('en-US', { month: 'long' });
  const shortMonthLabel = now.toLocaleDateString('en-US', { month: 'short' });

  let earned = 0;
  let spent = 0;
  let todaySpent = 0;

  for (const item of activities) {
    if (isTransferActivity(item) || item.kind === 'Adjustment') continue;
    const d = getActivityDate(item, now);
    if (d.getFullYear() === curYear && d.getMonth() === curMonth) {
      if (item.amount > 0) {
        earned += item.amount;
      } else {
        const abs = Math.abs(item.amount);
        spent += abs;
        if (d.getDate() === curDay) {
          todaySpent += abs;
        }
      }
    }
  }

  const monthNet = earned - spent;
  const savedRate =
    earned > 0 ? Math.max(0, Math.round((monthNet / earned) * 100)) : null;
  const savedText = savedRate !== null ? `${savedRate}%` : '—';
  const monthNetColor =
    monthNet === 0
      ? '#f6f7f2'
      : monthNet > 0
        ? '#6ee7b7'
        : '#fda4af';

  const hasBudget = monthlyBudget !== null && monthlyBudget > 0;
  const budgetRatio = hasBudget ? Math.min(1, spent / monthlyBudget) : 0;
  const remaining = hasBudget ? monthlyBudget - spent : 0;
  const isOver = hasBudget && remaining < 0;

  const budgetTitle = hasBudget
    ? isOver
      ? 'Over budget'
      : `${Math.round((spent / monthlyBudget) * 100)}% used`
    : 'Monthly budget';

  const budgetDetail = hasBudget
    ? isOver
      ? `Over by ${money(Math.abs(remaining))}`
      : `${money(remaining)} left`
    : 'Tap to set';

  const budgetBarColor = !hasBudget
    ? '#6ee7b7'
    : isOver
      ? '#fda4af'
      : spent / monthlyBudget >= 0.8
        ? '#fcd34d'
        : '#6ee7b7';

  try {
    const leatherId = leather.id || 'black';
    const walletCountShort =
      wallets.length === 1 ? '1 card' : `${wallets.length} cards`;
    const spentTodayText = todaySpent > 0 ? `-${money(todaySpent)}` : '₱0.00';
    const monthNetText = `${monthNet > 0 ? '+' : monthNet < 0 ? '-' : ''}${money(
      Math.abs(monthNet)
    )}`;
    const budgetShortDetail = hasBudget
      ? isOver
        ? 'Over'
        : `${Math.round((spent / monthlyBudget) * 100)}%`
      : 'Set';

    widgets.quickLog.updateSnapshot({
      balanceText: money(total),
      walletCountText,
      bgColor: leather.colors[1],
      borderColor: leather.edge,
      threadColor: leather.thread,
      accentColor: leather.accent,
      buttonLightBg: '#f6f4ee',
      buttonLightInk: '#121414',
      cardBgRes: `widget_leather_${leatherId}`,
      pillDarkRes: `widget_pill_${leatherId}`,
      pillLightRes: 'widget_pill_light',
      isHidden: visMap.QuickLogWidget ?? false,
      appLocked: isLocked,
    });

    widgets.monthlyPulse.updateSnapshot({
      monthLabel,
      spentTodayText,
      monthNetText,
      monthNetColor,
      savedText,
      savedColor: savedRate === null ? leather.thread : '#f6f7f2',
      budgetTitle,
      budgetDetail,
      budgetRatio,
      budgetBarColor,
      bgColor: leather.colors[1],
      borderColor: leather.edge,
      threadColor: leather.thread,
      trackColor: leather.colors[0],
      cardBgRes: `widget_leather_${leatherId}`,
      isHidden: visMap.MonthlyPulseWidget ?? false,
      appLocked: isLocked,
    });

    widgets.quickLogCompact.updateSnapshot({
      balanceText: money(total),
      walletCountShort,
      threadColor: leather.thread,
      buttonLightInk: '#121414',
      cardBgRes: `widget_leather_sq_${leatherId}`,
      pillDarkRes: `widget_pill_sq_${leatherId}`,
      pillLightRes: 'widget_pill_sq_light',
      isHidden: visMap.QuickLogCompactWidget ?? false,
      appLocked: isLocked,
    });

    widgets.monthlyPulseCompact.updateSnapshot({
      shortMonthLabel,
      spentTodayText,
      monthNetText,
      monthNetColor,
      budgetShortTitle: hasBudget && isOver ? 'Over' : 'Budget',
      budgetShortDetail,
      budgetRatio,
      budgetBarColor,
      threadColor: leather.thread,
      trackColor: leather.colors[0],
      cardBgRes: `widget_leather_sq_${leatherId}`,
      isHidden: visMap.MonthlyPulseCompactWidget ?? false,
      appLocked: isLocked,
    });

    const toSlot = (w?: Wallet) => {
      if (!w) {
        return {
          present: false,
          name: '',
          balanceText: '',
          cardBgRes: '',
          logoRes: '',
          wordmarkRes: '',
          wordmarkWidth: 0,
          fallbackColor: '#292b2c',
        };
      }
      const key = resolveWalletCardKey(w);
      const wm = key ? walletWordmarkAssets[key] : undefined;
      return {
        present: true,
        name: w.name,
        balanceText: money(w.balance),
        cardBgRes: key ? `widget_card_${key}` : '',
        logoRes: key ? `widget_logo_${key}` : '',
        wordmarkRes: wm ? `widget_wordmark_${key}` : '',
        wordmarkWidth: wm ? Math.min(118, Math.round(15 * wm.ratio)) : 0,
        fallbackColor: tonePalette[w.tone]?.from ?? '#292b2c',
      };
    };

    const cardsCountText =
      wallets.length === 1 ? '1 card' : `${wallets.length} cards`;

    const frontCards = wallets.slice(-3);

    widgets.walletsStack.updateSnapshot({
      totalBalanceText: money(total),
      cardsCountText,
      threadColor: leather.thread,
      walletBackRes: `widget_wallet_back_${leatherId}`,
      walletPocketRes: `widget_wallet_pocket_${leatherId}`,
      c0: toSlot(frontCards[0]),
      c1: toSlot(frontCards[1]),
      c2: toSlot(frontCards[2]),
      isHidden: visMap.WalletsStackWidget ?? false,
      appLocked: isLocked,
    });

    // Keep QuickAiOverlayActivity snapshot synced lock-free (zero SQLite contention).
    syncQuickAiSnapshot({
      wallets,
      monthlyBudget,
      hidden,
      hasAppLockPin,
      leatherId,
      monthEarned: earned,
      monthSpent: spent,
      todaySpent,
      expenseCategories,
      incomeCategories,
    });
  } catch {
    // Ignore transient widget host errors when app is backgrounded.
  }
}
