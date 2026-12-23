import { Platform } from 'react-native';
import {
  getActivityDate,
  isTransferActivity,
  money,
  type ActivityItem,
  type Wallet,
} from '../types/wallet';
import type { ThemeColors } from '../components/SharedUI';

type WidgetSyncInput = {
  wallets: Wallet[];
  activities: ActivityItem[];
  monthlyBudget: number | null;
  hidden: boolean;
  isLocked: boolean;
  leather: ThemeColors['leather'];
};

// Lazily load widget instances only on Android native builds (never crashes Expo Go).
let cachedWidgets: {
  quickLog: { updateSnapshot: (props: Record<string, any>) => void };
  monthlyPulse: { updateSnapshot: (props: Record<string, any>) => void };
} | null | false = null;

function getNativeWidgets() {
  if (Platform.OS !== 'android') return null;
  if (cachedWidgets === false) return null;
  if (cachedWidgets) return cachedWidgets;

  try {
    const { QuickLogWidget } = require('./QuickLogWidget');
    const { MonthlyPulseWidget } = require('./MonthlyPulseWidget');
    if (
      QuickLogWidget &&
      typeof QuickLogWidget.updateSnapshot === 'function' &&
      MonthlyPulseWidget &&
      typeof MonthlyPulseWidget.updateSnapshot === 'function'
    ) {
      cachedWidgets = {
        quickLog: QuickLogWidget,
        monthlyPulse: MonthlyPulseWidget,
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
  leather,
}: WidgetSyncInput): void {
  const widgets = getNativeWidgets();
  if (!widgets) return;

  const mask = hidden || isLocked;
  const total = wallets.reduce((sum, w) => sum + w.balance, 0);
  const walletCountText =
    wallets.length === 1
      ? '1 card in your wallet'
      : `${wallets.length} cards in your wallet`;

  const now = new Date();
  const curYear = now.getFullYear();
  const curMonth = now.getMonth();
  const curDay = now.getDate();
  const monthLabel = now.toLocaleDateString('en-US', { month: 'long' });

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
  const monthNetColor =
    mask || monthNet === 0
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

  const budgetDetail = mask
    ? '••••'
    : hasBudget
      ? isOver
        ? `Over by ${money(Math.abs(remaining))}`
        : `${money(remaining)} left`
      : 'Tap to set ›';

  const budgetBarColor = !hasBudget
    ? '#6ee7b7'
    : isOver
      ? '#fda4af'
      : spent / monthlyBudget >= 0.8
        ? '#fcd34d'
        : '#6ee7b7';

  try {
    widgets.quickLog.updateSnapshot({
      balanceText: mask ? '₱ ••••••' : money(total),
      walletCountText,
      bgColor: leather.colors[1],
      borderColor: leather.edge,
      threadColor: leather.thread,
      accentColor: leather.accent,
      buttonLightBg: '#f6f4ee',
      buttonLightInk: '#121a2d',
    });

    widgets.monthlyPulse.updateSnapshot({
      monthLabel,
      spentTodayText: mask ? '••••' : `-${money(todaySpent)}`,
      monthNetText: mask
        ? '••••'
        : `${monthNet > 0 ? '+' : monthNet < 0 ? '-' : ''}${money(
            Math.abs(monthNet)
          )}`,
      monthNetColor,
      budgetTitle,
      budgetDetail,
      budgetRatio: mask ? 0 : budgetRatio,
      budgetBarColor,
      bgColor: leather.colors[1],
      borderColor: leather.edge,
      threadColor: leather.thread,
      trackColor: leather.colors[0],
    });
  } catch {
    // Ignore transient widget host errors when app is backgrounded.
  }
}
