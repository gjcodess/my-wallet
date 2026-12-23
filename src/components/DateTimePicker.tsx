import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Icon } from "./Icon";
import {
  cardShadow,
  DarkLeatherSurface,
  hexToRgba,
  LightLeatherSurface,
  softShadow,
  type ThemeColors,
} from "./SharedUI";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function formatShortTime(date: Date): string {
  const h24 = date.getHours();
  const m = date.getMinutes();
  const suffix = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 || 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function formatActivityDateLabel(date: Date): string {
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const timeStr = formatShortTime(date);

  if (isSameDay(date, now)) return `Today · ${timeStr}`;
  if (isSameDay(date, yesterday)) return `Yesterday · ${timeStr}`;
  if (isSameDay(date, tomorrow)) return `Tomorrow · ${timeStr}`;

  const datePart = date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(date.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}),
  });
  return `${datePart} · ${timeStr}`;
}

export function formatPickerHeader(date: Date): string {
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const timeStr = formatShortTime(date);

  if (isSameDay(date, now)) return `Today · ${timeStr}`;
  if (isSameDay(date, yesterday)) return `Yesterday · ${timeStr}`;
  if (isSameDay(date, tomorrow)) return `Tomorrow · ${timeStr}`;

  const dayStr = date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return `${dayStr} · ${timeStr}`;
}

