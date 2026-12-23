import {
  Box,
  Column,
  LinearProgressIndicator,
  Spacer,
  Text,
} from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  fillMaxWidth,
  height,
  openURL,
  paddingAll,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

export type MonthlyPulseWidgetProps = {
  monthLabel: string;
  spentTodayText: string;
  monthNetText: string;
  monthNetColor: string;
  budgetTitle: string;
  budgetDetail: string;
  budgetRatio: number;
  budgetBarColor: string;
  bgColor: string;
  borderColor: string;
  threadColor: string;
  trackColor: string;
};

const DEFAULT_PROPS: MonthlyPulseWidgetProps = {
  monthLabel: 'This month',
  spentTodayText: '-₱0.00',
  monthNetText: '₱0.00',
  monthNetColor: '#f6f7f2',
  budgetTitle: 'Monthly budget',
  budgetDetail: 'Tap to set',
  budgetRatio: 0,
  budgetBarColor: '#6ee7b7',
  bgColor: '#152534',
  borderColor: '#2d4459',
  threadColor: '#a2b0bd',
  trackColor: '#243a4e',
};

function MonthlyPulseWidgetView(
  props: MonthlyPulseWidgetProps,
  _environment: WidgetEnvironment
) {
  'widget';
  const data = {
    monthLabel: props?.monthLabel ?? 'This month',
    spentTodayText: props?.spentTodayText ?? '-₱0.00',
    monthNetText: props?.monthNetText ?? '₱0.00',
    monthNetColor: props?.monthNetColor ?? '#f6f7f2',
    budgetTitle: props?.budgetTitle ?? 'Monthly budget',
    budgetDetail: props?.budgetDetail ?? 'Tap to set',
    budgetRatio: props?.budgetRatio ?? 0,
    budgetBarColor: props?.budgetBarColor ?? '#6ee7b7',
    bgColor: props?.bgColor ?? '#152534',
    borderColor: props?.borderColor ?? '#2d4459',
    threadColor: props?.threadColor ?? '#a2b0bd',
    trackColor: props?.trackColor ?? '#243a4e',
  };
  const clampedRatio = Math.max(0, Math.min(1, data.budgetRatio || 0));

  return (
    <Box
      modifiers={[
        fillMaxSize(),
        cornerRadius(24),
        background(data.borderColor),
        paddingAll(1.5),
      ]}
    >
      <Box
        modifiers={[
          fillMaxSize(),
          cornerRadius(22.5),
          background(data.bgColor),
          paddingAll(16),
          openURL('pitaka://home'),
        ]}
      >
        <Box contentAlignment="topStart" modifiers={[fillMaxSize()]}>
          <Box modifiers={[fillMaxWidth()]}>
            <Box contentAlignment="centerStart" modifiers={[fillMaxWidth()]}>
              <Text
                color={data.threadColor}
                style={{ fontSize: 10, fontWeight: '700' }}
              >
                PITAKA PULSE
              </Text>
            </Box>
            <Box contentAlignment="centerEnd" modifiers={[fillMaxWidth()]}>
              <Text
                color={data.threadColor}
                style={{ fontSize: 11, fontWeight: '600' }}
              >
                {data.monthLabel}
              </Text>
            </Box>
          </Box>
        </Box>

        <Box contentAlignment="centerStart" modifiers={[fillMaxSize()]}>
          <Box modifiers={[fillMaxWidth()]}>
            <Box contentAlignment="centerStart" modifiers={[fillMaxWidth()]}>
              <Column>
                <Text
                  color={data.threadColor}
                  style={{ fontSize: 11, fontWeight: '500' }}
                >
                  Spent today
                </Text>
                <Spacer modifiers={[height(2)]} />
                <Text
                  color="#f6f7f2"
                  maxLines={1}
                  style={{ fontSize: 20, fontWeight: '800' }}
                >
                  {data.spentTodayText}
                </Text>
              </Column>
            </Box>

            <Box contentAlignment="centerEnd" modifiers={[fillMaxWidth()]}>
              <Column horizontalAlignment="end">
                <Text
                  color={data.threadColor}
                  style={{ fontSize: 11, fontWeight: '500' }}
                >
                  {data.monthLabel} net
                </Text>
                <Spacer modifiers={[height(2)]} />
                <Text
                  color={data.monthNetColor}
                  maxLines={1}
                  style={{ fontSize: 20, fontWeight: '800' }}
                >
                  {data.monthNetText}
                </Text>
              </Column>
            </Box>
          </Box>
        </Box>

        <Box contentAlignment="bottomStart" modifiers={[fillMaxSize()]}>
          <Column modifiers={[fillMaxWidth(), openURL('pitaka://budget')]}>
            <Box modifiers={[fillMaxWidth()]}>
              <Box contentAlignment="centerStart" modifiers={[fillMaxWidth()]}>
                <Text
                  color={data.threadColor}
                  maxLines={1}
                  style={{ fontSize: 11, fontWeight: '600' }}
                >
                  {data.budgetTitle}
                </Text>
              </Box>
              <Box contentAlignment="centerEnd" modifiers={[fillMaxWidth()]}>
                <Text
                  color="#f6f7f2"
                  maxLines={1}
                  style={{ fontSize: 11, fontWeight: '700' }}
                >
                  {data.budgetDetail}
                </Text>
              </Box>
            </Box>

            <Spacer modifiers={[height(8)]} />

            <LinearProgressIndicator
              progress={clampedRatio}
              color={data.budgetBarColor}
              trackColor={data.trackColor}
              modifiers={[fillMaxWidth(), height(8), cornerRadius(99)]}
            />
          </Column>
        </Box>
      </Box>
    </Box>
  );
}

export const MonthlyPulseWidget = createWidget<MonthlyPulseWidgetProps>(
  'MonthlyPulseWidget',
  MonthlyPulseWidgetView,
  DEFAULT_PROPS
);
