import React, { useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { ASSET_BASE_URL } from '../constants/config';
import { colors } from '../constants/theme';
import { PERFUME_IMAGES } from '../data/perfumeImages';
import { planProductImage } from '../utils/productImage';
import type { Product } from '../types';

const BUNDLED = new Set(Object.keys(PERFUME_IMAGES));
const LOGO = require('../../assets/brand/logo.png');

/** Shows the Velora product photo. Never leaves a broken image: the branded monogram is the fallback. */
export function ProductImage({ product, style, padding = 10 }: { product: Pick<Product, 'id' | 'imageUrl' | 'name'>; style?: StyleProp<ViewStyle>; padding?: number }) {
  const [failed, setFailed] = useState(false);
  const plan = planProductImage(product.id, product.imageUrl, BUNDLED, ASSET_BASE_URL);
  const showPlaceholder = plan.kind === 'placeholder' || failed;
  return (
    <View style={[styles.box, { padding }, style]}>
      {showPlaceholder ? (
        <Image source={LOGO} style={styles.fill} contentFit="contain" accessibilityLabel={product.name} />
      ) : (
        <Image
          source={plan.kind === 'bundled' ? PERFUME_IMAGES[plan.slug] : { uri: (plan as { uri: string }).uri }}
          style={styles.fill}
          contentFit="contain"
          transition={250}
          onError={() => setFailed(true)}
          accessibilityLabel={`${product.name} bottle`}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  fill: { width: '100%', height: '100%' },
});