export const DateTimePickerPanel = React.memo(function DateTimePickerPanel({
  value,
  onChange,
  theme,
}: {
  value: Date;
  onChange: (next: Date) => void;
  theme: ThemeColors;
}) {
  const [viewMonth, setViewMonth] = useState(() => ({
    year: value.getFullYear(),
    month: value.getMonth(),
  }));

  const today = useMemo(() => new Date(), []);

  const cells = useMemo(() => {
    const first = new Date(viewMonth.year, viewMonth.month, 1);
    const startWeekday = first.getDay();
    const daysInMonth = new Date(
      viewMonth.year,
      viewMonth.month + 1,
      0
    ).getDate();
    const out: (number | null)[] = [];
    for (let i = 0; i < startWeekday; i++) out.push(null);
    for (let d = 1; d <= daysInMonth; d++) out.push(d);
    while (out.length % 7 !== 0) out.push(null);
    return out;
  }, [viewMonth.year, viewMonth.month]);

  const rows = useMemo(() => {
    const out: (number | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      out.push(cells.slice(i, i + 7));
    }
    return out;
  }, [cells]);

  const selectDay = (day: number) => {
    const next = new Date(value);
    next.setFullYear(viewMonth.year, viewMonth.month, day);
    onChange(next);
  };

  const stepMonth = (delta: number) => {
    setViewMonth((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  const h24 = value.getHours();
  const isPM = h24 >= 12;
  const h12 = h24 % 12 || 12;
  const minute = value.getMinutes();

  const adjustHour = (delta: number) => {
    const next = new Date(value);
    next.setHours((next.getHours() + delta + 24) % 24);
    onChange(next);
  };

  const adjustMinute = (delta: number) => {
    const next = new Date(value);
    const total = (next.getMinutes() + delta + 60) % 60;
    next.setMinutes(total);
    onChange(next);
  };

  const setMeridiem = (pm: boolean) => {
    if (pm === isPM) return;
    const next = new Date(value);
    next.setHours(pm ? h24 + 12 : h24 - 12);
    onChange(next);
  };

  return (
    <View style={{ gap: 12 }}>
      {/* Selected Date & Time Readout */}
      <View
        style={[
          styles.summaryRow,
          {
            overflow: "hidden",
            backgroundColor: theme.leather.colors[1],
            borderColor: theme.leather.edge,
          },
          cardShadow(theme.dark),
        ]}
      >
        <DarkLeatherSurface theme={theme} radius={18} />
        <View
          style={[
            styles.iconBadge,
            { backgroundColor: "rgba(255,255,255,0.14)" },
          ]}
        >
          <Icon name="calendar" size={16} color="#ffffff" />
        </View>
        <View style={styles.summaryText}>
          <Text style={[styles.label, { color: "rgba(255,255,255,0.72)" }]}>
            Selected date & time
          </Text>
          <Text
            style={[styles.valueText, { color: "#ffffff" }]}
            numberOfLines={1}
          >
            {formatPickerHeader(value)}
          </Text>
        </View>
      </View>

      {/* Always-open Calendar + Time Card */}
      <View
        style={[
          styles.panel,
          {
            overflow: "hidden",
            backgroundColor: theme.card,
            borderColor: hexToRgba(theme.leather.accent, 0.24),
          },
          cardShadow(theme.dark),
        ]}
      >
        <LightLeatherSurface theme={theme} radius={20} />

        <View style={styles.monthHeader}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Previous month"
            hitSlop={8}
            onPress={() => stepMonth(-1)}
            style={[
              styles.monthArrow,
              { borderColor: hexToRgba(theme.leather.accent, 0.2) },
            ]}
          >
            <Icon name="back" size={14} color={theme.ink} />
          </Pressable>
          <Text style={[styles.monthTitle, { color: theme.ink }]}>
            {MONTHS[viewMonth.month]} {viewMonth.year}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Next month"
            hitSlop={8}
            onPress={() => stepMonth(1)}
            style={[
              styles.monthArrow,
              { borderColor: hexToRgba(theme.leather.accent, 0.2) },
            ]}
          >
            <Icon name="chevron" size={14} color={theme.ink} />
          </Pressable>
        </View>

        <View style={styles.weekRow}>
          {WEEKDAYS.map((wd) => (
            <Text key={wd} style={[styles.weekdayText, { color: theme.muted }]}>
              {wd}
            </Text>
          ))}
        </View>

        <View style={styles.calGrid}>
          {rows.map((row, rIdx) => (
            <View key={rIdx} style={styles.calRow}>
              {row.map((day, cIdx) => {
                if (day === null) {
                  return <View key={cIdx} style={styles.dayCell} />;
                }
                const cellDate = new Date(viewMonth.year, viewMonth.month, day);
                const selected = isSameDay(cellDate, value);
                const isToday = isSameDay(cellDate, today);
                return (
                  <Pressable
                    key={cIdx}
                    onPress={() => selectDay(day)}
                    style={[
                      styles.dayCell,
                      {
                        overflow: "hidden",
                        backgroundColor: selected
                          ? theme.leather.edge
                          : "transparent",
                        borderColor:
                          isToday && !selected
                            ? hexToRgba(theme.leather.accent, 0.5)
                            : "transparent",
                        borderWidth: isToday && !selected ? 1 : 0,
                      },
                    ]}
                  >
                    {selected ? (
                      <DarkLeatherSurface theme={theme} radius={11} />
                    ) : null}
                    <Text
                      style={[
                        styles.dayText,
                        {
                          color: selected
                            ? "#ffffff"
                            : isToday
                              ? theme.leather.accent
                              : theme.ink,
                          fontFamily:
                            selected || isToday
                              ? "Poppins_700Bold"
                              : "Poppins_500Medium",
                        },
                      ]}
                    >
                      {day}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>

        <View
          style={[
            styles.divider,
            { backgroundColor: hexToRgba(theme.leather.accent, 0.14) },
          ]}
        />

        <View style={styles.timeRow}>
          <Text style={[styles.timeSectionLabel, { color: theme.muted }]}>
            Time
          </Text>
          <View style={styles.timeControls}>
            <View
              style={[
                styles.stepperBox,
                {
                  backgroundColor: theme.page,
                  borderColor: hexToRgba(theme.leather.accent, 0.2),
                },
              ]}
            >
              <Pressable
                accessibilityLabel="Decrease hour"
                hitSlop={6}
                onPress={() => adjustHour(-1)}
                style={styles.stepBtn}
              >
                <Text style={[styles.stepBtnText, { color: theme.ink }]}>
                  −
                </Text>
              </Pressable>
              <Text style={[styles.timeValue, { color: theme.ink }]}>
                {String(h12).padStart(2, "0")}
              </Text>
              <Pressable
                accessibilityLabel="Increase hour"
                hitSlop={6}
                onPress={() => adjustHour(1)}
                style={styles.stepBtn}
              >
                <Text style={[styles.stepBtnText, { color: theme.ink }]}>
                  +
                </Text>
              </Pressable>
            </View>

            <Text style={[styles.colon, { color: theme.ink }]}>:</Text>

            <View
              style={[
                styles.stepperBox,
                {
                  backgroundColor: theme.page,
                  borderColor: hexToRgba(theme.leather.accent, 0.2),
                },
              ]}
            >
              <Pressable
                accessibilityLabel="Decrease minute"
                hitSlop={6}
                onPress={() => adjustMinute(-1)}
                style={styles.stepBtn}
              >
                <Text style={[styles.stepBtnText, { color: theme.ink }]}>
                  −
                </Text>
              </Pressable>
              <Text style={[styles.timeValue, { color: theme.ink }]}>
                {String(minute).padStart(2, "0")}
              </Text>
              <Pressable
                accessibilityLabel="Increase minute"
                hitSlop={6}
                onPress={() => adjustMinute(1)}
                style={styles.stepBtn}
              >
                <Text style={[styles.stepBtnText, { color: theme.ink }]}>
                  +
                </Text>
              </Pressable>
            </View>

            <View
              style={[
                styles.ampmTrack,
                {
                  backgroundColor: theme.page,
                  borderColor: hexToRgba(theme.leather.accent, 0.2),
                },
              ]}
            >
              {(["AM", "PM"] as const).map((period) => {
                const active = (period === "PM") === isPM;
                return (
                  <Pressable
                    key={period}
                    onPress={() => setMeridiem(period === "PM")}
                    style={[
                      styles.ampmBtn,
                      {
                        overflow: "hidden",
                        backgroundColor: active
                          ? theme.leather.edge
                          : "transparent",
                      },
                    ]}
                  >
                    {active ? (
                      <DarkLeatherSurface theme={theme} radius={9} />
                    ) : null}
                    <Text
                      style={[
                        styles.ampmText,
                        { color: active ? "#ffffff" : theme.ink },
                      ]}
                    >
                      {period}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </View>
    </View>
  );
});

export const DateTimePickerField = React.memo(function DateTimePickerField({
  label = "Date & time",
  value,
  onChange,
  theme,
}: {
  label?: string;
  value: Date;
  onChange: (next: Date) => void;
  theme: ThemeColors;
}) {
  const [expanded, setExpanded] = useState(false);
  const [viewMonth, setViewMonth] = useState(() => ({
    year: value.getFullYear(),
    month: value.getMonth(),
  }));

  const today = useMemo(() => new Date(), []);

  const cells = useMemo(() => {
    const first = new Date(viewMonth.year, viewMonth.month, 1);
    const startWeekday = first.getDay();
    const daysInMonth = new Date(
      viewMonth.year,
      viewMonth.month + 1,
      0
    ).getDate();
    const out: (number | null)[] = [];
    for (let i = 0; i < startWeekday; i++) out.push(null);
    for (let d = 1; d <= daysInMonth; d++) out.push(d);
    while (out.length % 7 !== 0) out.push(null);
    return out;
  }, [viewMonth.year, viewMonth.month]);

  const rows = useMemo(() => {
    const out: (number | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      out.push(cells.slice(i, i + 7));
    }
    return out;
  }, [cells]);

  const toggleOpen = () => {
    if (!expanded) {
      setViewMonth({ year: value.getFullYear(), month: value.getMonth() });
    }
    setExpanded((prev) => !prev);
  };

  const selectDay = (day: number) => {
    const next = new Date(value);
    next.setFullYear(viewMonth.year, viewMonth.month, day);
    onChange(next);
  };

  const stepMonth = (delta: number) => {
    setViewMonth((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  const h24 = value.getHours();
  const isPM = h24 >= 12;
  const h12 = h24 % 12 || 12;
  const minute = value.getMinutes();

  const adjustHour = (delta: number) => {
    const next = new Date(value);
    next.setHours((next.getHours() + delta + 24) % 24);
    onChange(next);
  };

  const adjustMinute = (delta: number) => {
    const next = new Date(value);
    const total = (next.getMinutes() + delta + 60) % 60;
    next.setMinutes(total);
    onChange(next);
  };

  const setMeridiem = (pm: boolean) => {
    if (pm === isPM) return;
    const next = new Date(value);
    next.setHours(pm ? h24 + 12 : h24 - 12);
    onChange(next);
  };

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${formatPickerHeader(value)}`}
        onPress={toggleOpen}
        style={({ pressed }) => [
          styles.summaryRow,
          {
            overflow: "hidden",
            backgroundColor: theme.card,
            borderColor: hexToRgba(theme.leather.accent, 0.24),
            transform: [{ scale: pressed ? 0.99 : 1 }],
          },
          softShadow(theme.dark),
        ]}
      >
        <LightLeatherSurface theme={theme} radius={18} />
        <View
          style={[
            styles.iconBadge,
            { backgroundColor: hexToRgba(theme.leather.accent, 0.12) },
          ]}
        >
          <Icon name="calendar" size={16} color={theme.leather.accent} />
        </View>
        <View style={styles.summaryText}>
          <Text style={[styles.label, { color: theme.muted }]}>{label}</Text>
          <Text
            style={[styles.valueText, { color: theme.ink }]}
            numberOfLines={1}
          >
            {formatPickerHeader(value)}
          </Text>
        </View>
        <View
          style={[
            styles.togglePill,
            {
              overflow: "hidden",
              borderColor: expanded
                ? theme.leather.edge
                : hexToRgba(theme.leather.accent, 0.24),
              backgroundColor: expanded ? theme.leather.edge : theme.page,
            },
          ]}
        >
          {expanded ? <DarkLeatherSurface theme={theme} radius={12} /> : null}
          <Text
            style={[
              styles.togglePillText,
              { color: expanded ? "#ffffff" : theme.leather.accent },
            ]}
          >
            {expanded ? "Done" : "Change"}
          </Text>
        </View>
      </Pressable>

      {expanded ? (
        <View
          style={[
            styles.panel,
            {
              overflow: "hidden",
              backgroundColor: theme.card,
              borderColor: hexToRgba(theme.leather.accent, 0.24),
            },
            cardShadow(theme.dark),
          ]}
        >
          <LightLeatherSurface theme={theme} radius={20} />

          {/* Month Header */}
          <View style={styles.monthHeader}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous month"
              hitSlop={8}
              onPress={() => stepMonth(-1)}
              style={[
                styles.monthArrow,
                { borderColor: hexToRgba(theme.leather.accent, 0.2) },
              ]}
            >
              <Icon name="back" size={14} color={theme.ink} />
            </Pressable>
            <Text style={[styles.monthTitle, { color: theme.ink }]}>
              {MONTHS[viewMonth.month]} {viewMonth.year}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next month"
              hitSlop={8}
              onPress={() => stepMonth(1)}
              style={[
                styles.monthArrow,
                { borderColor: hexToRgba(theme.leather.accent, 0.2) },
              ]}
            >
              <Icon name="chevron" size={14} color={theme.ink} />
            </Pressable>
          </View>

          {/* Weekday Labels */}
          <View style={styles.weekRow}>
            {WEEKDAYS.map((wd) => (
              <Text
                key={wd}
                style={[styles.weekdayText, { color: theme.muted }]}
              >
                {wd}
              </Text>
            ))}
          </View>

          {/* Calendar Grid */}
          <View style={styles.calGrid}>
            {rows.map((row, rIdx) => (
              <View key={rIdx} style={styles.calRow}>
                {row.map((day, cIdx) => {
                  if (day === null) {
                    return <View key={cIdx} style={styles.dayCell} />;
                  }
                  const cellDate = new Date(
                    viewMonth.year,
                    viewMonth.month,
                    day
                  );
                  const selected = isSameDay(cellDate, value);
                  const isToday = isSameDay(cellDate, today);
                  return (
                    <Pressable
                      key={cIdx}
                      onPress={() => selectDay(day)}
                      style={[
                        styles.dayCell,
                        {
                          overflow: "hidden",
                          backgroundColor: selected
                            ? theme.leather.edge
                            : "transparent",
                          borderColor: isToday && !selected
                            ? hexToRgba(theme.leather.accent, 0.5)
                            : "transparent",
                          borderWidth: isToday && !selected ? 1 : 0,
                        },
                      ]}
                    >
                      {selected ? (
                        <DarkLeatherSurface theme={theme} radius={11} />
                      ) : null}
                      <Text
                        style={[
                          styles.dayText,
                          {
                            color: selected
                              ? "#ffffff"
                              : isToday
                                ? theme.leather.accent
                                : theme.ink,
                            fontFamily:
                              selected || isToday
                                ? "Poppins_700Bold"
                                : "Poppins_500Medium",
                          },
                        ]}
                      >
                        {day}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>

          {/* Divider */}
          <View
            style={[
              styles.divider,
              { backgroundColor: hexToRgba(theme.leather.accent, 0.14) },
            ]}
          />

          {/* Time Picker */}
          <View style={styles.timeRow}>
            <Text style={[styles.timeSectionLabel, { color: theme.muted }]}>
              Time
            </Text>
            <View style={styles.timeControls}>
              {/* Hour stepper */}
              <View
                style={[
                  styles.stepperBox,
                  {
                    backgroundColor: theme.page,
                    borderColor: hexToRgba(theme.leather.accent, 0.2),
                  },
                ]}
              >
                <Pressable
                  accessibilityLabel="Decrease hour"
                  hitSlop={6}
                  onPress={() => adjustHour(-1)}
                  style={styles.stepBtn}
                >
                  <Text style={[styles.stepBtnText, { color: theme.ink }]}>
                    −
                  </Text>
                </Pressable>
                <Text style={[styles.timeValue, { color: theme.ink }]}>
                  {String(h12).padStart(2, "0")}
                </Text>
                <Pressable
                  accessibilityLabel="Increase hour"
                  hitSlop={6}
                  onPress={() => adjustHour(1)}
                  style={styles.stepBtn}
                >
                  <Text style={[styles.stepBtnText, { color: theme.ink }]}>
                    +
                  </Text>
                </Pressable>
              </View>

              <Text style={[styles.colon, { color: theme.ink }]}>:</Text>

              {/* Minute stepper */}
              <View
                style={[
                  styles.stepperBox,
                  {
                    backgroundColor: theme.page,
                    borderColor: hexToRgba(theme.leather.accent, 0.2),
                  },
                ]}
              >
                <Pressable
                  accessibilityLabel="Decrease minute"
                  hitSlop={6}
                  onPress={() => adjustMinute(-1)}
                  style={styles.stepBtn}
                >
                  <Text style={[styles.stepBtnText, { color: theme.ink }]}>
                    −
                  </Text>
                </Pressable>
                <Text style={[styles.timeValue, { color: theme.ink }]}>
                  {String(minute).padStart(2, "0")}
                </Text>
                <Pressable
                  accessibilityLabel="Increase minute"
                  hitSlop={6}
                  onPress={() => adjustMinute(1)}
                  style={styles.stepBtn}
                >
                  <Text style={[styles.stepBtnText, { color: theme.ink }]}>
                    +
                  </Text>
                </Pressable>
              </View>

              {/* AM / PM toggle */}
              <View
                style={[
                  styles.ampmTrack,
                  {
                    backgroundColor: theme.page,
                    borderColor: hexToRgba(theme.leather.accent, 0.2),
                  },
                ]}
              >
                {(["AM", "PM"] as const).map((period) => {
                  const active = (period === "PM") === isPM;
                  return (
                    <Pressable
                      key={period}
                      onPress={() => setMeridiem(period === "PM")}
                      style={[
                        styles.ampmBtn,
                        {
                          overflow: "hidden",
                          backgroundColor: active
                            ? theme.leather.edge
                            : "transparent",
                        },
                      ]}
                    >
                      {active ? (
                        <DarkLeatherSurface theme={theme} radius={9} />
                      ) : null}
                      <Text
                        style={[
                          styles.ampmText,
                          { color: active ? "#ffffff" : theme.ink },
                        ]}
                      >
                        {period}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    marginTop: 12,
    marginBottom: 4,
    gap: 10,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryText: {
    flex: 1,
    gap: 1,
  },
  label: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 11,
    includeFontPadding: false,
  },
  valueText: {
    fontFamily: "Poppins_700Bold",
    fontSize: 13.5,
    includeFontPadding: false,
  },
  togglePill: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  togglePillText: {
    fontFamily: "Poppins_700Bold",
    fontSize: 11.5,
    includeFontPadding: false,
  },
  panel: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  monthHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 2,
  },
  monthArrow: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  monthTitle: {
    fontFamily: "Poppins_700Bold",
    fontSize: 14,
    includeFontPadding: false,
  },
  weekRow: {
    flexDirection: "row",
    marginTop: 2,
  },
  weekdayText: {
    flex: 1,
    textAlign: "center",
    fontFamily: "Poppins_600SemiBold",
    fontSize: 11,
    includeFontPadding: false,
  },
  calGrid: {
    gap: 4,
  },
  calRow: {
    flexDirection: "row",
    gap: 4,
  },
  dayCell: {
    flex: 1,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  dayText: {
    fontSize: 12.5,
    includeFontPadding: false,
  },
  divider: {
    height: 1,
    marginVertical: 2,
  },
  timeRow: {
    gap: 8,
  },
  timeSectionLabel: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 11.5,
    includeFontPadding: false,
  },
  timeControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stepperBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 12,
    borderWidth: 1,
    height: 40,
    paddingHorizontal: 6,
  },
  stepBtn: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  stepBtnText: {
    fontFamily: "Poppins_700Bold",
    fontSize: 16,
    includeFontPadding: false,
  },
  timeValue: {
    fontFamily: "Poppins_700Bold",
    fontSize: 14,
    includeFontPadding: false,
  },
  colon: {
    fontFamily: "Poppins_800ExtraBold",
    fontSize: 16,
    includeFontPadding: false,
  },
  ampmTrack: {
    flexDirection: "row",
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
    height: 40,
    gap: 2,
  },
  ampmBtn: {
    borderRadius: 9,
    paddingHorizontal: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  ampmText: {
    fontFamily: "Poppins_700Bold",
    fontSize: 11.5,
    includeFontPadding: false,
  },
});
