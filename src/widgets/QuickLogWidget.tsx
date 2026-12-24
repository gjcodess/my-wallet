import { Box, Column, Image, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import {
  cornerRadius,
  fillMaxSize,
  fillMaxWidth,
  height,
  openURL,
  padding,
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
  cardBgRes: string;
  pillDarkRes: string;
  pillLightRes: string;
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
  cardBgRes: 'widget_leather_navy',
  pillDarkRes: 'widget_pill_navy',
  pillLightRes: 'widget_pill_light',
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
    cardBgRes: props?.cardBgRes ?? 'widget_leather_navy',
    pillDarkRes: props?.pillDarkRes ?? 'widget_pill_navy',
    pillLightRes: props?.pillLightRes ?? 'widget_pill_light',
  };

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
        contentAlignment="topCenter"
        modifiers={[fillMaxSize(), padding(20, 20, 20, 20)]}
      >
        <Column horizontalAlignment="center" modifiers={[fillMaxWidth()]}>
          <Box modifiers={[fillMaxWidth()]}>
            <Box contentAlignment="centerStart" modifiers={[fillMaxWidth()]}>
              <Image
                source={{ uri: 'widget_pitaka_title' }}
                contentScale="fit"
                modifiers={[width(66), height(22)]}
              />
            </Box>
            <Box contentAlignment="centerEnd" modifiers={[fillMaxWidth()]}>
              <Text
                color={data.threadColor}
                style={{ fontSize: 10, fontWeight: '700' }}
              >
                AVAILABLE FUNDS
              </Text>
            </Box>
          </Box>

          <Spacer modifiers={[height(10)]} />

          <Text
            color="#f6f7f2"
            maxLines={1}
            style={{ fontSize: 31, fontWeight: '800', textAlign: 'center' }}
          >
            {data.balanceText}
          </Text>

          <Spacer modifiers={[height(2)]} />

          <Text
            color={data.threadColor}
            maxLines={1}
            style={{ fontSize: 12, fontWeight: '500', textAlign: 'center' }}
          >
            {data.walletCountText}
          </Text>
        </Column>
      </Box>

      <Box
        contentAlignment="bottomCenter"
        modifiers={[fillMaxSize(), padding(20, 0, 20, 20)]}
      >
        <Box modifiers={[fillMaxWidth()]}>
          <Box contentAlignment="centerStart" modifiers={[fillMaxWidth()]}>
            <Box
              contentAlignment="center"
              modifiers={[
                width(142),
                height(42),
                cornerRadius(13),
                openURL('pitaka://log'),
              ]}
            >
              <Image
                source={{ uri: data.pillLightRes }}
                contentScale="fillBounds"
                modifiers={[fillMaxSize(), cornerRadius(13)]}
              />
              <Row verticalAlignment="center">
                <Image
                  source={{ uri: 'widget_icon_plus_dark' }}
                  contentScale="fit"
                  modifiers={[width(14), height(14)]}
                />
                <Spacer modifiers={[width(6)]} />
                <Text
                  color={data.buttonLightInk}
                  maxLines={1}
                  style={{ fontSize: 13.5, fontWeight: '700' }}
                >
                  Log
                </Text>
              </Row>
            </Box>
          </Box>

          <Box contentAlignment="centerEnd" modifiers={[fillMaxWidth()]}>
            <Box
              contentAlignment="center"
              modifiers={[
                width(142),
                height(42),
                cornerRadius(13),
                openURL('pitaka-ai://quick'),
              ]}
            >
              <Image
                source={{ uri: data.pillDarkRes }}
                contentScale="fillBounds"
                modifiers={[fillMaxSize(), cornerRadius(13)]}
              />
              <Row verticalAlignment="center">
                <Image
                  source={{ uri: 'widget_icon_sparkle' }}
                  contentScale="fit"
                  modifiers={[width(14), height(14)]}
                />
                <Spacer modifiers={[width(6)]} />
                <Text
                  color="#f6f7f2"
                  maxLines={1}
                  style={{ fontSize: 13.5, fontWeight: '700' }}
                >
                  AI
                </Text>
              </Row>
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
