import { Box, Column, Image, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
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

export type WalletSlotProps = {
  present: boolean;
  name: string;
  balanceText: string;
  cardBgRes: string;
  logoRes: string;
  wordmarkRes?: string;
  wordmarkWidth?: number;
  fallbackColor: string;
};

export type WalletsStackWidgetProps = {
  totalBalanceText: string;
  cardsCountText: string;
  threadColor: string;
  walletBackRes: string;
  walletPocketRes: string;
  c0: WalletSlotProps;
  c1: WalletSlotProps;
  c2: WalletSlotProps;
  isHidden?: boolean;
  appLocked?: boolean;
};

const EMPTY_SLOT: WalletSlotProps = {
  present: false,
  name: '',
  balanceText: '',
  cardBgRes: '',
  logoRes: '',
  fallbackColor: '#292b2c',
};

const DEFAULT_PROPS: WalletsStackWidgetProps = {
  totalBalanceText: '₱0.00',
  cardsCountText: '0 cards',
  threadColor: '#b7b9b6',
  walletBackRes: 'widget_wallet_back_black',
  walletPocketRes: 'widget_wallet_pocket_black',
  c0: EMPTY_SLOT,
  c1: EMPTY_SLOT,
  c2: EMPTY_SLOT,
  isHidden: false,
  appLocked: false,
};

function WalletsStackWidgetView(
  props: WalletsStackWidgetProps,
  _environment: WidgetEnvironment
) {
  'widget';
  const empty = {
    present: false,
    name: '',
    balanceText: '',
    cardBgRes: '',
    logoRes: '',
    fallbackColor: '#292b2c',
  };
  const totalBalanceText = props?.totalBalanceText ?? '₱0.00';
  const cardsCountText = props?.cardsCountText ?? '0 cards';
  const threadColor = props?.threadColor ?? '#b7b9b6';
  const walletBackRes = props?.walletBackRes ?? 'widget_wallet_back_black';
  const walletPocketRes = props?.walletPocketRes ?? 'widget_wallet_pocket_black';
  const c0 = props?.c0 ?? empty;
  const c1 = props?.c1 ?? empty;
  const c2 = props?.c2 ?? empty;
  const isHidden = props?.isHidden ?? false;
  const appLocked = props?.appLocked ?? false;
  const masked = Boolean(appLocked || isHidden);
  const displayTotalBalance = masked ? '₱ ••••••' : totalBalanceText;
  const eyeIcon = masked ? 'widget_icon_eye_off' : 'widget_icon_eye';

  // Each card drawable includes a 18px (~9dp) transparent top shadow band.
  // Position row content directly below the shadow band inside the visible 23dp strip.
  const renderCard = (slot: WalletSlotProps, topOffset: number) => {
    if (!slot.present) return null;
    return (
      <Box modifiers={[fillMaxWidth(), padding(18, topOffset, 18, 0)]}>
        <Box
          modifiers={[
            fillMaxWidth(),
            height(68),
            openURL('pitaka://wallets'),
          ]}
        >
          {slot.cardBgRes ? (
            <Image
              source={{ uri: slot.cardBgRes }}
              contentScale="fillBounds"
              modifiers={[fillMaxSize()]}
            />
          ) : (
            <Box
              modifiers={[
                fillMaxSize(),
                padding(0, 8, 0, 0),
                cornerRadius(12),
                background(slot.fallbackColor || '#292b2c'),
              ]}
            />
          )}

          <Box
            contentAlignment="topStart"
            modifiers={[fillMaxWidth(), padding(0, 8, 0, 0)]}
          >
            <Box
              modifiers={[fillMaxWidth(), height(29), padding(10, 0, 11, 0)]}
            >
              <Box contentAlignment="centerStart" modifiers={[fillMaxSize()]}>
                {slot.wordmarkRes ? (
                  <Image
                    source={{ uri: slot.wordmarkRes }}
                    contentScale="fit"
                    modifiers={[width(slot.wordmarkWidth ?? 68), height(15)]}
                  />
                ) : (
                  <Row verticalAlignment="center">
                    {slot.logoRes ? (
                      <Image
                        source={{ uri: slot.logoRes }}
                        contentScale="crop"
                        modifiers={[width(16), height(16), cornerRadius(4)]}
                      />
                    ) : null}
                    {slot.logoRes ? <Spacer modifiers={[width(7)]} /> : null}
                    <Text
                      color="#ffffff"
                      maxLines={1}
                      style={{ fontSize: 11.5, fontWeight: '700' }}
                    >
                      {slot.name}
                    </Text>
                  </Row>
                )}
              </Box>

              <Box contentAlignment="centerEnd" modifiers={[fillMaxSize()]}>
                <Text
                  color="#ffffff"
                  maxLines={1}
                  style={{ fontSize: 11.5, fontWeight: '800' }}
                >
                  {masked ? '₱ ••••' : slot.balanceText}
                </Text>
              </Box>
            </Box>
          </Box>
        </Box>
      </Box>
    );
  };

  return (
    <Box
      modifiers={[
        fillMaxSize(),
        cornerRadius(22),
        openURL('pitaka://wallets'),
      ]}
    >
      {/* Layer 1: Stitched leather wallet backplate */}
      <Image
        source={{ uri: walletBackRes }}
        contentScale="fillBounds"
        modifiers={[fillMaxSize(), cornerRadius(22)]}
      />

      {/* Layer 2: Up to 3 real cards with depth shadow tucked behind the curved pocket */}
      <Box contentAlignment="topStart" modifiers={[fillMaxSize()]}>
        {renderCard(c0, 4)}
        {renderCard(c1, 35)}
        {renderCard(c2, 66)}
      </Box>

      {/* Layer 3: Curved stitched-leather front pocket (clean balance focus) */}
      <Box contentAlignment="bottomStart" modifiers={[fillMaxSize()]}>
        <Box modifiers={[fillMaxWidth(), height(90)]}>
          <Image
            source={{ uri: walletPocketRes }}
            contentScale="fillBounds"
            modifiers={[fillMaxSize()]}
          />

          <Box
            contentAlignment="center"
            modifiers={[fillMaxSize(), padding(28, 20, 28, 10)]}
          >
            <Column horizontalAlignment="center" modifiers={[fillMaxWidth()]}>
              <Text
                color={threadColor}
                maxLines={1}
                style={{ fontSize: 8.5, fontWeight: '700' }}
              >
                AVAILABLE FUNDS
              </Text>
              <Text
                color="#f0f1eb"
                maxLines={1}
                style={{ fontSize: 20, fontWeight: '800' }}
              >
                {displayTotalBalance}
              </Text>
              <Text
                color={threadColor}
                maxLines={1}
                style={{ fontSize: 9.5, fontWeight: '500' }}
              >
                {cardsCountText}
              </Text>
            </Column>
          </Box>

          <Box
            contentAlignment="topEnd"
            modifiers={[fillMaxSize(), padding(0, 22, 20, 0)]}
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
                    if (appLocked) return {};
                    return { isHidden: !isHidden };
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
        </Box>
      </Box>
    </Box>
  );
}

export const WalletsStackWidget = createWidget<WalletsStackWidgetProps>(
  'WalletsStackWidget',
  WalletsStackWidgetView,
  DEFAULT_PROPS
);
