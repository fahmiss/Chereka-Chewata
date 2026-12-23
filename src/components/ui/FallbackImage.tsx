import { useState } from 'react';
import { Image, type ImageProps, type ImageSourcePropType, type StyleProp, type ImageStyle } from 'react-native';

type Props = Omit<ImageProps, 'source' | 'onError'> & {
  source: ImageSourcePropType;
  style?: StyleProp<ImageStyle>;
};

/** Decorative art that simply disappears if the file is missing offline. */
export function FallbackImage({ source, style, ...rest }: Props) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <Image
      {...rest}
      source={source}
      style={style}
      onError={() => setFailed(true)}
    />
  );
}
