import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Keyboard,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { requestReminderPermission, supportsReminders } from "../lib/scheduleReminders";
import {
  displayDueDate,
  dueLabel,
  isDateKey,
  localDateKey,
  REPEAT_OPTIONS,
} from "../types/schedule";
import type { DueSchedule, Schedule } from "../types/schedule";
import {
  EXPENSE_CATEGORIES,
  getWalletLocalId,
  INCOME_CATEGORIES,
  money,
} from "../types/wallet";
import type { Wallet } from "../types/wallet";
import { Icon } from "./Icon";
import { ScalePressable } from "../lib/motion";
import {
  cardShadow,
  ConfirmBottomSheet,
  DarkLeatherSurface,
  hexToRgba,
  LightLeatherSurface,
  SectionTitle,
  ThemeColors,
} from "./SharedUI";
import { WalletLogoBadge } from "./WalletFolder";

type ScheduleListProps = {
  schedules: DueSchedule[];
  wallets: Wallet[];
  hidden: boolean;
  theme: ThemeColors;
  onRecord: (schedule: DueSchedule) => void;
};

function getDueBadgeStyle(daysAway: number, isIncome: boolean, theme: ThemeColors) {
  if (daysAway < 0) {
    return {
      label: dueLabel(daysAway),
      bg: hexToRgba("#dc2626", theme.dark ? 0.24 : 0.12),
      border: hexToRgba("#dc2626", 0.3),
      color: theme.dark ? "#fca5a5" : "#b91c1c",
    };
  }
  if (daysAway <= 1) {
    const accent = isIncome ? "#059669" : "#d97706";
    return {
      label: dueLabel(daysAway),
      bg: hexToRgba(accent, theme.dark ? 0.24 : 0.12),
      border: hexToRgba(accent, 0.3),
      color: theme.dark ? (isIncome ? "#6ee7b7" : "#fcd34d") : isIncome ? "#047857" : "#b45309",
    };
  }
  return {
    label: daysAway > 30 ? displayDueDate(localDateKey()) : dueLabel(daysAway),
    bg: hexToRgba(theme.leather.accent, theme.dark ? 0.2 : 0.08),
    border: hexToRgba(theme.leather.accent, 0.18),
    color: theme.muted,
  };
}

function resolveCategoryIcon(
  category: string,
  direction: Schedule["direction"],
  expenseCategories: [string, string][] = EXPENSE_CATEGORIES,
  incomeCategories: [string, string][] = INCOME_CATEGORIES
): string {
  const list = direction === "income" ? incomeCategories : expenseCategories;
  return list.find(([label]) => label === category)?.[1] ?? (direction === "income" ? "arrow-down" : "clock");
}

export function Upcoming({
  schedules,
  wallets,
  hidden,
  theme,
  onRecord,
  onManage,
}: ScheduleListProps & {
  onManage: () => void;
}) {
  const upcoming = schedules.filter((item) => item.daysAway <= 30).slice(0, 3);
  return (
    <View style={styles.upcoming}>
      <SectionTitle
        title="Upcoming"
        action={schedules.length ? "Manage" : "Add schedule"}
        actionIcon={schedules.length ? "chevron" : "plus"}
        actionColor={theme.accentText}
        onPress={onManage}
        theme={theme}
      />
      <View
        style={[
          styles.panel,
          {
            backgroundColor: theme.card,
            borderColor: hexToRgba(theme.leather.accent, 0.24),
          },
          cardShadow(theme.dark),
        ]}
      >
        <LightLeatherSurface theme={theme} radius={18} />
        {upcoming.length ? (
          upcoming.map((item, idx) => (
            <View key={item.id}>
              {idx > 0 ? (
                <View
                  style={[
                    styles.divider,
                    { backgroundColor: hexToRgba(theme.leather.accent, 0.12) },
                  ]}
                />
              ) : null}
              <ScheduleRow
                item={item}
                wallets={wallets}
                hidden={hidden}
                theme={theme}
                onPress={() => onRecord(item)}
              />
            </View>
          ))
        ) : (
          <ScalePressable
            onPress={onManage}
            scaleTo={0.99}
            style={styles.emptyCard}
          >
            <View
              style={[
                styles.emptyIconBox,
                {
                  backgroundColor: hexToRgba(
                    theme.leather.accent,
                    theme.dark ? 0.2 : 0.09
                  ),
                  borderColor: hexToRgba(theme.leather.accent, 0.2),
                },
              ]}
            >
              <Icon name="clock" size={18} color={theme.leather.accent} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.emptyTitle, { color: theme.ink }]}>
                {schedules.length ? "All clear for 30 days" : "Plan bills & paydays"}
              </Text>
              <Text style={[styles.meta, { color: theme.muted }]}>
                {schedules.length
                  ? "No upcoming items due in the next 30 days."
                  : "Set recurring bills, subscriptions, or paydays."}
              </Text>
            </View>
            <Icon name="chevron" size={15} color={theme.muted} />
          </ScalePressable>
        )}
      </View>
    </View>
  );
}

