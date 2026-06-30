import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  Animated,
  PanResponder,
  TouchableOpacity,
  Dimensions,
  ScrollView,
  Alert,
  AppState,
  Modal,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { MOCK_OFFERS, Offer } from "@/data/mockOffers";
import { EcoScanAPI } from "@/services/api";
import { PromoStorage } from "@/services/promoStorage";
import { AuthStorage } from "@/services/authStorage";
import { onCoinsChanged } from "@/services/coinEvents";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");
const BADGE_SIZE = 48;
const CARD_WIDTH = Math.min(SCREEN_WIDTH - 32, 320);
const EDGE_PADDING = 12;
const CARD_ESTIMATE = 380;

function getSide(posX: number) {
  return posX + BADGE_SIZE / 2 < SCREEN_WIDTH / 2 ? "left" : "right";
}

export default function OffersSticker() {
  const [dismissed, setDismissed] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [coins, setCoins] = useState(0);
  const [isAuth, setIsAuth] = useState(false);
  const [ready, setReady] = useState(false);
  const [side, setSide] = useState<"left" | "right">("right");
  const [redeemedIds, setRedeemedIds] = useState<string[]>([]);
  const [cardDirection, setCardDirection] = useState<"down" | "up">("down");
  const [promoOffer, setPromoOffer] = useState<Offer | null>(null);

  const insets = useSafeAreaInsets();
  const defaultPos = useMemo(() => ({
    x: SCREEN_WIDTH - BADGE_SIZE - EDGE_PADDING,
    y: insets.top + 60,
  }), [insets.top]);
  const pan = useRef(new Animated.ValueXY(defaultPos)).current;
  const currentPos = useRef({ ...defaultPos });
  const offsetRef = useRef({ x: 0, y: 0 });
  const [cardVisible, setCardVisible] = useState(false);
  const cardOpacity = useRef(new Animated.Value(0)).current;

  const refreshCoins = useCallback(async () => {
    try {
      const user = await AuthStorage.getUser();
      const uid = user?.id || 1;
      const balance = await EcoScanAPI.updateEcoCoins(uid, 0, "award");
      setCoins(balance.eco_coins);
    } catch {
      // keep existing coinns
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const token = await AuthStorage.getToken();
        if (!token) {
          setReady(true);
          return;
        }
        setIsAuth(true);

        const redeemed = await PromoStorage.getRedeemedOffers();
        setRedeemedIds(redeemed);

        await refreshCoins();

        const savedPos = await PromoStorage.getPosition();
        const pos = savedPos ?? defaultPos;
        pan.x.setValue(pos.x);
        pan.y.setValue(pos.y);
        currentPos.current = { ...pos };
        setSide(getSide(pos.x));

        setDismissed(false);
      } catch (e) {
        console.warn("[OffersSticker] init error:", e);
      } finally {
        setReady(true);
      }
    })();
  }, [refreshCoins, defaultPos, pan]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        refreshCoins();
      }
    });
    const unsubCoins = onCoinsChanged(() => { refreshCoins(); });
    return () => { sub.remove(); unsubCoins(); };
  }, [refreshCoins]);

  const animateCard = useCallback(
    (show: boolean) => {
      if (show) {
        setCardVisible(true);
        Animated.timing(cardOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }).start();
      } else {
        Animated.timing(cardOpacity, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }).start(() => {
          setCardVisible(false);
        });
      }
    },
    [cardOpacity],
  );

  const returnToDefault = useCallback(() => {
    const pos = defaultPos;
    Animated.spring(pan, {
      toValue: { x: pos.x, y: pos.y },
      useNativeDriver: true,
      tension: 80,
      friction: 10,
    }).start();
    currentPos.current = { ...pos };
    setSide(getSide(pos.x));
    PromoStorage.setPosition(pos.x, pos.y);
  }, [defaultPos, pan]);

  const toggleExpanded = useCallback(() => {
    const next = !expanded;
    setExpanded(next);
    if (next) {
      const badgeTop = currentPos.current.y;
      const opensUp = badgeTop + BADGE_SIZE + CARD_ESTIMATE > SCREEN_HEIGHT - 20;
      setCardDirection(opensUp ? "up" : "down");
    } else {
      returnToDefault();
    }
    animateCard(next);
  }, [expanded, animateCard, returnToDefault]);

  const snapToEdge = useCallback(() => {
    const { x, y } = currentPos.current;
    const centerX = x + BADGE_SIZE / 2;
    const endX =
      centerX < SCREEN_WIDTH / 2
        ? EDGE_PADDING
        : SCREEN_WIDTH - BADGE_SIZE - EDGE_PADDING;
    const endY = Math.max(40, Math.min(SCREEN_HEIGHT - 160, y));

    Animated.spring(pan, {
      toValue: { x: endX, y: endY },
      useNativeDriver: true,
      tension: 80,
      friction: 10,
    }).start();

    currentPos.current = { x: endX, y: endY };
    setSide(getSide(endX));
    PromoStorage.setPosition(endX, endY);
  }, [pan]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          offsetRef.current = { ...currentPos.current };
        },
        onPanResponderMove: (_, gesture) => {
          const x = offsetRef.current.x + gesture.dx;
          const y = offsetRef.current.y + gesture.dy;
          pan.x.setValue(x);
          pan.y.setValue(y);
          currentPos.current = { x, y };
        },
        onPanResponderRelease: (_, gesture) => {
          if (Math.abs(gesture.dx) < 6 && Math.abs(gesture.dy) < 6) {
            toggleExpanded();
          } else {
            snapToEdge();
          }
        },
      }),
    [toggleExpanded, snapToEdge],
  );

  const dismissForever = async () => {
    // session-only dismiss
    setExpanded(false);
    setCardVisible(false);
    setDismissed(true);
  };

  const handleRedeem = async (offer: Offer) => {
    if (coins < offer.coinCost) {
      Alert.alert(
        "Insufficient Coins",
        "You need " +
          offer.coinCost +
          " Eco Coins to redeem this offer.\n\nYour balance: " +
          coins +
          " coins",
      );
      return;
    }
    try {
      const user = await AuthStorage.getUser();
      const uid = user?.id || 1;
      const result = await EcoScanAPI.updateEcoCoins(uid, offer.coinCost, "deduct");
      setCoins(result.eco_coins);
    } catch {
      Alert.alert("Error", "Could not process redemption. Please try again.");
      return;
    }
    setRedeemedIds((prev) => [...prev, offer.id]);
    await PromoStorage.addRedeemedOffer(offer.id);
    setPromoOffer(offer);
  };

  if (!ready || dismissed || !isAuth) return null;

  const availableOffers = MOCK_OFFERS.filter(
    (o) => coins >= o.coinCost && !redeemedIds.includes(o.id),
  ).length;

  return (
    <Animated.View
      style={[
        styles.container,
        {
          transform: [{ translateX: pan.x }, { translateY: pan.y }],
        },
      ]}
      pointerEvents="box-none"
    >
      <View {...panResponder.panHandlers} style={styles.badge}>
        <Ionicons name="gift" size={20} color={colors.gold} />
        {!expanded && (
          <View style={styles.coinBadge}>
            <Text style={styles.coinBadgeText}>{availableOffers}</Text>
          </View>
        )}
      </View>

      {cardVisible && (
        <Animated.View
          style={[
            styles.card,
            { opacity: cardOpacity, width: CARD_WIDTH },
            { position: "absolute", top: cardDirection === "up" ? -(CARD_ESTIMATE + 8) : BADGE_SIZE + 8, left: side === "right" ? -(CARD_WIDTH - BADGE_SIZE) : 0 },
          ]}
          pointerEvents="auto"
        >
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <Ionicons name="pricetag" size={16} color={colors.gold} />
              <Text style={styles.cardTitle}>Eco Offers</Text>
            </View>
            <View style={styles.cardHeaderRight}>
              <View style={styles.coinsDisplay}>
                <Ionicons name="leaf" size={12} color={colors.gold} />
                <Text style={styles.coinsDisplayText}>{coins}</Text>
              </View>
              <TouchableOpacity
                onPress={dismissForever}
                style={styles.closeBtn}
              >
                <Ionicons name="close" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            style={styles.offersScroll}
            showsVerticalScrollIndicator={false}
            nestedScrollEnabled
          >
            {MOCK_OFFERS.map((offer) => {
              const alreadyUsed = redeemedIds.includes(offer.id);
              const affordable = coins >= offer.coinCost && !alreadyUsed;
              return (
                <View key={offer.id} style={styles.offerRow}>
                  <View style={styles.offerIconWrap}>
                    <Ionicons
                      name={offer.icon as any}
                      size={20}
                      color={affordable ? colors.gold : colors.textMuted}
                    />
                  </View>
                  <View style={styles.offerInfo}>
                    <Text style={styles.offerPartner}>{offer.partner}</Text>
                    <Text style={styles.offerTitle}>{offer.title}</Text>
                    <Text style={styles.offerDesc}>{offer.description}</Text>
                  </View>
                  <View style={styles.offerAction}>
                    <View style={styles.coinCostRow}>
                      <Ionicons
                        name="leaf"
                        size={10}
                        color={
                          alreadyUsed
                            ? colors.textMuted
                            : affordable
                              ? colors.gold
                              : colors.textMuted
                        }
                      />
                      <Text
                        style={[
                          styles.coinCostText,
                          !affordable && styles.coinCostLocked,
                          alreadyUsed && styles.coinCostUsed,
                        ]}
                      >
                        {offer.coinCost}
                      </Text>
                    </View>
                    {alreadyUsed ? (
                      <View style={styles.usedBtn}>
                        <Text style={styles.usedBtnText}>Used</Text>
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={[
                          styles.redeemBtn,
                          !affordable && styles.redeemBtnLocked,
                        ]}
                        onPress={() => handleRedeem(offer)}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.redeemText,
                            !affordable && styles.redeemTextLocked,
                          ]}
                        >
                          {affordable ? "Redeem" : "Locked"}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              );
            })}
          </ScrollView>
        </Animated.View>
      )}

      <Modal
        visible={promoOffer !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPromoOffer(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconWrap}>
              <Ionicons name="gift" size={32} color={colors.gold} />
            </View>
            <Text style={styles.modalTitle}>Offer Redeemed!</Text>

            {promoOffer && (
              <>
                <Text style={styles.modalPartner}>{promoOffer.partner}</Text>
                <Text style={styles.modalSubtitle}>{promoOffer.title}</Text>

                <View style={styles.promoCodeWrap}>
                  <Text style={styles.promoCodeLabel}>Promo Code</Text>
                  <Text style={styles.promoCodeValue}>{promoOffer.promoCode}</Text>
                </View>

                <View style={styles.instructionsWrap}>
                  <Ionicons name="information-circle" size={14} color={colors.gold} />
                  <Text style={styles.instructionsText}>
                    {promoOffer.instructions}
                  </Text>
                </View>
              </>
            )}

            <TouchableOpacity
              style={styles.modalDoneBtn}
              onPress={() => setPromoOffer(null)}
              activeOpacity={0.7}
            >
              <Text style={styles.modalDoneText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: BADGE_SIZE,
    position: "absolute",
    top: 0,
    left: 0,
    zIndex: 9999,
    elevation: 9999,
  },
  badge: {
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    borderRadius: BADGE_SIZE / 2,
    backgroundColor: colors.bgCardElevated,
    borderWidth: 1.5,
    borderColor: colors.gold,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: colors.gold,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  coinBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: colors.gold,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: colors.bgPrimary,
  },
  coinBadgeText: {
    color: colors.bgPrimary,
    fontSize: 10,
    fontWeight: "800",
  },
  card: {
    marginTop: 8,
    backgroundColor: colors.bgCard,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 12,
    overflow: "hidden",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  cardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  cardTitle: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: "700",
  },
  cardHeaderRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  coinsDisplay: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: colors.bgSection,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  coinsDisplayText: {
    color: colors.gold,
    fontSize: 11,
    fontWeight: "700",
  },
  closeBtn: {
    padding: 2,
  },
  offersScroll: {
    maxHeight: 340,
  },
  offerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  offerIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.bgSection,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  offerInfo: {
    flex: 1,
    marginRight: 8,
  },
  offerPartner: {
    color: colors.gold,
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  offerTitle: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: "600",
    marginTop: 1,
  },
  offerDesc: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 1,
  },
  offerAction: {
    alignItems: "center",
    gap: 6,
  },
  coinCostRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  coinCostText: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: "700",
  },
  coinCostLocked: {
    color: colors.textMuted,
  },
  coinCostUsed: {
    color: colors.textMuted,
    textDecorationLine: "line-through",
  },
  redeemBtn: {
    backgroundColor: colors.gold,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
  },
  redeemBtnLocked: {
    backgroundColor: colors.border,
  },
  redeemText: {
    color: colors.bgPrimary,
    fontSize: 10,
    fontWeight: "700",
  },
  redeemTextLocked: {
    color: colors.textMuted,
  },
  usedBtn: {
    backgroundColor: colors.bgSection,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  usedBtnText: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: "700",
  },

  // ─── Promo modal ─────────────────────────────────────────────
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalCard: {
    width: 300,
    backgroundColor: colors.bgCard,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.gold,
    paddingVertical: 28,
    paddingHorizontal: 22,
    alignItems: "center",
  },
  modalIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.bgSection,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.gold,
  },
  modalTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 4,
  },
  modalPartner: {
    color: colors.gold,
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 4,
  },
  modalSubtitle: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 18,
    textAlign: "center",
  },
  promoCodeWrap: {
    width: "100%",
    backgroundColor: colors.bgSection,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.gold,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
    marginBottom: 14,
  },
  promoCodeLabel: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  promoCodeValue: {
    color: colors.gold,
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: 2,
  },
  instructionsWrap: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  instructionsText: {
    color: colors.textSecondary,
    fontSize: 12,
    flex: 1,
    lineHeight: 17,
  },
  modalDoneBtn: {
    backgroundColor: colors.gold,
    paddingHorizontal: 36,
    paddingVertical: 10,
    borderRadius: 20,
  },
  modalDoneText: {
    color: colors.bgPrimary,
    fontSize: 14,
    fontWeight: "700",
  },
});
