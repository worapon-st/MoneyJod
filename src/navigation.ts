import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { TxType } from './db';

export type RootStackParamList = {
  Tabs: undefined;
  RecordEdit: { id?: number; type?: TxType; camera?: boolean } | undefined;
  RecordDetail: { id: number };
  ImageViewer: { uri: string };
  CategoryManager: undefined;
  CategoryEdit: { id?: number; type: TxType };
  SheetSync: undefined;
};

export type TabParamList = {
  Home: undefined;
  Statistics: undefined;
  Achievements: undefined;
  History: undefined;
  Settings: undefined;
};

export type RootScreenProps<K extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, K>;

/** Navigation prop for tab screens: can reach both tabs and root stack screens. */
export type TabNav = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList>,
  NativeStackNavigationProp<RootStackParamList>
>;

declare global {
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends RootStackParamList {}
  }
}
