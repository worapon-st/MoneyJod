import React, { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../components/ui';
import type { RootScreenProps } from '../navigation';
import { track } from '../achievements/events';

export default function ImageViewerScreen({ route, navigation }: RootScreenProps<'ImageViewer'>) {
  const insets = useSafeAreaInsets();
  useEffect(() => track('viewReceipt'), []);
  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <Image source={{ uri: route.params.uri }} style={{ flex: 1 }} contentFit="contain" />
      <Pressable
        onPress={() => navigation.goBack()}
        hitSlop={12}
        style={{ position: 'absolute', top: insets.top + 12, right: 16, width: 44, height: 44, borderRadius: 22, backgroundColor: '#00000088', alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="close" size={26} color="#fff" />
      </Pressable>
    </View>
  );
}
