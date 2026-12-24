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

export type MonthlyPulseCompactWidgetProps = {
  shortMonthLabel: string;
  spentTodayText: string;
  monthNetText: string;
  monthNetColor: string;
  budgetShortTitle: string;
  budgetShortDetail: string;
  budgetRatio: number;
  budgetBarColor: string;
  threadColor: string;
  trackColor: string;
  cardBgRes: string;
  isHidden?: boolean;
  appLocked?: boolean;
};

const DEFAULT_PROPS: MonthlyPulseCompactWidgetProps = {
  shortMonthLabel: 'Month',
  spentTodayText: '₱0.00',
  monthNetText: '₱0.00',
  monthNetColor: '#f6f7f2',
  budgetShortTitle: 'Budget',
  budgetShortDetail: 'Set ›',
  budgetRatio: 0,
  budgetBarColor: '#6ee7b7',
  threadColor: '#b7b9b6',
  trackColor: '#55595c',
  cardBgRes: 'widget_leather_sq_black',
  isHidden: false,
  appLocked: false,
};

function MonthlyPulseCompactWidgetView(
  props: MonthlyPulseCompactWidgetProps,
  _environment: WidgetEnvironment
) {
  'widget';
  const data = {
    shortMonthLabel: props?.shortMonthLabel ?? 'Month',
    spentTodayText: props?.spentTodayText ?? '₱0.00',
    monthNetText: props?.monthNetText ?? '₱0.00',
    monthNetColor: props?.monthNetColor ?? '#f6f7f2',
    budgetShortTitle: props?.budgetShortTitle ?? 'Budget',
    budgetShortDetail: props?.budgetShortDetail ?? 'Set ›',
    budgetRatio: props?.budgetRatio ?? 0,
    budgetBarColor: props?.budgetBarColor ?? '#6ee7b7',
    threadColor: props?.threadColor ?? '#b7b9b6',
    trackColor: props?.trackColor ?? '#55595c',
    cardBgRes: props?.cardBgRes ?? 'widget_leather_sq_black',
    isHidden: props?.isHidden ?? false,
    appLocked: props?.appLocked ?? false,
  };
  const masked = Boolean(data.appLocked || data.isHidden);
  const clampedRatio = masked ? 0 : Math.max(0, Math.min(1, data.budgetRatio || 0));
  const spentTodayDisplay = masked ? '••••' : data.spentTodayText;
  const monthNetDisplay = masked ? '••••' : data.monthNetText;
  const monthNetColorDisplay = masked ? '#f6f7f2' : data.monthNetColor;
  const budgetShortDetailDisplay = masked ? '••••' : data.budgetShortDetail;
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
        modifiers={[fillMaxSize(), padding(18, 18, 18, 18)]}
      >
        <Box modifiers={[fillMaxWidth()]}>
          <Box contentAlignment="centerStart" modifiers={[fillMaxWidth()]}>
            <Image
              source={{ uri: 'widget_pitaka_title' }}
              contentScale="fit"
              modifiers={[width(52), height(17)]}
            />
          </Box>
          <Box contentAlignment="centerEnd" modifiers={[fillMaxWidth()]}>
            <Row verticalAlignment="center">
              <Text
                color={data.threadColor}
                maxLines={1}
                style={{ fontSize: 10, fontWeight: '600' }}
              >
                {data.shortMonthLabel}
              </Text>
              <Spacer modifiers={[width(6)]} />
              <Box
                contentAlignment="center"
                modifiers={[
                  width(22),
                  height(22),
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
                  modifiers={[width(12), height(12)]}
                />
              </Box>
            </Row>
          </Box>
        </Box>
      </Box>

      <Box
        contentAlignment="center"
        modifiers={[fillMaxSize(), padding(18, 6, 18, 12)]}
      >
        <Column horizontalAlignment="center" modifiers={[fillMaxWidth()]}>
          <Text
            color={data.threadColor}
            maxLines={1}
            style={{ fontSize: 9.5, fontWeight: '600' }}
          >
            Spent today
          </Text>
          <Text
            color="#f6f7f2"
            maxLines={1}
            style={{ fontSize: 14, fontWeight: '800' }}
          >
            {spentTodayDisplay}
          </Text>

          <Spacer modifiers={[height(6)]} />
          <Box
            modifiers={[fillMaxWidth(), height(1), background('#ffffff24')]}
          />
          <Spacer modifiers={[height(6)]} />

          <Text
            color={data.threadColor}
            maxLines={1}
            style={{ fontSize: 9.5, fontWeight: '600' }}
          >
            {data.shortMonthLabel} net
          </Text>
          <Text
            color={monthNetColorDisplay}
            maxLines={1}
            style={{ fontSize: 14, fontWeight: '800' }}
          >
            {monthNetDisplay}
          </Text>
        </Column>
      </Box>

      <Box
        contentAlignment="bottomStart"
        modifiers={[fillMaxSize(), padding(18, 0, 18, 18)]}
      >
        <Column modifiers={[fillMaxWidth(), openURL('pitaka://budget')]}>
          <Box modifiers={[fillMaxWidth()]}>
            <Box contentAlignment="centerStart" modifiers={[fillMaxWidth()]}>
              <Text
                color="#f6f7f2"
                maxLines={1}
                style={{ fontSize: 10, fontWeight: '700' }}
              >
                {data.budgetShortTitle}
              </Text>
            </Box>
            <Box contentAlignment="centerEnd" modifiers={[fillMaxWidth()]}>
              <Row verticalAlignment="center">
                <Text
                  color={data.threadColor}
                  maxLines={1}
                  style={{ fontSize: 10, fontWeight: '600' }}
                >
                  {budgetShortDetailDisplay}
                </Text>
                <Spacer modifiers={[width(2)]} />
                <Image
                  source={{ uri: 'widget_icon_chevron_thread' }}
                  contentScale="fit"
                  modifiers={[width(9), height(9)]}
                />
              </Row>
            </Box>
          </Box>

          <Spacer modifiers={[height(5)]} />

          <LinearProgressIndicator
            progress={clampedRatio}
            color={data.budgetBarColor}
            trackColor={data.trackColor}
            modifiers={[fillMaxWidth(), height(5), cornerRadius(99)]}
          />
        </Column>
      </Box>
    </Box>
  );
}

export const MonthlyPulseCompactWidget =
  createWidget<MonthlyPulseCompactWidgetProps>(
    'MonthlyPulseCompactWidget',
    MonthlyPulseCompactWidgetView,
    DEFAULT_PROPS
  );
