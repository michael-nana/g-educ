import { Ionicons } from '@expo/vector-icons';
import { TopTabs, type MaterialTopTabBarProps } from 'expo-router/js-top-tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '../../../theme/colors';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

/* Une icône par écran : modifiez-les ici si besoin. */
const icons: Record<string, IconName> = {
  index: 'home-outline',
  courses: 'book-outline',
  quiz: 'flash-outline',
  planning: 'calendar-outline',
  profile: 'person-outline',
};

function FloatingTabBar({ state, descriptors, emitter, navigateToTab }: MaterialTopTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.outer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const label = typeof options.title === 'string' ? options.title : route.name;
          const focused = state.index === index;

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!focused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          const onLongPress = () => {
            emitter.emit({ type: 'tabLongPress', target: route.key });
          };

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              onLongPress={onLongPress}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={focused ? { selected: true } : {}}
              style={[styles.item, focused && styles.itemActive]}
            >
              <Ionicons
                name={icons[route.name] ?? 'ellipse-outline'}
                size={21}
                color={focused ? colors.ink : '#B4B4B9'}
              />
              {focused && <Text style={styles.label}>{label}</Text>}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function StudentTabs() {
  return (
    <TopTabs
      tabBarPosition="bottom"
      screenOptions={{ swipeEnabled: true, animationEnabled: true }}
      tabBar={(props) => <FloatingTabBar {...props} />}
    >
      <TopTabs.Screen name="index" options={{ title: 'Accueil' }} />
      <TopTabs.Screen name="courses" options={{ title: 'Cours' }} />
      <TopTabs.Screen name="quiz" options={{ title: 'Challenge' }} />
      <TopTabs.Screen name="planning" options={{ title: 'Planning' }} />
      <TopTabs.Screen name="profile" options={{ title: 'Profil' }} />
    </TopTabs>
  );
}

const styles = StyleSheet.create({
  outer: {
    paddingHorizontal: 16,
    paddingTop: 8,
    backgroundColor: 'transparent',
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 64,
    paddingHorizontal: 10,
    borderRadius: 32,
    backgroundColor: colors.ink,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    minWidth: 44,
    paddingHorizontal: 12,
    borderRadius: 22,
  },
  itemActive: {
    backgroundColor: '#fff',
    paddingHorizontal: 18,
  },
  label: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '700',
  },
});
