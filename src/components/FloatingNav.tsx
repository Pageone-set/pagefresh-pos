import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Apple, BarChart3, ReceiptText, ShoppingBag } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MainTab } from '../types/models';
import { colors, fontFamily, navigation, shadows } from '../theme/tokens';
import { PageFreshLogo } from './PageFreshLogo';

interface Props {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  isRail: boolean;
}

const NAV_ITEMS: Array<{ key: MainTab; label: string; Icon: React.ComponentType<any> }> = [
  { key: 'kasir', label: 'Kasir', Icon: ShoppingBag },
  { key: 'produk', label: 'Produk', Icon: Apple },
  { key: 'riwayat', label: 'Riwayat', Icon: ReceiptText },
  { key: 'laporan', label: 'Laporan', Icon: BarChart3 },
];

export function FloatingNav({ activeTab, onSelectTab, isRail }: Props) {
  const insets = useSafeAreaInsets();

  if (isRail) {
    return (
      <View
        style={[
          styles.railOuter,
          { paddingTop: Math.max(16, insets.top), paddingBottom: Math.max(16, insets.bottom) },
        ]}
      >
        <View style={styles.rail}>
          <View style={styles.railLogo}>
            <PageFreshLogo size={28} />
          </View>
          <View style={styles.railItems}>
            {NAV_ITEMS.map(({ key, label, Icon }) => {
              const active = activeTab === key;
              return (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  accessibilityLabel={label}
                  onPress={() => onSelectTab(key)}
                  style={({ pressed }) => [
                    styles.railBtn,
                    active && styles.railBtnActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <Icon
                    size={21}
                    color={active ? navigation.rail.iconActive : navigation.rail.iconInactive}
                    strokeWidth={2}
                  />
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    );
  }

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.dockOuter,
        { bottom: Math.max(navigation.dock.bottomOffset, insets.bottom + 8) },
      ]}
    >
      <View style={styles.dock}>
        {NAV_ITEMS.map(({ key, label, Icon }) => {
          const active = activeTab === key;
          return (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={label}
              onPress={() => onSelectTab(key)}
              style={({ pressed }) => [
                styles.dockBtn,
                active && styles.dockBtnActive,
                pressed && styles.pressed,
              ]}
            >
              <Icon
                size={20}
                color={active ? navigation.dock.iconActive : navigation.dock.iconInactive}
                strokeWidth={2}
              />
              {active && <Text style={styles.dockLabel}>{label}</Text>}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  railOuter: {
    width: 96,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    backgroundColor: colors.background,
  },
  rail: {
    width: navigation.rail.width,
    flex: 1,
    maxHeight: 620,
    backgroundColor: navigation.rail.background,
    borderRadius: navigation.rail.radius,
    paddingVertical: 18,
    alignItems: 'center',
    ...shadows.dock,
  },
  railLogo: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  railItems: {
    gap: 12,
    alignItems: 'center',
  },
  railBtn: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  railBtnActive: {
    backgroundColor: navigation.rail.activePill,
  },
  dockOuter: {
    position: 'absolute',
    left: navigation.dock.horizontalMargin,
    right: navigation.dock.horizontalMargin,
    alignItems: 'center',
  },
  dock: {
    width: '100%',
    maxWidth: 420,
    height: navigation.dock.height,
    borderRadius: navigation.dock.radius,
    backgroundColor: navigation.dock.background,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    ...shadows.dock,
  },
  dockBtn: {
    height: 44,
    minWidth: 48,
    borderRadius: 9999,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  dockBtnActive: {
    backgroundColor: navigation.dock.activePill,
    paddingHorizontal: 16,
  },
  dockLabel: {
    color: '#FFFFFF',
    fontSize: 13,
    fontFamily: fontFamily.semibold,
  },
  pressed: {
    opacity: 0.85,
  },
});
