import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  CATEGORY_ICON_OPTIONS,
  type CategoriesConfig,
  type CategoryDeleteEvent,
  type CategoryDirection,
  type CategoryRenameEvent,
  DEFAULT_CATEGORIES,
} from "../types/categories";
import {
  type ActivityItem,
  isAdjustmentActivity,
  isTransferActivity,
} from "../types/wallet";
import type { CategoryLimits } from "../types/budget";
import { ScalePressable } from "../lib/motion";
import { Icon } from "./Icon";
import {
  cardShadow,
  DarkLeatherSurface,
  EdgeFade,
  hexToRgba,
  LightLeatherSurface,
  SaffianoSheetSurface,
  type ThemeColors,
} from "./SharedUI";

type EditorMode =
  | { type: "list" }
  | { type: "edit"; index: number | null; initialName: string; initialIcon: string }
  | {
      type: "confirmDelete";
      index: number;
      name: string;
      icon: string;
      txCount: number;
      budgetLimit: number | null;
      reassignName: string | null;
    };

export const ManageCategoriesModal = React.memo(function ManageCategoriesModal({
  visible,
  categories,
  activities = [],
  categoryLimits = {},
  theme,
  onSave,
  onClose,
}: {
  visible: boolean;
  categories: CategoriesConfig;
  activities?: ActivityItem[];
  categoryLimits?: CategoryLimits;
  theme: ThemeColors;
  onSave: (
    next: CategoriesConfig,
    rename?: CategoryRenameEvent,
    deleted?: CategoryDeleteEvent
  ) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const sheetStartY = Math.max(windowHeight, 560) + 40;
  const [renderedVisible, setRenderedVisible] = useState(visible);
  const [direction, setDirection] = useState<CategoryDirection>("expense");
  const [mode, setMode] = useState<EditorMode>({ type: "list" });
  const [draftName, setDraftName] = useState("");
  const [draftIcon, setDraftIcon] = useState("tag");
  const [errorText, setErrorText] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const sheetAnim = useRef(new Animated.Value(visible ? 1 : 0)).current;
  const listScrollY = useRef(new Animated.Value(0)).current;
  const editScrollY = useRef(new Animated.Value(0)).current;
  const closingRef = useRef(false);

  useEffect(() => {
    if (visible) {
      closingRef.current = false;
      setRenderedVisible(true);
      setMode({ type: "list" });
      setErrorText(null);
      setConfirmReset(false);
      sheetAnim.stopAnimation();
      sheetAnim.setValue(0);
      Animated.timing(sheetAnim, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else if (renderedVisible && !closingRef.current) {
      closingRef.current = true;
      sheetAnim.stopAnimation();
      Animated.timing(sheetAnim, {
        toValue: 0,
        duration: 210,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(() => {
        closingRef.current = false;
        setRenderedVisible(false);
      });
    }
  }, [visible, renderedVisible, sheetAnim]);

  const handleClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    sheetAnim.stopAnimation();
    Animated.timing(sheetAnim, {
      toValue: 0,
      duration: 200,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      closingRef.current = false;
      setRenderedVisible(false);
      onClose();
    });
  }, [onClose, sheetAnim]);

  const currentList = categories[direction];

  const openAdd = useCallback(() => {
    setDraftName("");
    setDraftIcon(direction === "expense" ? "tag" : "cash");
    setErrorText(null);
    setConfirmReset(false);
    editScrollY.setValue(0);
    setMode({ type: "edit", index: null, initialName: "", initialIcon: "tag" });
  }, [direction, editScrollY]);

  const openEdit = useCallback(
    (index: number) => {
      const entry = currentList[index];
      if (!entry) return;
      setDraftName(entry[0]);
      setDraftIcon(entry[1]);
      setErrorText(null);
      setConfirmReset(false);
      editScrollY.setValue(0);
      setMode({ type: "edit", index, initialName: entry[0], initialIcon: entry[1] });
    },
    [currentList, editScrollY]
  );

  const handleSaveEntry = useCallback(() => {
    if (mode.type !== "edit") return;
    const trimmed = draftName.trim();
    if (!trimmed) {
      setErrorText("Please enter a category name.");
      return;
    }
    if (trimmed.length > 18) {
      setErrorText("Keep the name under 18 characters so it fits cleanly.");
      return;
    }
    const lower = trimmed.toLowerCase();
    const duplicateIdx = currentList.findIndex(
      ([label], idx) => idx !== mode.index && label.toLowerCase() === lower
    );
    if (duplicateIdx !== -1) {
      setErrorText(`"${currentList[duplicateIdx][0]}" already exists.`);
      return;
    }

    const nextList = [...currentList];
    let rename: CategoryRenameEvent | undefined;
    if (mode.index === null) {
      nextList.push([trimmed, draftIcon]);
    } else {
      const oldName = currentList[mode.index][0];
      nextList[mode.index] = [trimmed, draftIcon];
      if (oldName !== trimmed || currentList[mode.index][1] !== draftIcon) {
        rename = {
          direction,
          oldName,
          newName: trimmed,
          newIcon: draftIcon,
        };
      }
    }

    onSave(
      {
        ...categories,
        [direction]: nextList,
      },
      rename
    );
    setMode({ type: "list" });
    setErrorText(null);
  }, [categories, currentList, direction, draftIcon, draftName, mode, onSave]);

  const countTransactionsForCategory = useCallback(
    (name: string, dir: CategoryDirection) => {
      const isIncome = dir === "income";
      let count = 0;
      for (const item of activities) {
        if (item.kind !== name) continue;
        if (isTransferActivity(item) || isAdjustmentActivity(item)) continue;
        const matchesDir = isIncome ? item.amount > 0 : item.amount < 0;
        if (matchesDir) count += 1;
      }
      return count;
    },
    [activities]
  );

  const handleRequestDelete = useCallback(
    (index: number) => {
      if (currentList.length <= 1) {
        setErrorText("Keep at least 1 category.");
        return;
      }
      const entry = currentList[index];
      if (!entry) return;
      const [name, icon] = entry;
      const txCount = countTransactionsForCategory(name, direction);
      const rawLimit = direction === "expense" ? categoryLimits[name] : undefined;
      const budgetLimit =
        typeof rawLimit === "number" && rawLimit > 0 ? rawLimit : null;
      const remaining = currentList.filter((_, idx) => idx !== index);
      setErrorText(null);
      setMode({
        type: "confirmDelete",
        index,
        name,
        icon,
        txCount,
        budgetLimit,
        reassignName: txCount > 0 ? remaining[0]?.[0] ?? null : null,
      });
    },
    [categoryLimits, countTransactionsForCategory, currentList, direction]
  );

  const handleConfirmDelete = useCallback(() => {
    if (mode.type !== "confirmDelete") return;
    const remaining = currentList.filter((_, idx) => idx !== mode.index);
    const targetEntry = mode.reassignName
      ? remaining.find(([label]) => label === mode.reassignName)
      : undefined;
    const deleteEvent: CategoryDeleteEvent = {
      direction,
      deletedName: mode.name,
      reassignTo: targetEntry
        ? { name: targetEntry[0], icon: targetEntry[1] }
        : undefined,
    };
    onSave(
      {
        ...categories,
        [direction]: remaining,
      },
      undefined,
      deleteEvent
    );
    setMode({ type: "list" });
    setErrorText(null);
  }, [categories, currentList, direction, mode, onSave]);

  const handleResetDefaults = useCallback(() => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    onSave({
      ...categories,
      [direction]: [...DEFAULT_CATEGORIES[direction]],
    });
    setConfirmReset(false);
    setErrorText(null);
  }, [categories, confirmReset, direction, onSave]);

  if (!renderedVisible) return null;

  const backdropOpacity = sheetAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });
  const translateY = sheetAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [sheetStartY, 0],
  });

  const isEditing = mode.type === "edit";
  const isConfirmingDelete = mode.type === "confirmDelete";

  return (
    <Modal
      visible={renderedVisible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={
        isConfirmingDelete
          ? () =>
              setMode({
                type: "edit",
                index: mode.index,
                initialName: mode.name,
                initialIcon: mode.icon,
              })
          : isEditing
            ? () => setMode({ type: "list" })
            : handleClose
      }
    >
      <View style={styles.root}>
        <Animated.View
          style={[styles.backdrop, { opacity: backdropOpacity }]}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        </Animated.View>

        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "padding"}
          style={styles.sheetOuter}
          pointerEvents="box-none"
        >
          <Animated.View
            style={[
              styles.sheet,
              {
                marginTop: Math.max(insets.top + 8, 28),
                backgroundColor: theme.card,
                borderColor: hexToRgba(theme.leather.accent, 0.24),
                transform: [{ translateY }],
              },
            ]}
          >
            <SaffianoSheetSurface theme={theme} radius={30} />

            {/* Drag handle */}
            <View style={styles.handleWrap}>
              <View style={[styles.handle, { backgroundColor: hexToRgba(theme.ink, 0.2) }]} />
            </View>

            {/* Header */}
            <View style={styles.header}>
              <ScalePressable
                onPress={
                  isConfirmingDelete
                    ? () =>
                        setMode({
                          type: "edit",
                          index: mode.index,
                          initialName: mode.name,
                          initialIcon: mode.icon,
                        })
                    : isEditing
                      ? () => setMode({ type: "list" })
                      : handleClose
                }
                scaleTo={0.92}
                accessibilityRole="button"
                accessibilityLabel={isEditing || isConfirmingDelete ? "Back" : "Close"}
                style={[styles.circleBtn, { borderColor: theme.leather.edge }]}
              >
                <DarkLeatherSurface theme={theme} radius={22} />
                <Icon name="back" size={18} color="#f6f7fb" />
              </ScalePressable>

              <Text style={[styles.headerTitle, { color: theme.ink }]} numberOfLines={1}>
                {isConfirmingDelete
                  ? "Delete Category"
                  : isEditing
                    ? mode.index === null
                      ? `New ${direction === "expense" ? "Expense" : "Income"}`
                      : "Edit Category"
                    : "Categories"}
              </Text>

              {isConfirmingDelete ? (
                <View style={styles.headerSpacer} />
              ) : isEditing ? (
                mode.index !== null && currentList.length > 1 ? (
                  <ScalePressable
                    onPress={() => handleRequestDelete(mode.index!)}
                    scaleTo={0.92}
                    accessibilityRole="button"
                    accessibilityLabel="Delete category"
                    style={[
                      styles.circleBtn,
                      {
                        backgroundColor: "rgba(239, 68, 68, 0.14)",
                        borderColor: "rgba(239, 68, 68, 0.34)",
                      },
                    ]}
                  >
                    <Icon name="trash" size={16} color="#dc2626" />
                  </ScalePressable>
                ) : (
                  <View style={styles.headerSpacer} />
                )
              ) : (
                <ScalePressable
                  onPress={handleResetDefaults}
                  scaleTo={0.94}
                  accessibilityRole="button"
                  accessibilityLabel="Reset categories to defaults"
                  style={[
                    styles.resetPill,
                    {
                      backgroundColor: confirmReset
                        ? "rgba(239, 68, 68, 0.14)"
                        : hexToRgba(theme.leather.accent, 0.1),
                      borderColor: confirmReset
                        ? "rgba(239, 68, 68, 0.34)"
                        : hexToRgba(theme.leather.accent, 0.24),
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.resetText,
                      { color: confirmReset ? "#dc2626" : theme.leather.accent },
                    ]}
                  >
                    {confirmReset ? "Confirm" : "Reset"}
                  </Text>
                </ScalePressable>
              )}
            </View>

            {isConfirmingDelete ? (
              <>
                <View style={styles.scrollStage}>
                  <Animated.ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.bodyContent}
                  >
                    <View
                      style={[
                        styles.deleteWarnCard,
                        {
                          backgroundColor: "rgba(239, 68, 68, 0.08)",
                          borderColor: "rgba(239, 68, 68, 0.28)",
                        },
                      ]}
                    >
                      <View style={styles.deleteWarnHeader}>
                        <View style={styles.deleteWarnIcon}>
                          <Icon name={mode.icon} size={18} color="#dc2626" />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.deleteWarnTitle, { color: theme.ink }]}>
                            {`Delete "${mode.name}"?`}
                          </Text>
                          <Text style={[styles.deleteWarnSub, { color: theme.muted }]}>
                            {mode.txCount > 0
                              ? `${mode.txCount} past ${mode.txCount === 1 ? "transaction uses" : "transactions use"} this category${mode.budgetLimit ? `, and it has a ₱${mode.budgetLimit.toLocaleString("en-PH")} budget limit` : ""}.`
                              : mode.budgetLimit
                                ? `No past transactions use it, but its ₱${mode.budgetLimit.toLocaleString("en-PH")} budget limit will be cleared.`
                                : "No past transactions use this category yet."}
                          </Text>
                        </View>
                      </View>
                    </View>

                    {mode.txCount > 0 ? (
                      <View style={styles.fieldBlock}>
                        <Text style={[styles.fieldLabel, { color: theme.ink }]}>
                          What should happen to those transactions?
                        </Text>
                        <View style={styles.reassignGrid}>
                          <Pressable
                            onPress={() => setMode({ ...mode, reassignName: null })}
                            style={({ pressed }) => [
                              styles.reassignChip,
                              {
                                backgroundColor:
                                  mode.reassignName === null
                                    ? theme.leather.colors[1]
                                    : theme.page,
                                borderColor:
                                  mode.reassignName === null
                                    ? theme.leather.edge
                                    : hexToRgba(theme.leather.accent, 0.22),
                                opacity: pressed ? 0.85 : 1,
                              },
                            ]}
                          >
                            <Icon
                              name="clock"
                              size={13}
                              color={mode.reassignName === null ? "#f6f7fb" : theme.muted}
                            />
                            <Text
                              style={[
                                styles.reassignChipText,
                                {
                                  color:
                                    mode.reassignName === null ? "#f6f7fb" : theme.ink,
                                },
                              ]}
                            >
                              {`Keep "${mode.name}"`}
                            </Text>
                          </Pressable>

                          {currentList
                            .filter((_, idx) => idx !== mode.index)
                            .map(([label, icon]) => {
                              const active = mode.reassignName === label;
                              return (
                                <Pressable
                                  key={`reassign-${label}`}
                                  onPress={() =>
                                    setMode({ ...mode, reassignName: label })
                                  }
                                  style={({ pressed }) => [
                                    styles.reassignChip,
                                    {
                                      backgroundColor: active
                                        ? theme.leather.colors[1]
                                        : theme.page,
                                      borderColor: active
                                        ? theme.leather.edge
                                        : hexToRgba(theme.leather.accent, 0.22),
                                      opacity: pressed ? 0.85 : 1,
                                    },
                                  ]}
                                >
                                  <Icon
                                    name={icon}
                                    size={13}
                                    color={active ? "#f6f7fb" : theme.leather.accent}
                                  />
                                  <Text
                                    style={[
                                      styles.reassignChipText,
                                      { color: active ? "#f6f7fb" : theme.ink },
                                    ]}
                                  >
                                    {label}
                                  </Text>
                                </Pressable>
                              );
                            })}
                        </View>
                        <Text style={[styles.helperText, { color: theme.muted }]}>
                          {mode.reassignName
                            ? `Past "${mode.name}" entries will move to "${mode.reassignName}".`
                            : `Past transactions will keep showing "${mode.name}" in history, though it won't appear in pickers.`}
                        </Text>
                      </View>
                    ) : null}
                  </Animated.ScrollView>
                  <EdgeFade position="bottom" color={theme.card} size={28} />
                </View>

                <View
                  style={[
                    styles.footer,
                    styles.deleteFooterRow,
                    { paddingBottom: Math.max(insets.bottom, 14) + 6 },
                  ]}
                >
                  <ScalePressable
                    onPress={() =>
                      setMode({
                        type: "edit",
                        index: mode.index,
                        initialName: mode.name,
                        initialIcon: mode.icon,
                      })
                    }
                    scaleTo={0.97}
                    style={[
                      styles.cancelBtn,
                      {
                        backgroundColor: theme.page,
                        borderColor: hexToRgba(theme.leather.accent, 0.24),
                      },
                    ]}
                  >
                    <Text style={[styles.cancelBtnText, { color: theme.ink }]} numberOfLines={1}>
                      Cancel
                    </Text>
                  </ScalePressable>

                  <ScalePressable
                    onPress={handleConfirmDelete}
                    scaleTo={0.97}
                    style={[styles.dangerBtn, cardShadow(theme.dark)]}
                  >
                    <Icon name="trash" size={15} color="#ffffff" strokeWidth={2.2} />
                    <Text style={styles.dangerBtnText} numberOfLines={1}>
                      {mode.txCount > 0 && mode.reassignName
                        ? `Move (${mode.txCount}) & delete`
                        : "Delete category"}
                    </Text>
                  </ScalePressable>
                </View>
              </>
            ) : isEditing ? (
              <>
                <View style={styles.scrollStage}>
                <Animated.ScrollView
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  scrollEventThrottle={16}
                  onScroll={Animated.event(
                    [{ nativeEvent: { contentOffset: { y: editScrollY } } }],
                    { useNativeDriver: true }
                  )}
                  contentContainerStyle={styles.bodyContent}
                >
                  <View style={styles.fieldBlock}>
                    <Text style={[styles.fieldLabel, { color: theme.ink }]}>
                      Category name
                    </Text>
                    <View
                      style={[
                        styles.inputBox,
                        {
                          backgroundColor: theme.page,
                          borderColor: hexToRgba(theme.leather.accent, 0.25),
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.previewIconWrap,
                          { backgroundColor: hexToRgba(theme.leather.accent, 0.14) },
                        ]}
                      >
                        <Icon name={draftIcon} size={16} color={theme.leather.accent} />
                      </View>
                      <TextInput
                        value={draftName}
                        onChangeText={(t) => {
                          setDraftName(t);
                          if (errorText) setErrorText(null);
                        }}
                        placeholder={
                          direction === "expense" ? "e.g. Laundry" : "e.g. Dividends"
                        }
                        placeholderTextColor={theme.muted}
                        maxLength={18}
                        returnKeyType="done"
                        onSubmitEditing={handleSaveEntry}
                        style={[styles.textInput, { color: theme.ink }]}
                      />
                    </View>
                    {mode.index !== null ? (
                      <Text style={[styles.helperText, { color: theme.muted }]}>
                        Renaming updates past transactions and budget limits using this category.
                      </Text>
                    ) : null}
                    {errorText ? (
                      <Text style={styles.errorText}>{errorText}</Text>
                    ) : null}
                  </View>

                  <View style={styles.fieldBlock}>
                    <Text style={[styles.fieldLabel, { color: theme.ink }]}>
                      Choose icon
                    </Text>
                    <View style={styles.iconGrid}>
                      {Array.from(
                        { length: Math.ceil(CATEGORY_ICON_OPTIONS.length / 6) },
                        (_, rowIdx) => {
                          const row = CATEGORY_ICON_OPTIONS.slice(
                            rowIdx * 6,
                            rowIdx * 6 + 6
                          );
                          return (
                            <View key={`row-${rowIdx}`} style={styles.iconRow}>
                              {row.map((iconName) => {
                                const active = iconName === draftIcon;
                                return (
                                  <Pressable
                                    key={iconName}
                                    onPress={() => setDraftIcon(iconName)}
                                    accessibilityRole="button"
                                    accessibilityState={{ selected: active }}
                                    style={({ pressed }) => [
                                      styles.iconTile,
                                      {
                                        backgroundColor: active
                                          ? theme.leather.colors[1]
                                          : theme.page,
                                        borderColor: active
                                          ? theme.leather.edge
                                          : hexToRgba(theme.leather.accent, 0.22),
                                        transform: [{ scale: pressed ? 0.92 : 1 }],
                                      },
                                    ]}
                                  >
                                    <Icon
                                      name={iconName}
                                      size={19}
                                      color={active ? "#f6f7fb" : theme.ink}
                                    />
                                  </Pressable>
                                );
                              })}
                              {row.length < 6
                                ? Array.from({ length: 6 - row.length }, (_, k) => (
                                    <View key={`pad-${k}`} style={styles.iconTilePad} />
                                  ))
                                : null}
                            </View>
                          );
                        }
                      )}
                    </View>
                  </View>
                </Animated.ScrollView>
                <EdgeFade
                  position="top"
                  color={theme.card}
                  size={20}
                  opacity={editScrollY.interpolate({
                    inputRange: [0, 14],
                    outputRange: [0, 1],
                    extrapolate: "clamp",
                  })}
                />
                <EdgeFade position="bottom" color={theme.card} size={28} />
                </View>

                <View
                  style={[
                    styles.footer,
                    { paddingBottom: Math.max(insets.bottom, 14) + 6 },
                  ]}
                >
                  <ScalePressable
                    onPress={handleSaveEntry}
                    scaleTo={0.97}
                    style={[
                      styles.primaryBtn,
                      { borderColor: theme.leather.edge },
                      cardShadow(theme.dark),
                    ]}
                  >
                    <DarkLeatherSurface theme={theme} radius={18} />
                    <Icon name="check" size={16} color="#f6f7fb" strokeWidth={2.5} />
                    <Text style={styles.primaryBtnText}>
                      {mode.index === null ? "Add category" : "Save changes"}
                    </Text>
                  </ScalePressable>
                </View>
              </>
            ) : (
              <>
                {/* Expense / Income Segmented Switcher */}
                <View style={styles.segmentOuter}>
                  <View
                    style={[
                      styles.segmentWrap,
                      {
                        backgroundColor: theme.page,
                        borderColor: hexToRgba(theme.leather.accent, 0.22),
                      },
                    ]}
                  >
                    <LightLeatherSurface theme={theme} radius={18} />
                    {(["expense", "income"] as CategoryDirection[]).map((dir) => {
                      const active = direction === dir;
                      const count = categories[dir].length;
                      return (
                        <Pressable
                          key={dir}
                          onPress={() => {
                            setDirection(dir);
                            setConfirmReset(false);
                            setErrorText(null);
                            listScrollY.setValue(0);
                          }}
                          style={[
                            styles.segmentTab,
                            active && {
                              backgroundColor: theme.leather.colors[1],
                              borderColor: theme.leather.edge,
                              borderWidth: 1,
                            },
                          ]}
                        >
                          {active ? (
                            <DarkLeatherSurface theme={theme} radius={14} />
                          ) : null}
                          <Icon
                            name={dir === "expense" ? "arrow-up" : "arrow-down"}
                            size={13}
                            color={
                              active
                                ? dir === "expense"
                                  ? "#fda4af"
                                  : "#6ee7b7"
                                : theme.muted
                            }
                            strokeWidth={2.5}
                          />
                          <Text
                            style={[
                              styles.segmentText,
                              { color: active ? "#f6f7fb" : theme.ink },
                            ]}
                          >
                            {dir === "expense" ? "Expense" : "Income"} ({count})
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.scrollStage}>
                <Animated.ScrollView
                  showsVerticalScrollIndicator={false}
                  scrollEventThrottle={16}
                  onScroll={Animated.event(
                    [{ nativeEvent: { contentOffset: { y: listScrollY } } }],
                    { useNativeDriver: true }
                  )}
                  contentContainerStyle={styles.listContent}
                >
                  {errorText ? (
                    <Text style={[styles.errorText, { marginBottom: 8 }]}>
                      {errorText}
                    </Text>
                  ) : null}
                  {currentList.map(([label, icon], idx) => (
                    <Pressable
                      key={`${direction}-${label}`}
                      onPress={() => openEdit(idx)}
                      style={({ pressed }) => [
                        styles.catRow,
                        {
                          backgroundColor: theme.page,
                          borderColor: hexToRgba(theme.leather.accent, 0.2),
                          opacity: pressed ? 0.8 : 1,
                        },
                      ]}
                    >
                      <LightLeatherSurface theme={theme} radius={16} />
                      <View
                        style={[
                          styles.catIconWrap,
                          { backgroundColor: hexToRgba(theme.leather.accent, 0.12) },
                        ]}
                      >
                        <Icon name={icon} size={16} color={theme.leather.accent} />
                      </View>
                      <Text style={[styles.catLabel, { color: theme.ink }]} numberOfLines={1}>
                        {label}
                      </Text>
                      <Icon name="edit" size={14} color={theme.muted} />
                    </Pressable>
                  ))}
                </Animated.ScrollView>
                <EdgeFade
                  position="top"
                  color={theme.card}
                  size={20}
                  opacity={listScrollY.interpolate({
                    inputRange: [0, 14],
                    outputRange: [0, 1],
                    extrapolate: "clamp",
                  })}
                />
                <EdgeFade position="bottom" color={theme.card} size={28} />
                </View>

                <View
                  style={[
                    styles.footer,
                    { paddingBottom: Math.max(insets.bottom, 14) + 6 },
                  ]}
                >
                  <ScalePressable
                    onPress={openAdd}
                    scaleTo={0.97}
                    style={[
                      styles.primaryBtn,
                      { borderColor: theme.leather.edge },
                      cardShadow(theme.dark),
                    ]}
                  >
                    <DarkLeatherSurface theme={theme} radius={18} />
                    <Icon name="plus" size={16} color="#f6f7fb" strokeWidth={2.6} />
                    <Text style={styles.primaryBtnText} numberOfLines={1}>
                      {direction === "expense" ? "Add expense category" : "Add income category"}
                    </Text>
                  </ScalePressable>
                </View>
              </>
            )}
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(9, 13, 22, 0.52)",
  },
  sheetOuter: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    flex: 1,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderWidth: 1,
    borderBottomWidth: 0,
    overflow: "hidden",
  },
  handleWrap: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 6,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 99,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 10,
    gap: 10,
  },
  circleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  headerSpacer: {
    width: 42,
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontFamily: "Poppins_700Bold",
    fontWeight: "700",
    fontSize: 19,
    lineHeight: 24,
    includeFontPadding: false,
  },
  resetPill: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 99,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  resetText: {
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
    fontSize: 12,
    lineHeight: 15,
    includeFontPadding: false,
    marginTop: 1,
  },
  segmentOuter: {
    paddingHorizontal: 18,
    paddingTop: 4,
    paddingBottom: 10,
  },
  segmentWrap: {
    flexDirection: "row",
    padding: 4,
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
    gap: 4,
  },
  segmentTab: {
    flex: 1,
    height: 38,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    overflow: "hidden",
  },
  segmentText: {
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
    fontSize: 12.5,
    lineHeight: 16,
    includeFontPadding: false,
    marginTop: 1,
  },
  scrollStage: {
    flex: 1,
    position: "relative",
  },
  listContent: {
    paddingHorizontal: 18,
    paddingBottom: 18,
    gap: 8,
  },
  catRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  catIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  catLabel: {
    flex: 1,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
    fontSize: 14,
    lineHeight: 18,
    includeFontPadding: false,
    marginTop: 1,
  },
  bodyContent: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 24,
    gap: 18,
  },
  fieldBlock: {
    gap: 8,
  },
  fieldLabel: {
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
    fontSize: 13,
    lineHeight: 17,
    includeFontPadding: false,
  },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 50,
  },
  previewIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  textInput: {
    flex: 1,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
    fontSize: 14.5,
    includeFontPadding: false,
    paddingVertical: 0,
  },
  helperText: {
    fontFamily: "Poppins_400Regular",
    fontWeight: "400",
    fontSize: 11.5,
    lineHeight: 16,
  },
  errorText: {
    fontFamily: "Poppins_500Medium",
    fontWeight: "500",
    fontSize: 12,
    color: "#dc2626",
  },
  iconGrid: {
    gap: 9,
  },
  iconRow: {
    flexDirection: "row",
    gap: 9,
  },
  iconTile: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  iconTilePad: {
    flex: 1,
    aspectRatio: 1,
  },
  footer: {
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  primaryBtn: {
    height: 52,
    paddingHorizontal: 18,
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryBtnText: {
    fontFamily: "Poppins_700Bold",
    fontWeight: "700",
    fontSize: 15,
    lineHeight: 19,
    includeFontPadding: false,
    marginTop: 1,
    color: "#f6f7fb",
  },
  deleteWarnCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
  },
  deleteWarnHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  deleteWarnIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "rgba(239, 68, 68, 0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  deleteWarnTitle: {
    fontFamily: "Poppins_700Bold",
    fontWeight: "700",
    fontSize: 15.5,
    lineHeight: 20,
    includeFontPadding: false,
  },
  deleteWarnSub: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 4,
  },
  reassignGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  reassignChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 13,
    borderWidth: 1,
  },
  reassignChipText: {
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
    fontSize: 12.5,
    includeFontPadding: false,
  },
  deleteFooterRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  cancelBtn: {
    height: 52,
    paddingHorizontal: 20,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: {
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600",
    fontSize: 14.5,
    includeFontPadding: false,
  },
  dangerBtn: {
    flex: 1,
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: "#dc2626",
    borderWidth: 1,
    borderColor: "#b91c1c",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  dangerBtnText: {
    fontFamily: "Poppins_700Bold",
    fontWeight: "700",
    fontSize: 14.5,
    includeFontPadding: false,
    color: "#ffffff",
  },
});