function ScheduleRow({
  item,
  wallets,
  hidden,
  theme,
  expenseCategories,
  incomeCategories,
  onPress,
}: {
  item: DueSchedule;
  wallets: Wallet[];
  hidden: boolean;
  theme: ThemeColors;
  expenseCategories?: [string, string][];
  incomeCategories?: [string, string][];
  onPress: () => void;
}) {
  const wallet = wallets.find(
    (value) => getWalletLocalId(value) === item.walletLocalId
  );
  const income = item.direction === "income";
  const iconName = resolveCategoryIcon(
    item.category,
    item.direction,
    expenseCategories,
    incomeCategories
  );
  const toneColor = income
    ? theme.dark
      ? "#6ee7b7"
      : "#059669"
    : theme.dark
      ? "#fda4af"
      : "#b91c1c";
  const dueText =
    item.daysAway > 30 ? displayDueDate(item.dueDate) : dueLabel(item.daysAway);
  const badge = getDueBadgeStyle(item.daysAway, income, theme);

  return (
    <ScalePressable
      accessibilityRole="button"
      onPress={onPress}
      scaleTo={0.985}
      pressOpacity={0.86}
      style={styles.row}
    >
      <View
        style={[
          styles.icon,
          {
            backgroundColor: hexToRgba(
              income ? "#059669" : theme.leather.accent,
              theme.dark ? 0.22 : 0.1
            ),
            borderColor: hexToRgba(
              income ? "#059669" : theme.leather.accent,
              0.2
            ),
          },
        ]}
      >
        <Icon name={iconName} size={16} color={toneColor} />
      </View>

      <View style={styles.rowMain}>
        <View style={styles.rowTitleLine}>
          <Text style={[styles.label, { color: theme.ink, flexShrink: 1 }]} numberOfLines={1}>
            {item.title}
          </Text>
          {item.reminder ? (
            <Icon name="clock" size={11} color={theme.muted} />
          ) : null}
        </View>
        <View style={styles.rowMetaLine}>
          <View
            style={[
              styles.duePill,
              {
                backgroundColor: badge.bg,
                borderColor: badge.border,
              },
            ]}
          >
            <Text style={[styles.duePillText, { color: badge.color }]} numberOfLines={1}>
              {dueText}
            </Text>
          </View>
          <Text style={[styles.meta, { color: theme.muted, flexShrink: 1 }]} numberOfLines={1}>
            {REPEAT_OPTIONS[item.repeat]} · {wallet?.name ?? "Choose wallet"}
          </Text>
        </View>
      </View>

      <View style={styles.rowRight}>
        <Text
          style={[
            styles.amountText,
            { color: income ? theme.positive : theme.ink },
          ]}
          numberOfLines={1}
        >
          {hidden ? "••••" : `${income ? "+" : "-"}${money(item.amount)}`}
        </Text>
        <Icon name="chevron" size={14} color={theme.muted} />
      </View>
    </ScalePressable>
  );
}

function newSchedule(wallets: Wallet[]): Schedule {
  return {
    id: `plan-${Date.now()}`,
    title: "",
    amount: 0,
    direction: "expense",
    category: "Bills",
    walletLocalId: wallets[0] ? getWalletLocalId(wallets[0]) : "",
    firstDue: localDateKey(),
    repeat: "monthly",
    reminder: false,
  };
}

export type ScheduleFooterState = {
  onBack?: () => void;
  backLabel?: string;
  primaryLabel: string;
  primaryDisabled?: boolean;
  onPrimary: () => void;
};

