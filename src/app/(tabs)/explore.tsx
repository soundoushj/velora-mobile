import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Search } from 'lucide-react-native';
import { colors } from '../../constants/theme';
import { CollectionBrowser } from '../../components/CollectionBrowser';
import { PressableScale } from '../../components/PressableScale';
import { Em } from '../../components/Text';
import { TabHeader } from '../../components/ScreenHeader';

export default function Explore() {
  const router = useRouter();
  return (
    <View style={{ flex: 1, backgroundColor: colors.ivory }}>
      <TabHeader
        subtitle="The Collection"
        title={<>Find your <Em>scent</Em></>}
        right={(
          <PressableScale onPress={() => router.push('/search')} accessibilityRole="button" accessibilityLabel="Search fragrances"
            style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }}>
            <Search size={20} color={colors.burgundy} />
          </PressableScale>
        )}
      />
      <CollectionBrowser />
    </View>
  );
}
