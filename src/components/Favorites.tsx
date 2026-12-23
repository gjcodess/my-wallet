import React, { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import type { Favorite, FavoriteDraft } from "../types/favorite";
import { getWalletLocalId, money } from "../types/wallet";
import type { Wallet } from "../types/wallet";
import { Icon } from "./Icon";
import { AmountKeypad, formatAmountInput } from "./AmountKeypad";
import {
  cardShadow,
  DarkLeatherSurface,
  hexToRgba,
  LightLeatherSurface,
  type ThemeColors,
} from "./SharedUI";

export type FavoriteFooterState = {
  label: string;
  disabled: boolean;
  onSave: () => void;
};

type FavoritesProps = {
  favorites: Favorite[];
  wallets: Wallet[];
  hidden: boolean;
  theme: ThemeColors;
};

export function FavoriteStrip({ favorites, wallets, hidden, theme, onApply, onManage }: FavoritesProps & {
  onApply: (favorite: Favorite) => void;
  onManage: () => void;
}) {
  if (!favorites.length) return null;
  return (
    <View style={styles.strip}>
      <View style={styles.header}>
        <Icon name="star" size={17} color={theme.leather.accent} />
        <Text style={[styles.label, styles.grow, { color: theme.ink }]}>Favorites</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Manage favorites" hitSlop={8} onPress={onManage}>
          <Text style={[styles.meta, { color: theme.leather.accent }]}>Manage</Text>
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.chips}>
        {favorites.map((item) => {
          const wallet = wallets.find((wallet) => getWalletLocalId(wallet) === item.walletLocalId);
          const summary = wallet && !hidden && item.defaultAmount ? `${wallet.name} · ${money(item.defaultAmount)}`
            : wallet?.name ?? "Wallet unavailable";
          return (
            <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`Use ${item.name}, ${summary}`}
              accessibilityState={{ disabled: !wallet }} disabled={!wallet}
              onPress={() => onApply(item)} style={({ pressed }) => [styles.chip, {
                overflow: "hidden",
                backgroundColor: theme.card,
                borderColor: hexToRgba(theme.leather.accent, 0.24),
                transform: [{ scale: pressed ? 0.96 : 1 }],
              }]}>
              <LightLeatherSurface theme={theme} radius={13} />
              <Text style={[styles.label, { color: wallet ? theme.ink : theme.muted }]} numberOfLines={1}>{item.name}</Text>
              <Text style={[styles.meta, { color: theme.muted }]} numberOfLines={1}>{summary}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

export function FavoriteList({ favorites, wallets, hidden, theme, onEdit }: FavoritesProps & {
  onEdit: (item: Favorite) => void;
}) {
  return (
    <View style={[styles.panel, {
      overflow: "hidden",
      backgroundColor: theme.card,
      borderColor: hexToRgba(theme.leather.accent, 0.24),
    }, cardShadow(theme.dark)]}>
      <LightLeatherSurface theme={theme} radius={18} />
      {favorites.length ? favorites.map((item, index) => {
        const wallet = wallets.find((wallet) => getWalletLocalId(wallet) === item.walletLocalId);
        return (
          <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`Edit ${item.name}`}
            onPress={() => onEdit(item)} style={({ pressed }) => [styles.row, {
              backgroundColor: pressed ? hexToRgba(theme.leather.accent, 0.06) : "transparent",
              borderTopColor: hexToRgba(theme.leather.accent, 0.14),
            }, index > 0 && styles.separator]}>
            <Icon name="star" size={18} color={theme.leather.accent} />
            <View style={styles.grow}>
              <Text style={[styles.label, { color: theme.ink }]}>{item.name}</Text>
              <Text style={[styles.meta, { color: theme.muted }]}>{item.category} · {wallet?.name ?? "Wallet unavailable"}</Text>
            </View>
            {!hidden && item.defaultAmount !== null && <Text style={[styles.meta, { color: theme.muted }]}>{money(item.defaultAmount)}</Text>}
            <Icon name="chevron" size={16} color={theme.muted} />
          </Pressable>
        );
      }) : (
        <Text style={[styles.empty, { color: theme.muted }]}>Save a favorite from Add Transaction or a past transaction.</Text>
      )}
    </View>
  );
}

export function FavoriteEditor({ draft, wallets, hidden, theme, onSave, onRemove, onDone, onFooterChange }: {
  draft: FavoriteDraft;
  wallets: Wallet[];
  hidden: boolean;
  theme: ThemeColors;
  onSave: (item: Favorite) => Promise<void>;
  onRemove?: (id: string) => Promise<void>;
  onDone: () => void;
  onFooterChange?: (state: FavoriteFooterState | null) => void;
}) {
  const item = draft.favorite;
  const [name, setName] = useState(item.name);
  const [walletId, setWalletId] = useState(item.walletLocalId);
  const [useAmount, setUseAmount] = useState(item.defaultAmount !== null);
  const [amount, setAmount] = useState(draft.suggestedAmount === null ? "" : String(draft.suggestedAmount));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const value = Number(amount.trim());
  const validAmount = /^\d+(\.\d{1,2})?$/.test(amount.trim()) && value > 0 && value <= 999_999_999;
  const walletAvailable = wallets.some((wallet) => getWalletLocalId(wallet) === walletId);
  const valid = Boolean(name.trim()) && walletAvailable && (!useAmount || validAmount);

  const save = async (remove = false) => {
    if (saving || (!remove && !valid)) return;
    setSaving(true);
    setError("");
    try {
      if (remove && onRemove) await onRemove(item.id);
      else await onSave({ ...item, name: name.trim(), walletLocalId: walletId, defaultAmount: useAmount ? value : null });
      onDone();
    } catch {
      setError(remove ? "Could not remove the favorite. Try again." : "Could not save the favorite. Try again.");
      setSaving(false);
    }
  };

  const saveRef = useRef(save);
  saveRef.current = save;

  useEffect(() => {
    if (!onFooterChange) return;
    onFooterChange({
      label: saving ? "Saving…" : "Save favorite",
      disabled: !valid || saving,
      onSave: () => { void saveRef.current(); },
    });
  }, [onFooterChange, saving, valid]);

  useEffect(() => {
    if (!onFooterChange) return;
    return () => onFooterChange(null);
  }, [onFooterChange]);

  return (
    <View style={styles.editor}>
      <View style={[styles.cardField, {
        overflow: "hidden",
        backgroundColor: theme.card,
        borderColor: hexToRgba(theme.leather.accent, 0.24),
      }]}>
        <LightLeatherSurface theme={theme} radius={18} />
        <Text style={[styles.fieldLabel, { color: theme.muted }]}>Favorite name</Text>
        <TextInput
          accessibilityLabel="Favorite name"
          value={name}
          onChangeText={setName}
          maxLength={70}
          editable={!saving}
          placeholder="Coffee or commute"
          placeholderTextColor={theme.muted}
          style={[styles.fieldInput, { color: theme.ink }]}
        />
        <View style={styles.badgeRow}>
          <View style={[styles.typeBadge, {
            backgroundColor: hexToRgba(theme.leather.accent, 0.1),
          }]}>
            <Text style={[styles.typeBadgeText, { color: theme.leather.accent }]}>
              {item.direction === "expense" ? "Expense" : "Money in"} · {item.category}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.field}>
        <Text style={[styles.sectionLabel, { color: theme.muted }]}>Wallet</Text>
        {!walletAvailable && <Text style={[styles.meta, { color: theme.muted }]}>Choose an available wallet.</Text>}
        <View style={styles.wallets}>
          {wallets.map((wallet) => {
            const id = getWalletLocalId(wallet);
            const active = id === walletId;
            return (
              <Pressable
                key={id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                disabled={saving}
                onPress={() => setWalletId(id)}
                style={({ pressed }) => [styles.walletChip, {
                  overflow: "hidden",
                  backgroundColor: active ? theme.leather.edge : theme.card,
                  borderColor: active ? theme.leather.edge : hexToRgba(theme.leather.accent, 0.22),
                  transform: [{ scale: pressed ? 0.96 : 1 }],
                }]}
              >
                {active ? (
                  <DarkLeatherSurface theme={theme} radius={14} />
                ) : (
                  <LightLeatherSurface theme={theme} radius={14} />
                )}
                <Text style={[styles.walletChipText, { color: active ? "#ffffff" : theme.ink }]}>
                  {wallet.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={[styles.cardField, {
        overflow: "hidden",
        backgroundColor: theme.card,
        borderColor: hexToRgba(theme.leather.accent, 0.24),
      }]}>
        <LightLeatherSurface theme={theme} radius={18} />
        <View style={styles.header}>
          <View style={styles.grow}>
            <Text style={[styles.label, { color: theme.ink }]}>Use a default amount</Text>
            <Text style={[styles.meta, { color: theme.muted }]}>You can change it each time you log it.</Text>
          </View>
          <Switch
            accessibilityLabel="Use a default amount"
            value={useAmount}
            disabled={saving}
            thumbColor="#ffffff"
            trackColor={{ false: theme.soft2, true: theme.leather.accent }}
            onValueChange={setUseAmount}
          />
        </View>
        {useAmount && (
          <View style={{ marginTop: 10, gap: 10 }}>
            <View style={[styles.amountInputWrap, {
              marginTop: 0,
              overflow: "hidden",
              borderColor: theme.leather.edge,
              backgroundColor: theme.leather.colors[1],
            }]}>
              <DarkLeatherSurface theme={theme} radius={14} />
              <Text style={[styles.amountPrefix, { color: "rgba(255,255,255,0.8)" }]}>₱</Text>
              <Text
                style={[styles.amountInput, { color: amount ? "#ffffff" : "rgba(255,255,255,0.5)" }]}
                accessibilityLabel={`Default amount ${hidden ? "hidden" : amount || "0"} pesos`}
              >
                {hidden ? "••••" : amount ? formatAmountInput(amount) : "0.00"}
              </Text>
            </View>
            <AmountKeypad
              value={amount}
              onChange={(next) => { if (!saving) setAmount(next); }}
              quickAmounts={[100, 500, 1000]}
              compact
              stitched
              theme={theme}
            />
          </View>
        )}
        {useAmount && amount.length > 0 && !validAmount && (
          <Text style={[styles.meta, { color: "#b91c1c", marginTop: 4 }]}>
            Enter a positive amount with up to two decimal places.
          </Text>
        )}
      </View>

      {error ? <Text accessibilityRole="alert" style={[styles.meta, { color: "#b91c1c" }]}>{error}</Text> : null}

      {!onFooterChange && (
        <View style={[{ borderRadius: 18 }, valid && !saving && cardShadow(theme.dark)]}>
          <Pressable
            accessibilityRole="button"
            disabled={!valid || saving}
            onPress={() => { void save(); }}
            style={({ pressed }) => [styles.primaryButton, {
              overflow: "hidden",
              borderColor: theme.leather.edge,
              opacity: valid && !saving ? 1 : 0.45,
              transform: [{ scale: pressed ? 0.985 : 1 }],
            }]}
          >
            <DarkLeatherSurface theme={theme} radius={18} />
            <Text style={styles.primaryButtonText}>{saving ? "Saving…" : "Save favorite"}</Text>
            <Icon name="check" size={17} color="#ffffff" />
          </Pressable>
        </View>
      )}

      {onRemove && (
        <Pressable
          accessibilityRole="button"
          disabled={saving}
          onPress={() => { void save(true); }}
          style={({ pressed }) => [styles.removeButton, {
            overflow: "hidden",
            backgroundColor: theme.card,
            borderColor: hexToRgba("#dc2626", 0.28),
            transform: [{ scale: pressed ? 0.985 : 1 }],
          }]}
        >
          <LightLeatherSurface theme={theme} radius={16} />
          <Icon name="trash" size={15} color="#b91c1c" />
          <Text style={[styles.label, { color: "#b91c1c" }]}>Remove favorite</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { gap: 8, marginBottom: 14 },
  header: { flexDirection: "row", alignItems: "center", gap: 7 },
  chips: { gap: 8 },
  chip: { minHeight: 51, minWidth: 92, maxWidth: 205, borderRadius: 13, borderWidth: 1, paddingHorizontal: 11, paddingVertical: 7 },
  panel: { borderWidth: 1, borderRadius: 18, overflow: "hidden" },
  row: { minHeight: 57, flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 14, paddingVertical: 8 },
  separator: { borderTopWidth: StyleSheet.hairlineWidth },
  grow: { flex: 1 },
  empty: { fontFamily: "Poppins_500Medium", fontSize: 13, padding: 14 },
  label: { fontFamily: "Poppins_600SemiBold", fontSize: 13 },
  meta: { fontFamily: "Poppins_500Medium", fontSize: 12 },
  sectionLabel: { fontFamily: "Poppins_600SemiBold", fontSize: 12, marginLeft: 4 },
  fieldLabel: { fontFamily: "Poppins_600SemiBold", fontSize: 11.5, marginBottom: 2 },
  fieldInput: { fontFamily: "Poppins_700Bold", fontSize: 16, paddingVertical: 4, includeFontPadding: false },
  badgeRow: { flexDirection: "row", marginTop: 6 },
  typeBadge: { borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3 },
  typeBadgeText: { fontFamily: "Poppins_600SemiBold", fontSize: 11, includeFontPadding: false },
  editor: { gap: 14, paddingBottom: 8 },
  cardField: { borderRadius: 18, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12 },
  field: { gap: 8 },
  wallets: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  walletChip: { minHeight: 40, justifyContent: "center", borderRadius: 14, borderWidth: 1, paddingHorizontal: 14 },
  walletChipText: { fontFamily: "Poppins_700Bold", fontSize: 12.5, includeFontPadding: false },
  amountInputWrap: { flexDirection: "row", alignItems: "center", marginTop: 10, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, minHeight: 46, gap: 6 },
  amountPrefix: { fontFamily: "Poppins_700Bold", fontSize: 16, includeFontPadding: false },
  amountInput: { flex: 1, fontFamily: "Poppins_700Bold", fontSize: 16, includeFontPadding: false },
  primaryButton: { height: 52, borderRadius: 18, borderWidth: 1.5, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  primaryButtonText: { color: "#ffffff", fontFamily: "Poppins_800ExtraBold", fontSize: 14.5, includeFontPadding: false },
  removeButton: { height: 48, borderRadius: 16, borderWidth: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 },
});
