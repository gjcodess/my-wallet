import { Box, Column, Spacer, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  fillMaxWidth,
  height,
  openURL,
  paddingAll,
  width,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

export type QuickLogWidgetProps = {
  balanceText: string;
  walletCountText: string;
  bgColor: string;
  borderColor: string;
  threadColor: string;
  accentColor: string;
  buttonLightBg: string;
  buttonLightInk: string;
};

const DEFAULT_PROPS: QuickLogWidgetProps = {
  balanceText: '₱0.00',
  walletCountText: 'Open Pitaka to sync',
  bgColor: '#152534',
  borderColor: '#2d4459',
  threadColor: '#a2b0bd',
  accentColor: '#365571',
  buttonLightBg: '#f6f4ee',
  buttonLightInk: '#121a2d',
};

function QuickLogWidgetView(
  props: QuickLogWidgetProps,
  _environment: WidgetEnvironment
) {
  'widget';
  const data = {
    balanceText: props?.balanceText ?? '₱0.00',
    walletCountText: props?.walletCountText ?? 'Open Pitaka to sync',
    bgColor: props?.bgColor ?? '#152534',
    borderColor: props?.borderColor ?? '#2d4459',
    threadColor: props?.threadColor ?? '#a2b0bd',
    accentColor: props?.accentColor ?? '#365571',
    buttonLightBg: props?.buttonLightBg ?? '#f6f4ee',
    buttonLightInk: props?.buttonLightInk ?? '#121a2d',
  };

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
          <Column modifiers={[fillMaxWidth()]}>
            <Box modifiers={[fillMaxWidth()]}>
              <Box contentAlignment="centerStart" modifiers={[fillMaxWidth()]}>
                <Text
                  color={data.threadColor}
                  style={{ fontSize: 10, fontWeight: '700' }}
                >
                  AVAILABLE FUNDS
                </Text>
              </Box>
              <Box contentAlignment="centerEnd" modifiers={[fillMaxWidth()]}>
                <Text
                  color={data.threadColor}
                  style={{ fontSize: 10, fontWeight: '700' }}
                >
                  PITAKA
                </Text>
              </Box>
            </Box>

            <Spacer modifiers={[height(6)]} />

            <Text
              color="#f6f7f2"
              maxLines={1}
              style={{ fontSize: 28, fontWeight: '800' }}
            >
              {data.balanceText}
            </Text>

            <Spacer modifiers={[height(2)]} />

            <Text
              color={data.threadColor}
              maxLines={1}
              style={{ fontSize: 12, fontWeight: '500' }}
            >
              {data.walletCountText}
            </Text>
          </Column>
        </Box>

        <Box contentAlignment="bottomStart" modifiers={[fillMaxSize()]}>
          <Box modifiers={[fillMaxWidth()]}>
            <Box contentAlignment="centerStart" modifiers={[fillMaxWidth()]}>
              <Box
                contentAlignment="center"
                modifiers={[
                  width(136),
                  height(44),
                  cornerRadius(14),
                  background(data.buttonLightBg),
                  openURL('pitaka://log'),
                ]}
              >
                <Text
                  color={data.buttonLightInk}
                  maxLines={1}
                  style={{ fontSize: 14, fontWeight: '700' }}
                >
                  + Log
                </Text>
              </Box>
            </Box>

            <Box contentAlignment="centerEnd" modifiers={[fillMaxWidth()]}>
              <Box
                modifiers={[
                  width(136),
                  height(44),
                  cornerRadius(14),
                  background(data.threadColor),
                  paddingAll(1),
                  openURL('pitaka://ai'),
                ]}
              >
                <Box
                  contentAlignment="center"
                  modifiers={[
                    fillMaxSize(),
                    cornerRadius(13),
                    background(data.borderColor),
                  ]}
                >
                  <Text
                    color="#f6f7f2"
                    maxLines={1}
                    style={{ fontSize: 14, fontWeight: '700' }}
                  >
                    ✦ AI
                  </Text>
                </Box>
              </Box>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

export const QuickLogWidget = createWidget<QuickLogWidgetProps>(
  'QuickLogWidget',
  QuickLogWidgetView,
  DEFAULT_PROPS
);
