import { Box, Column, Image, Spacer, Text } from '@expo/ui/jetpack-compose';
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

export type QuickLogCompactWidgetProps = {
  balanceText: string;
  walletCountShort: string;
  threadColor: string;
  buttonLightInk: string;
  cardBgRes: string;
  pillDarkRes: string;
  pillLightRes: string;
};

const DEFAULT_PROPS: QuickLogCompactWidgetProps = {
  balanceText: '₱0.00',
  walletCountShort: 'Sync wallet',
  threadColor: '#a2b0bd',
  buttonLightInk: '#121a2d',
  cardBgRes: 'widget_leather_sq_navy',
  pillDarkRes: 'widget_pill_sq_navy',
  pillLightRes: 'widget_pill_sq_light',
};

function QuickLogCompactWidgetView(
  props: QuickLogCompactWidgetProps,
  _environment: WidgetEnvironment
) {
  'widget';
  const data = {
    balanceText: props?.balanceText ?? '₱0.00',
    walletCountShort: props?.walletCountShort ?? 'Sync wallet',
    threadColor: props?.threadColor ?? '#a2b0bd',
    buttonLightInk: props?.buttonLightInk ?? '#121a2d',
    cardBgRes: props?.cardBgRes ?? 'widget_leather_sq_navy',
    pillDarkRes: props?.pillDarkRes ?? 'widget_pill_sq_navy',
    pillLightRes: props?.pillLightRes ?? 'widget_pill_sq_light',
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
        modifiers={[fillMaxSize(), padding(18, 18, 18, 18)]}
      >
        <Image
          source={{ uri: 'widget_pitaka_title' }}
          contentScale="fit"
          modifiers={[width(56), height(18)]}
        />
      </Box>

      <Box
        contentAlignment="center"
        modifiers={[fillMaxSize(), padding(14, 0, 14, 14)]}
      >
        <Column horizontalAlignment="center" modifiers={[fillMaxWidth()]}>
          <Text
            color={data.threadColor}
            maxLines={1}
            style={{ fontSize: 9, fontWeight: '700', textAlign: 'center' }}
          >
            AVAILABLE FUNDS
          </Text>
          <Spacer modifiers={[height(3)]} />
          <Text
            color="#f6f7f2"
            maxLines={1}
            style={{ fontSize: 20, fontWeight: '800', textAlign: 'center' }}
          >
            {data.balanceText}
          </Text>
          <Spacer modifiers={[height(2)]} />
          <Text
            color={data.threadColor}
            maxLines={1}
            style={{ fontSize: 10, fontWeight: '500', textAlign: 'center' }}
          >
            {data.walletCountShort}
          </Text>
        </Column>
      </Box>

      <Box
        contentAlignment="bottomCenter"
        modifiers={[fillMaxSize(), padding(18, 0, 18, 18)]}
      >
        <Box modifiers={[fillMaxWidth()]}>
          <Box contentAlignment="centerStart" modifiers={[fillMaxWidth()]}>
            <Box
              contentAlignment="center"
              modifiers={[
                width(64),
                height(38),
                cornerRadius(13),
                openURL('pitaka://log'),
              ]}
            >
              <Image
                source={{ uri: data.pillLightRes }}
                contentScale="fillBounds"
                modifiers={[fillMaxSize(), cornerRadius(13)]}
              />
              <Text
                color={data.buttonLightInk}
                maxLines={1}
                style={{ fontSize: 19, fontWeight: '700' }}
              >
                +
              </Text>
            </Box>
          </Box>

          <Box contentAlignment="centerEnd" modifiers={[fillMaxWidth()]}>
            <Box
              contentAlignment="center"
              modifiers={[
                width(64),
                height(38),
                cornerRadius(13),
                openURL('pitaka-ai://quick'),
              ]}
            >
              <Image
                source={{ uri: data.pillDarkRes }}
                contentScale="fillBounds"
                modifiers={[fillMaxSize(), cornerRadius(13)]}
              />
              <Text
                color="#f6f7f2"
                maxLines={1}
                style={{ fontSize: 15, fontWeight: '700' }}
              >
                ✦
              </Text>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

export const QuickLogCompactWidget = createWidget<QuickLogCompactWidgetProps>(
  'QuickLogCompactWidget',
  QuickLogCompactWidgetView,
  DEFAULT_PROPS
);
