import { Box, Column, Image, Spacer, Text } from '@expo/ui/jetpack-compose';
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

export type QuickLogCompactWidgetProps = {
  balanceText: string;
  walletCountShort: string;
  threadColor: string;
  buttonLightInk: string;
  cardBgRes: string;
  pillDarkRes: string;
  pillLightRes: string;
  isHidden?: boolean;
  appLocked?: boolean;
};

const DEFAULT_PROPS: QuickLogCompactWidgetProps = {
  balanceText: '₱0.00',
  walletCountShort: 'Sync wallet',
  threadColor: '#b7b9b6',
  buttonLightInk: '#121414',
  cardBgRes: 'widget_leather_sq_black',
  pillDarkRes: 'widget_pill_sq_black',
  pillLightRes: 'widget_pill_sq_light',
  isHidden: false,
  appLocked: false,
};

function QuickLogCompactWidgetView(
  props: QuickLogCompactWidgetProps,
  _environment: WidgetEnvironment
) {
  'widget';
  const data = {
    balanceText: props?.balanceText ?? '₱0.00',
    walletCountShort: props?.walletCountShort ?? 'Sync wallet',
    threadColor: props?.threadColor ?? '#b7b9b6',
    buttonLightInk: props?.buttonLightInk ?? '#121414',
    cardBgRes: props?.cardBgRes ?? 'widget_leather_sq_black',
    pillDarkRes: props?.pillDarkRes ?? 'widget_pill_sq_black',
    pillLightRes: props?.pillLightRes ?? 'widget_pill_sq_light',
    isHidden: props?.isHidden ?? false,
    appLocked: props?.appLocked ?? false,
  };
  const masked = Boolean(data.appLocked || data.isHidden);
  const displayBalance = masked ? '₱ •••••' : data.balanceText;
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
        contentAlignment="topCenter"
        modifiers={[fillMaxSize(), padding(18, 16, 18, 18)]}
      >
        <Image
          source={{ uri: 'widget_pitaka_title' }}
          contentScale="fit"
          modifiers={[width(74), height(24)]}
        />
      </Box>

      <Box
        contentAlignment="topEnd"
        modifiers={[fillMaxSize(), padding(0, 15, 14, 0)]}
      >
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
            {displayBalance}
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
                height(40),
                cornerRadius(13),
                openURL('pitaka://log'),
              ]}
            >
              <Image
                source={{ uri: data.pillLightRes }}
                contentScale="fillBounds"
                modifiers={[fillMaxSize(), cornerRadius(13)]}
              />
              <Image
                source={{ uri: 'widget_icon_plus_dark' }}
                contentScale="fit"
                modifiers={[width(16), height(16)]}
              />
            </Box>
          </Box>

          <Box contentAlignment="centerEnd" modifiers={[fillMaxWidth()]}>
            <Box
              contentAlignment="center"
              modifiers={[
                width(64),
                height(40),
                cornerRadius(13),
                openURL('pitaka-ai://quick'),
              ]}
            >
              <Image
                source={{ uri: data.pillDarkRes }}
                contentScale="fillBounds"
                modifiers={[fillMaxSize(), cornerRadius(13)]}
              />
              <Image
                source={{ uri: 'widget_icon_sparkle' }}
                contentScale="fit"
                modifiers={[width(16), height(16)]}
              />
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
