import {
  Box,
  Column,
  Image,
  LinearProgressIndicator,
  Row,
  Spacer,
  Text,
} from '@expo/ui/jetpack-compose';
import {
  background,
  clickable,
  cornerRadius,
  fillMaxSize,
  fillMaxWidth,
  height,
  openURL,
  padding,
  width,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

export type MonthlyPulseWidgetProps = {
  monthLabel: string;
  spentTodayText: string;
  monthNetText: string;
  monthNetColor: string;
  savedText: string;
  savedColor: string;
  budgetTitle: string;
  budgetDetail: string;
  budgetRatio: number;
  budgetBarColor: string;
  bgColor: string;
  borderColor: string;
  threadColor: string;
  trackColor: string;
  cardBgRes: string;
  isHidden?: boolean;
  appLocked?: boolean;
};

const DEFAULT_PROPS: MonthlyPulseWidgetProps = {
  monthLabel: 'This month',
  spentTodayText: '₱0.00',
  monthNetText: '₱0.00',
  monthNetColor: '#f6f7f2',
  savedText: '—',
  savedColor: '#b7b9b6',
  budgetTitle: 'Monthly budget',
  budgetDetail: 'Tap to set ›',
  budgetRatio: 0,
  budgetBarColor: '#6ee7b7',
  bgColor: '#292b2c',
  borderColor: '#121414',
  threadColor: '#b7b9b6',
  trackColor: '#55595c',
  cardBgRes: 'widget_leather_black',
  isHidden: false,
  appLocked: false,
};

function MonthlyPulseWidgetView(
  props: MonthlyPulseWidgetProps,
  _environment: WidgetEnvironment
) {
  'widget';
  const data = {
    monthLabel: props?.monthLabel ?? 'This month',
    spentTodayText: props?.spentTodayText ?? '₱0.00',
    monthNetText: props?.monthNetText ?? '₱0.00',
    monthNetColor: props?.monthNetColor ?? '#f6f7f2',
    savedText: props?.savedText ?? '—',
    savedColor: props?.savedColor ?? '#b7b9b6',
    budgetTitle: props?.budgetTitle ?? 'Monthly budget',
    budgetDetail: props?.budgetDetail ?? 'Tap to set ›',
    budgetRatio: props?.budgetRatio ?? 0,
    budgetBarColor: props?.budgetBarColor ?? '#6ee7b7',
    bgColor: props?.bgColor ?? '#292b2c',
    borderColor: props?.borderColor ?? '#121414',
    threadColor: props?.threadColor ?? '#b7b9b6',
    trackColor: props?.trackColor ?? '#55595c',
    cardBgRes: props?.cardBgRes ?? 'widget_leather_black',
    isHidden: props?.isHidden ?? false,
    appLocked: props?.appLocked ?? false,
  };
  const masked = Boolean(data.appLocked || data.isHidden);
  const clampedRatio = masked ? 0 : Math.max(0, Math.min(1, data.budgetRatio || 0));
  const spentTodayDisplay = masked ? '••••' : data.spentTodayText;
  const monthNetDisplay = masked ? '••••' : data.monthNetText;
  const monthNetColorDisplay = masked ? '#f6f7f2' : data.monthNetColor;
  const savedDisplay = masked ? '••••' : data.savedText;
  const savedColorDisplay = masked ? data.threadColor : data.savedColor;
  const budgetDetailDisplay = masked ? '••••' : data.budgetDetail;
  const eyeIcon = masked ? 'widget_icon_eye_off' : 'widget_icon_eye';

  return (
    <Box
      modifiers={[
        fillMaxSize(),
        cornerRadius(24),
        openURL('pitaka://home'),
      ]}
    >
      <Image
        source={{ uri: data.cardBgRes }}
        contentScale="fillBounds"
        modifiers={[fillMaxSize(), cornerRadius(24)]}
      />

      <Box
        contentAlignment="topStart"
        modifiers={[fillMaxSize(), padding(20, 20, 20, 20)]}
      >
        <Box modifiers={[fillMaxWidth()]}>
          <Box contentAlignment="centerStart" modifiers={[fillMaxWidth()]}>
            <Image
              source={{ uri: 'widget_pitaka_title' }}
              contentScale="fit"
              modifiers={[width(66), height(22)]}
            />
          </Box>
          <Box contentAlignment="centerEnd" modifiers={[fillMaxWidth()]}>
            <Row verticalAlignment="center">
              <Text
                color={data.threadColor}
                style={{ fontSize: 11, fontWeight: '600' }}
              >
                {data.monthLabel}
              </Text>
              <Spacer modifiers={[width(8)]} />
              <Box
                contentAlignment="center"
                modifiers={[
                  width(24),
                  height(24),
                  cornerRadius(99),
                  background('#ffffff1f'),
                  clickable(
                    (() => {
                      if (data.appLocked) return {};
                      return { isHidden: !data.isHidden };
                    }) as unknown as () => void
                  ),
                ]}
              >
                <Image
                  source={{ uri: eyeIcon }}
                  contentScale="fit"
                  modifiers={[width(13), height(13)]}
                />
              </Box>
            </Row>
          </Box>
        </Box>
      </Box>

      <Box
        contentAlignment="center"
        modifiers={[fillMaxSize(), padding(16, 0, 16, 6)]}
      >
        <Row verticalAlignment="center" modifiers={[fillMaxWidth()]}>
          <Box contentAlignment="center" modifiers={[width(106)]}>
            <Column horizontalAlignment="center">
              <Text
                color={data.threadColor}
                maxLines={1}
                style={{ fontSize: 10, fontWeight: '600' }}
              >
                Spent today
              </Text>
              <Spacer modifiers={[height(3)]} />
              <Text
                color="#f6f7f2"
                maxLines={1}
                style={{ fontSize: 15, fontWeight: '800' }}
              >
                {spentTodayDisplay}
              </Text>
            </Column>
          </Box>

          <Box
            modifiers={[width(1), height(32), background('#ffffff2b')]}
          />

          <Box contentAlignment="center" modifiers={[width(114)]}>
            <Column horizontalAlignment="center">
              <Text
                color={data.threadColor}
                maxLines={1}
                style={{ fontSize: 10, fontWeight: '600' }}
              >
                {data.monthLabel} net
              </Text>
              <Spacer modifiers={[height(3)]} />
              <Text
                color={monthNetColorDisplay}
                maxLines={1}
                style={{ fontSize: 15, fontWeight: '800' }}
              >
                {monthNetDisplay}
              </Text>
            </Column>
          </Box>

          <Box
            modifiers={[width(1), height(32), background('#ffffff2b')]}
          />

          <Box contentAlignment="center" modifiers={[width(68)]}>
            <Column horizontalAlignment="center">
              <Text
                color={data.threadColor}
                maxLines={1}
                style={{ fontSize: 10, fontWeight: '600' }}
              >
                Saved
              </Text>
              <Spacer modifiers={[height(3)]} />
              <Text
                color={savedColorDisplay}
                maxLines={1}
                style={{ fontSize: 15, fontWeight: '800' }}
              >
                {savedDisplay}
              </Text>
            </Column>
          </Box>
        </Row>
      </Box>

      <Box
        contentAlignment="bottomStart"
        modifiers={[fillMaxSize(), padding(20, 0, 20, 20)]}
      >
        <Column modifiers={[fillMaxWidth(), openURL('pitaka://budget')]}>
          <Box
            modifiers={[fillMaxWidth(), height(1), background('#ffffff24')]}
          />
          <Spacer modifiers={[height(10)]} />
          <Box modifiers={[fillMaxWidth()]}>
            <Box contentAlignment="centerStart" modifiers={[fillMaxWidth()]}>
              <Text
                color="#f6f7f2"
                maxLines={1}
                style={{ fontSize: 12, fontWeight: '700' }}
              >
                {data.budgetTitle}
              </Text>
            </Box>
            <Box contentAlignment="centerEnd" modifiers={[fillMaxWidth()]}>
              <Row verticalAlignment="center">
                <Text
                  color={data.threadColor}
                  maxLines={1}
                  style={{ fontSize: 11, fontWeight: '600' }}
                >
                  {budgetDetailDisplay}
                </Text>
                <Spacer modifiers={[width(3)]} />
                <Image
                  source={{ uri: 'widget_icon_chevron_thread' }}
                  contentScale="fit"
                  modifiers={[width(10), height(10)]}
                />
              </Row>
            </Box>
          </Box>

          <Spacer modifiers={[height(7)]} />

          <LinearProgressIndicator
            progress={clampedRatio}
            color={data.budgetBarColor}
            trackColor={data.trackColor}
            modifiers={[fillMaxWidth(), height(6), cornerRadius(99)]}
          />
        </Column>
      </Box>
    </Box>
  );
}

export const MonthlyPulseWidget = createWidget<MonthlyPulseWidgetProps>(
  'MonthlyPulseWidget',
  MonthlyPulseWidgetView,
  DEFAULT_PROPS
);