export function ScheduleManager({
  schedules,
  wallets,
  hidden,
  theme,
  onRecord,
  seed,
  onSave,
  onDelete,
  onRequestDelete,
  onFooterChange,
  expenseCategories = EXPENSE_CATEGORIES,
  incomeCategories = INCOME_CATEGORIES,
}: ScheduleListProps & {
  seed?: Schedule | null;
  onSave: (schedule: Schedule) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  expenseCategories?: [string, string][];
  incomeCategories?: [string, string][];
  onRequestDelete?: (req: {
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  }) => void;
  onFooterChange?: (state: ScheduleFooterState | null) => void;
}) {
  const [draft, setDraft] = useState<Schedule | null>(
    () =>
      seed ??
      (schedules.length === 0 && wallets.length ? newSchedule(wallets) : null)
  );
  const [amount, setAmount] = useState(seed?.amount ? String(seed.amount) : "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showCategories, setShowCategories] = useState(false);
  const [filterTab, setFilterTab] = useState<"all" | "expense" | "income">("all");

  const edit = (item: Schedule | null) => {
    setDraft(item);
    setAmount(item?.amount ? String(item.amount) : "");
    setError("");
    setConfirmDelete(false);
    setShowCategories(false);
  };

  const saveRef = useRef<() => Promise<void>>(async () => {});
  const editRef = useRef(edit);
  editRef.current = edit;

  useEffect(() => {
    if (!onFooterChange) return;
    if (!draft) {
      onFooterChange(null);
      return;
    }
    onFooterChange({
      onBack: () => {
        if (!busy) editRef.current(null);
      },
      primaryLabel: busy ? "Saving…" : "Save schedule",
      primaryDisabled: busy,
      onPrimary: () => {
        void saveRef.current();
      },
    });
  }, [onFooterChange, draft, busy]);

  useEffect(() => {
    if (!onFooterChange) return;
    return () => onFooterChange(null);
  }, [onFooterChange]);

  const listSummary = useMemo(() => {
    let billsSoon = 0;
    let incomeSoon = 0;
    let billsCount = 0;
    let incomeCount = 0;
    for (const s of schedules) {
      if (s.direction === "income") {
        incomeCount += 1;
        if (s.daysAway <= 30) incomeSoon += s.amount;
      } else {
        billsCount += 1;
        if (s.daysAway <= 30) billsSoon += s.amount;
      }
    }
    return { billsSoon, incomeSoon, billsCount, incomeCount };
  }, [schedules]);

  const visibleSchedules = useMemo(() => {
    if (filterTab === "all") return schedules;
    return schedules.filter((s) => s.direction === filterTab);
  }, [schedules, filterTab]);

  const primary = (
    label: string,
    onPress: () => void,
    disabled = false,
    icon?: string
  ) => (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        {
          overflow: "hidden",
          backgroundColor: disabled ? theme.soft : theme.leather.colors[1],
          borderColor: disabled ? theme.line : theme.leather.edge,
          opacity: disabled ? 0.65 : 1,
          transform: [{ scale: pressed && !disabled ? 0.98 : 1 }],
        },
        !disabled && cardShadow(theme.dark),
      ]}
    >
      {!disabled && <DarkLeatherSurface theme={theme} radius={16} />}
      {icon ? (
        <Icon
          name={icon}
          size={15}
          color={disabled ? theme.muted : "#ffffff"}
        />
      ) : null}
      <Text
        style={[
          styles.buttonText,
          { color: disabled ? theme.muted : "#ffffff" },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );

  /* ==================== LIST VIEW ==================== */
  if (!draft) {
    return (
      <View style={styles.manager}>
        {schedules.length > 0 ? (
          <>
            {/* Stitched Dark Leather Summary Card */}
            <View
              style={[
                styles.heroCard,
                {
                  overflow: "hidden",
                  backgroundColor: theme.leather.colors[1],
                  borderColor: theme.leather.edge,
                },
                cardShadow(theme.dark),
              ]}
            >
              <DarkLeatherSurface theme={theme} radius={20} />
              <View style={styles.heroTopRow}>
                <Text style={[styles.heroEyebrow, { color: theme.heroMuted }]}>
                  NEXT 30 DAYS
                </Text>
                <View style={styles.heroCountPill}>
                  <Text style={styles.heroCountText}>
                    {schedules.length} active
                  </Text>
                </View>
              </View>
              <View style={styles.heroStatsRow}>
                <View style={styles.heroStat}>
                  <View style={styles.heroStatLabelRow}>
                    <Icon name="arrow-up" size={11} strokeWidth={2.5} color="#fda4af" />
                    <Text style={[styles.heroStatLabel, { color: theme.heroMuted }]}>
                      Bills due
                    </Text>
                  </View>
                  <Text style={styles.heroStatValue} numberOfLines={1}>
                    {hidden ? "₱ ••••" : money(listSummary.billsSoon)}
                  </Text>
                </View>
                <View style={styles.heroStatDivider} />
                <View style={styles.heroStat}>
                  <View style={styles.heroStatLabelRow}>
                    <Icon name="arrow-down" size={11} strokeWidth={2.5} color="#6ee7b7" />
                    <Text style={[styles.heroStatLabel, { color: theme.heroMuted }]}>
                      Paydays
                    </Text>
                  </View>
                  <Text style={[styles.heroStatValue, { color: "#6ee7b7" }]} numberOfLines={1}>
                    {hidden ? "₱ ••••" : money(listSummary.incomeSoon)}
                  </Text>
                </View>
              </View>
            </View>

            {/* Filter Segmented Bar */}
            <View
              style={[
                styles.filterBar,
                {
                  backgroundColor: theme.dark
                    ? "rgba(0, 0, 0, 0.25)"
                    : "rgba(18, 20, 20, 0.06)",
                  borderColor: hexToRgba(theme.leather.accent, 0.18),
                },
              ]}
            >
              {(
                [
                  { id: "all", label: `All (${schedules.length})` },
                  { id: "expense", label: `Bills (${listSummary.billsCount})` },
                  { id: "income", label: `Paydays (${listSummary.incomeCount})` },
                ] as const
              ).map((tab) => {
                const active = filterTab === tab.id;
                return (
                  <Pressable
                    key={tab.id}
                    onPress={() => setFilterTab(tab.id)}
                    style={[
                      styles.filterChip,
                      active && {
                        backgroundColor: theme.leather.colors[1],
                        borderColor: theme.leather.edge,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        { color: active ? "#ffffff" : theme.muted },
                      ]}
                      numberOfLines={1}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Schedule Rows Panel */}
            <View
              style={[
                styles.panel,
                {
                  backgroundColor: theme.card,
                  borderColor: hexToRgba(theme.leather.accent, 0.24),
                },
                cardShadow(theme.dark),
              ]}
            >
              <LightLeatherSurface theme={theme} radius={18} />
              {visibleSchedules.length ? (
                visibleSchedules.map((item, idx) => (
                  <View key={item.id}>
                    {idx > 0 ? (
                      <View
                        style={[
                          styles.divider,
                          { backgroundColor: hexToRgba(theme.leather.accent, 0.12) },
                        ]}
                      />
                    ) : null}
                    <ScheduleRow
                      item={item}
                      wallets={wallets}
                      hidden={hidden}
                      theme={theme}
                      expenseCategories={expenseCategories}
                      incomeCategories={incomeCategories}
                      onPress={() => edit(item)}
                    />
                  </View>
                ))
              ) : (
                <Text style={[styles.empty, { color: theme.muted }]}>
                  No {filterTab === "income" ? "paydays" : "bills"} scheduled yet.
                </Text>
              )}
            </View>
          </>
        ) : (
          <View
            style={[
              styles.panel,
              styles.emptyListBox,
              {
                backgroundColor: theme.card,
                borderColor: hexToRgba(theme.leather.accent, 0.24),
              },
            ]}
          >
            <LightLeatherSurface theme={theme} radius={18} />
            <View
              style={[
                styles.emptyIconBox,
                {
                  width: 44,
                  height: 44,
                  borderRadius: 15,
                  backgroundColor: hexToRgba(
                    theme.leather.accent,
                    theme.dark ? 0.2 : 0.09
                  ),
                  borderColor: hexToRgba(theme.leather.accent, 0.2),
                },
              ]}
            >
              <Icon name="clock" size={20} color={theme.leather.accent} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.ink }]}>
              No schedules yet
            </Text>
            <Text style={[styles.meta, { color: theme.muted, textAlign: "center" }]}>
              Keep track of recurring rent, bills, subscriptions, and paydays in one place.
            </Text>
          </View>
        )}

        {wallets.length ? (
          primary("Add schedule", () => edit(newSchedule(wallets)), false, "plus")
        ) : (
          <Text style={[styles.meta, { color: theme.muted }]}>
            Add a wallet before creating a schedule.
          </Text>
        )}
      </View>
    );
  }

  /* ==================== ADD / EDIT FORM ==================== */
  const existing = schedules.find(({ id }) => id === draft.id);
  const isIncome = draft.direction === "income";
  const categories = isIncome ? incomeCategories : expenseCategories;
  const selectableWallets = wallets.some((w) => !w.isHidden)
    ? wallets.filter(
        (w) => !w.isHidden || getWalletLocalId(w) === draft.walletLocalId
      )
    : wallets;
  const selectedWallet = wallets.find(
    (w) => getWalletLocalId(w) === draft.walletLocalId
  );
  const activeCategoryIcon = resolveCategoryIcon(
    draft.category,
    draft.direction,
    expenseCategories,
    incomeCategories
  );
  const parsedAmount = Number(amount);
  const displayAmount =
    amount.trim() && Number.isFinite(parsedAmount) && parsedAmount > 0
      ? money(parsedAmount)
      : "₱0.00";
  const previewDue = isDateKey(draft.firstDue.trim())
    ? displayDueDate(draft.firstDue.trim())
    : "Pick a date";

  const fieldLabel = (label: string) => (
    <Text style={[styles.fieldLabel, { color: theme.muted }]}>{label}</Text>
  );

  const save = async () => {
    if (busy) return;
    if (!draft.title.trim()) return setError("Enter a name for this schedule.");
    if (
      !/^\d+(\.\d{1,2})?$/.test(amount.trim()) ||
      Number(amount) <= 0 ||
      Number(amount) > 999_999_999
    ) {
      return setError("Enter a positive amount with up to two decimal places.");
    }
    const firstDue = draft.firstDue.trim();
    if (!isDateKey(firstDue)) {
      return setError("Enter a valid date in YYYY-MM-DD format.");
    }
    if (
      !wallets.some((wallet) => getWalletLocalId(wallet) === draft.walletLocalId)
    ) {
      return setError("Choose a wallet.");
    }
    setBusy(true);
    setError("");
    try {
      if (draft.reminder && !(await requestReminderPermission())) {
        setError(
          "Phone alerts are unavailable. Turn off the reminder below to save this schedule without alerts."
        );
        return;
      }
      await onSave({
        ...draft,
        firstDue,
        title: draft.title.trim(),
        amount: Number(amount),
      });
      edit(null);
    } catch {
      setError("Could not save the schedule. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onDelete(draft.id);
      edit(null);
    } catch {
      setError("Could not remove the schedule. Try again.");
    } finally {
      setBusy(false);
    }
  };
  saveRef.current = save;

  return (
    <View style={styles.manager}>
      {/* Live Stitched Leather Preview Card */}
      <View
        style={[
          styles.heroCard,
          {
            overflow: "hidden",
            backgroundColor: theme.leather.colors[1],
            borderColor: theme.leather.edge,
          },
          cardShadow(theme.dark),
        ]}
      >
        <DarkLeatherSurface theme={theme} radius={20} />
        <View style={styles.heroTopRow}>
          <View style={styles.previewIdentity}>
            <View
              style={[
                styles.previewIconBox,
                { backgroundColor: "rgba(255, 255, 255, 0.14)" },
              ]}
            >
              <Icon
                name={activeCategoryIcon}
                size={15}
                color={isIncome ? "#6ee7b7" : "#ffffff"}
              />
            </View>
            <Text style={styles.previewTitle} numberOfLines={1}>
              {draft.title.trim() || (isIncome ? "Payday" : "New Bill")}
            </Text>
          </View>
          <View
            style={[
              styles.heroCountPill,
              {
                backgroundColor: isIncome
                  ? "rgba(110, 231, 183, 0.2)"
                  : "rgba(255, 255, 255, 0.14)",
              },
            ]}
          >
            <Text
              style={[
                styles.heroCountText,
                { color: isIncome ? "#6ee7b7" : "#ffffff" },
              ]}
            >
              {isIncome ? "PAYDAY" : "BILL"}
            </Text>
          </View>
        </View>

        <Text
          style={[styles.previewAmount, { color: isIncome ? "#6ee7b7" : "#ffffff" }]}
          numberOfLines={1}
        >
          {isIncome ? "+" : "-"}
          {displayAmount}
        </Text>

        <Text style={[styles.previewMeta, { color: theme.heroMuted }]} numberOfLines={1}>
          {REPEAT_OPTIONS[draft.repeat]} · {previewDue} ·{" "}
          {selectedWallet?.name ?? "Select wallet"}
        </Text>

        {existing ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => onRecord(existing)}
            disabled={busy}
            style={({ pressed }) => [
              styles.summaryCta,
              {
                overflow: "hidden",
                backgroundColor: "#f6f4ee",
                borderColor: "rgba(255, 255, 255, 0.24)",
                transform: [{ scale: pressed ? 0.98 : 1 }],
              },
            ]}
          >
            <Icon name="check" size={14} strokeWidth={2.5} color="#121414" />
            <Text style={[styles.label, { color: "#121414" }]}>
              Record transaction
            </Text>
          </Pressable>
        ) : null}
      </View>

      {/* Bill / Payday Segmented Switch */}
      <View
        style={[
          styles.typeSwitch,
          {
            backgroundColor: theme.dark
              ? "rgba(0, 0, 0, 0.26)"
              : "rgba(18, 20, 20, 0.06)",
            borderColor: hexToRgba(theme.leather.accent, 0.2),
          },
        ]}
      >
        {(
          [
            { id: "expense", label: "Bill", icon: "arrow-up", defaultCat: "Bills" },
            { id: "income", label: "Payday", icon: "arrow-down", defaultCat: "Salary" },
          ] as const
        ).map((opt) => {
          const active = draft.direction === opt.id;
          return (
            <Pressable
              key={opt.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => {
                if (draft.direction !== opt.id) {
                  setDraft({ ...draft, direction: opt.id, category: opt.defaultCat });
                }
              }}
              style={[
                styles.typeSwitchBtn,
                active && {
                  backgroundColor: theme.leather.colors[1],
                  borderColor: theme.leather.edge,
                },
              ]}
            >
              <Icon
                name={opt.icon}
                size={14}
                strokeWidth={2.4}
                color={
                  active
                    ? opt.id === "income"
                      ? "#6ee7b7"
                      : "#fda4af"
                    : theme.muted
                }
              />
              <Text
                style={[
                  styles.typeSwitchText,
                  { color: active ? "#ffffff" : theme.ink },
                ]}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Name */}
      <View style={styles.field}>
        {fieldLabel("NAME")}
        <View
          style={[
            styles.inputWrap,
            {
              backgroundColor: theme.card,
              borderColor: hexToRgba(theme.leather.accent, 0.24),
            },
          ]}
        >
          <LightLeatherSurface theme={theme} radius={14} />
          <TextInput
            accessibilityLabel="Schedule name"
            style={[styles.inputField, { color: theme.ink }]}
            placeholder={isIncome ? "Salary, freelance, allowance" : "Meralco, rent, internet"}
            placeholderTextColor={theme.muted}
            value={draft.title}
            maxLength={70}
            onChangeText={(title) => setDraft({ ...draft, title })}
          />
        </View>
      </View>

      {/* Amount & Due Date */}
      <View style={styles.sideBySide}>
        <View style={[styles.field, styles.column]}>
          {fieldLabel("AMOUNT")}
          <View
            style={[
              styles.inputWrap,
              styles.amountWrap,
              {
                backgroundColor: theme.card,
                borderColor: hexToRgba(theme.leather.accent, 0.24),
              },
            ]}
          >
            <LightLeatherSurface theme={theme} radius={14} />
            <Text style={[styles.pesoPrefix, { color: theme.leather.accent }]}>
              ₱
            </Text>
            <TextInput
              accessibilityLabel="Amount in pesos"
              style={[styles.inputField, styles.amountInput, { color: theme.ink }]}
              inputMode="decimal"
              placeholder="0.00"
              placeholderTextColor={theme.muted}
              value={amount}
              maxLength={12}
              onChangeText={setAmount}
            />
          </View>
        </View>

        <View style={[styles.field, styles.column]}>
          {fieldLabel("FIRST DUE DATE")}
          <View
            style={[
              styles.inputWrap,
              {
                backgroundColor: theme.card,
                borderColor: hexToRgba(theme.leather.accent, 0.24),
              },
            ]}
          >
            <LightLeatherSurface theme={theme} radius={14} />
            <TextInput
              accessibilityLabel="First due date, YYYY-MM-DD"
              style={[styles.inputField, { color: theme.ink }]}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={theme.muted}
              value={draft.firstDue}
              maxLength={10}
              autoCorrect={false}
              onChangeText={(firstDue) => setDraft({ ...draft, firstDue })}
            />
          </View>
        </View>
      </View>

      {/* Quick Date Chips */}
      <View style={styles.quickDateRow}>
        {[
          { label: "Today", offsetDays: 0 },
          { label: "Tomorrow", offsetDays: 1 },
          { label: "+7d", offsetDays: 7 },
          { label: "+1 mo", offsetMonths: 1 },
        ].map((preset) => {
          const d = new Date();
          if (preset.offsetMonths) d.setMonth(d.getMonth() + preset.offsetMonths);
          else d.setDate(d.getDate() + (preset.offsetDays ?? 0));
          const key = localDateKey(d);
          const active = draft.firstDue.trim() === key;
          return (
            <Pressable
              key={preset.label}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              disabled={busy}
              onPress={() => {
                setDraft({ ...draft, firstDue: key });
                setError("");
                Keyboard.dismiss();
              }}
              style={({ pressed }) => [
                styles.quickChip,
                {
                  overflow: "hidden",
                  backgroundColor: active ? theme.leather.colors[1] : theme.card,
                  borderColor: active
                    ? theme.leather.edge
                    : hexToRgba(theme.leather.accent, 0.22),
                  transform: [{ scale: pressed ? 0.96 : 1 }],
                },
              ]}
            >
              {active ? (
                <DarkLeatherSurface theme={theme} radius={11} />
              ) : (
                <LightLeatherSurface theme={theme} radius={11} />
              )}
              <Text
                style={[
                  styles.choiceText,
                  { color: active ? "#ffffff" : theme.ink },
                ]}
              >
                {preset.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Repeats */}
      <View style={styles.field}>
        {fieldLabel("REPEATS")}
        <View style={styles.choices}>
          {(Object.keys(REPEAT_OPTIONS) as Schedule["repeat"][]).map((repeat) => {
            const active = draft.repeat === repeat;
            return (
              <Pressable
                key={repeat}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setDraft({ ...draft, repeat })}
                style={({ pressed }) => [
                  styles.choice,
                  {
                    overflow: "hidden",
                    backgroundColor: active ? theme.leather.colors[1] : theme.card,
                    borderColor: active
                      ? theme.leather.edge
                      : hexToRgba(theme.leather.accent, 0.22),
                    transform: [{ scale: pressed ? 0.96 : 1 }],
                  },
                ]}
              >
                {active ? (
                  <DarkLeatherSurface theme={theme} radius={12} />
                ) : (
                  <LightLeatherSurface theme={theme} radius={12} />
                )}
                <Text
                  style={[
                    styles.choiceText,
                    { color: active ? "#ffffff" : theme.ink },
                  ]}
                >
                  {REPEAT_OPTIONS[repeat]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Wallet */}
      <View style={styles.field}>
        {fieldLabel("WALLET")}
        <View style={styles.choices}>
          {selectableWallets.map((wallet) => {
            const id = getWalletLocalId(wallet);
            const active = draft.walletLocalId === id;
            return (
              <Pressable
                key={id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setDraft({ ...draft, walletLocalId: id })}
                style={({ pressed }) => [
                  styles.walletChoice,
                  {
                    overflow: "hidden",
                    backgroundColor: active ? theme.leather.colors[1] : theme.card,
                    borderColor: active
                      ? theme.leather.edge
                      : hexToRgba(theme.leather.accent, 0.22),
                    transform: [{ scale: pressed ? 0.96 : 1 }],
                  },
                ]}
              >
                {active ? (
                  <DarkLeatherSurface theme={theme} radius={12} />
                ) : (
                  <LightLeatherSurface theme={theme} radius={12} />
                )}
                <WalletLogoBadge
                  logoKey={wallet.logoKey}
                  name={wallet.name}
                  mark={wallet.mark}
                  size={18}
                  radius={5}
                  ink={active ? "#ffffff" : theme.ink}
                  fontSize={7}
                />
                <Text
                  style={[
                    styles.choiceText,
                    { color: active ? "#ffffff" : theme.ink },
                  ]}
                  numberOfLines={1}
                >
                  {wallet.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Category */}
      <View style={styles.field}>
        {fieldLabel("CATEGORY")}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: showCategories }}
          onPress={() => setShowCategories(!showCategories)}
          style={({ pressed }) => [
            styles.categoryPicker,
            {
              overflow: "hidden",
              backgroundColor: theme.card,
              borderColor: hexToRgba(theme.leather.accent, 0.24),
              transform: [{ scale: pressed ? 0.99 : 1 }],
            },
          ]}
        >
          <LightLeatherSurface theme={theme} radius={14} />
          <View style={styles.categoryPickerLeft}>
            <Icon
              name={activeCategoryIcon}
              size={16}
              color={theme.leather.accent}
            />
            <Text style={[styles.choiceText, { color: theme.ink, fontSize: 13 }]}>
              {draft.category}
            </Text>
          </View>
          <Icon
            name={showCategories ? "up" : "down"}
            size={15}
            color={theme.muted}
          />
        </Pressable>
        {showCategories && (
          <View style={styles.categoryGrid}>
            {categories.map(([category, iconName]) => {
              const active = draft.category === category;
              return (
                <Pressable
                  key={category}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    setDraft({ ...draft, category });
                    setShowCategories(false);
                  }}
                  style={({ pressed }) => [
                    styles.categoryGridCard,
                    {
                      overflow: "hidden",
                      backgroundColor: active
                        ? theme.leather.colors[1]
                        : theme.card,
                      borderColor: active
                        ? theme.leather.edge
                        : hexToRgba(theme.leather.accent, 0.22),
                      transform: [{ scale: pressed ? 0.96 : 1 }],
                    },
                  ]}
                >
                  {active ? (
                    <DarkLeatherSurface theme={theme} radius={12} />
                  ) : (
                    <LightLeatherSurface theme={theme} radius={12} />
                  )}
                  <Icon
                    name={iconName}
                    size={15}
                    color={active ? "#ffffff" : theme.leather.accent}
                  />
                  <Text
                    style={[
                      styles.choiceText,
                      { color: active ? "#ffffff" : theme.ink, flex: 1 },
                    ]}
                    numberOfLines={1}
                  >
                    {category}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      {/* Phone Reminder */}
      {supportsReminders && (
        <View
          style={[
            styles.reminderCard,
            {
              overflow: "hidden",
              backgroundColor: theme.card,
              borderColor: hexToRgba(theme.leather.accent, 0.22),
            },
          ]}
        >
          <LightLeatherSurface theme={theme} radius={16} />
          <View
            style={[
              styles.icon,
              {
                backgroundColor: hexToRgba(
                  theme.leather.accent,
                  theme.dark ? 0.2 : 0.09
                ),
                borderColor: hexToRgba(theme.leather.accent, 0.2),
              },
            ]}
          >
            <Icon name="clock" size={16} color={theme.leather.accent} />
          </View>
          <View style={styles.rowMain}>
            <Text style={[styles.label, { color: theme.ink }]}>
              Phone reminder
            </Text>
            <Text style={[styles.meta, { color: theme.muted }]}>
              Alert on due date around 9 AM
            </Text>
          </View>
          <Switch
            accessibilityLabel="Phone reminder"
            value={draft.reminder}
            disabled={busy}
            trackColor={{
              false: hexToRgba(theme.leather.accent, 0.22),
              true: theme.leather.accent,
            }}
            onValueChange={(reminder) => setDraft({ ...draft, reminder })}
          />
        </View>
      )}

      {error ? (
        <Text accessibilityRole="alert" style={[styles.meta, { color: "#c04444" }]}>
          {error}
        </Text>
      ) : null}

      {!onFooterChange &&
        primary(busy ? "Saving…" : "Save schedule", save, busy, "check")}

      {(!onFooterChange || existing) && (
        <View style={styles.footerActions}>
          {!onFooterChange && (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                if (!busy) edit(null);
              }}
              style={({ pressed }) => [
                styles.footerBtn,
                {
                  overflow: "hidden",
                  backgroundColor: theme.card,
                  borderColor: hexToRgba(theme.leather.accent, 0.24),
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                },
              ]}
            >
              <LightLeatherSurface theme={theme} radius={14} />
              <Text style={[styles.choiceText, { color: theme.ink }]}>
                Back to schedules
              </Text>
            </Pressable>
          )}
          {existing ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                if (onRequestDelete) {
                  onRequestDelete({
                    title: `Remove "${draft.title.trim() || "this schedule"}"?`,
                    message: "Scheduled reminders for this item will stop.",
                    confirmLabel: "Confirm removal",
                    onConfirm: () => void remove(),
                  });
                } else {
                  setConfirmDelete(true);
                }
              }}
              style={({ pressed }) => [
                styles.footerBtn,
                {
                  overflow: "hidden",
                  backgroundColor: theme.card,
                  borderColor: hexToRgba("#9e3c42", 0.34),
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                },
              ]}
            >
              <LightLeatherSurface theme={theme} radius={14} />
              <Icon
                name="trash"
                size={14}
                color={theme.dark ? "#f28b82" : "#9e3c42"}
              />
              <Text
                style={[
                  styles.choiceText,
                  { color: theme.dark ? "#f28b82" : "#9e3c42" },
                ]}
              >
                Remove
              </Text>
            </Pressable>
          ) : null}
        </View>
      )}

      <ConfirmBottomSheet
        visible={confirmDelete}
        icon="trash"
        title={`Remove "${draft.title.trim() || "this schedule"}"?`}
        message="Scheduled reminders for this item will stop."
        confirmLabel="Confirm removal"
        destructive
        onConfirm={() => {
          setConfirmDelete(false);
          void remove();
        }}
        onCancel={() => setConfirmDelete(false)}
        theme={theme}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  upcoming: { marginTop: 14, marginBottom: 16 },
  manager: { gap: 14, paddingBottom: 8 },
  panel: { borderWidth: 1, borderRadius: 18, overflow: "hidden" },
  divider: { height: 1, marginHorizontal: 14 },

  /* Hero Summary / Live Preview Card */
  heroCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 8,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  heroEyebrow: {
    fontFamily: "Poppins_700Bold",
    fontSize: 10.5,
    letterSpacing: 0.9,
    includeFontPadding: false,
  },
  heroCountPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 9,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
  },
  heroCountText: {
    fontFamily: "Poppins_700Bold",
    fontSize: 10,
    color: "#ffffff",
    letterSpacing: 0.4,
    includeFontPadding: false,
  },
  heroStatsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginTop: 2,
  },
  heroStat: {
    flex: 1,
    gap: 2,
  },
  heroStatLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  heroStatLabel: {
    fontFamily: "Poppins_500Medium",
    fontSize: 11.5,
    includeFontPadding: false,
  },
  heroStatValue: {
    fontFamily: "Poppins_800ExtraBold",
    fontSize: 19,
    color: "#ffffff",
    includeFontPadding: false,
  },
  heroStatDivider: {
    width: 1,
    height: 30,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
  },
  previewIdentity: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  previewIconBox: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  previewTitle: {
    flex: 1,
    fontFamily: "Poppins_700Bold",
    fontSize: 14.5,
    color: "#ffffff",
    includeFontPadding: false,
  },
  previewAmount: {
    fontFamily: "Poppins_800ExtraBold",
    fontSize: 28,
    includeFontPadding: false,
    marginTop: 2,
  },
  previewMeta: {
    fontFamily: "Poppins_500Medium",
    fontSize: 11.5,
    includeFontPadding: false,
  },
  summaryCta: {
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 6,
  },

  /* Filter & Type Switch */
  filterBar: {
    flexDirection: "row",
    alignItems: "center",
    padding: 3,
    borderRadius: 14,
    borderWidth: 1,
    gap: 3,
  },
  filterChip: {
    flex: 1,
    height: 34,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  filterChipText: {
    fontFamily: "Poppins_700Bold",
    fontSize: 11.5,
    includeFontPadding: false,
  },
  typeSwitch: {
    flexDirection: "row",
    alignItems: "center",
    padding: 4,
    borderRadius: 15,
    borderWidth: 1,
    gap: 4,
  },
  typeSwitchBtn: {
    flex: 1,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "transparent",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  typeSwitchText: {
    fontFamily: "Poppins_700Bold",
    fontSize: 13,
    includeFontPadding: false,
  },

  /* Rows & Empty States */
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    minHeight: 64,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  rowMain: { flex: 1, gap: 3 },
  rowTitleLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  rowMetaLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  rowRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  duePill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 7,
    borderWidth: 1,
  },
  duePillText: {
    fontFamily: "Poppins_700Bold",
    fontSize: 9.5,
    includeFontPadding: false,
  },
  amountText: {
    fontFamily: "Poppins_700Bold",
    fontSize: 13.5,
    includeFontPadding: false,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
  },
  emptyListBox: {
    alignItems: "center",
    paddingHorizontal: 22,
    paddingVertical: 26,
    gap: 8,
  },
  emptyIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    fontFamily: "Poppins_700Bold",
    fontSize: 14,
    includeFontPadding: false,
  },
  empty: { fontFamily: "Poppins_500Medium", fontSize: 13, padding: 14 },

  /* Form Controls */
  reminderCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    minHeight: 62,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
  },
  label: { fontFamily: "Poppins_700Bold", fontSize: 13, includeFontPadding: false },
  fieldLabel: {
    fontFamily: "Poppins_700Bold",
    fontSize: 10.5,
    letterSpacing: 0.8,
    marginLeft: 2,
    includeFontPadding: false,
  },
  meta: { fontFamily: "Poppins_500Medium", fontSize: 11.5, includeFontPadding: false },
  sideBySide: { flexDirection: "row", gap: 10 },
  field: { gap: 6 },
  column: { flex: 1 },
  quickDateRow: {
    flexDirection: "row",
    gap: 7,
    marginTop: -6,
  },
  quickChip: {
    flex: 1,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: 11,
  },
  choices: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  choice: {
    minHeight: 39,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 13,
    borderWidth: 1,
    borderRadius: 12,
  },
  walletChoice: {
    minHeight: 39,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderRadius: 12,
  },
  choiceText: {
    fontFamily: "Poppins_700Bold",
    fontSize: 12,
    lineHeight: 16,
    includeFontPadding: false,
  },
  categoryPicker: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 13,
    borderWidth: 1,
    borderRadius: 14,
  },
  categoryPickerLeft: { flexDirection: "row", alignItems: "center", gap: 9 },
  categoryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 2 },
  categoryGridCard: {
    width: "48.8%",
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 12,
  },
  inputWrap: {
    minHeight: 46,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: "center",
    overflow: "hidden",
  },
  amountWrap: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 13,
  },
  pesoPrefix: {
    fontFamily: "Poppins_800ExtraBold",
    fontSize: 15,
    includeFontPadding: false,
  },
  amountInput: {
    flex: 1,
    paddingLeft: 6,
  },
  inputField: {
    height: 46,
    paddingHorizontal: 13,
    paddingVertical: 0,
    fontFamily: "Poppins_600SemiBold",
    fontSize: 14,
    includeFontPadding: false,
    textAlignVertical: "center",
  },
  button: {
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  buttonText: {
    fontFamily: "Poppins_700Bold",
    fontSize: 14,
    includeFontPadding: false,
  },
  footerActions: { flexDirection: "row", gap: 10 },
  footerBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
});
