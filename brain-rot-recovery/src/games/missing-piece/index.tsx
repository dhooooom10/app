import { View } from 'react-native';

import type { GameModule } from '../types';
import { GridView } from './GridView';
import { MissingPieceGame } from './MissingPieceGame';
import { strings, type MissingPieceStrings } from './strings';

/** A left-right mirrored grid with one 2×2 piece missing. */
const EXAMPLE = [
  [0, 1, 1, 0],
  [1, 0, 0, 1],
  [1, 1, 1, 1],
  [0, 1, 1, 0],
];

function Example() {
  return (
    <View>
      <GridView grid={EXAMPLE} cell={18} hole={{ row: 1, col: 2, k: 2 }} />
    </View>
  );
}

export const missingPiece: GameModule<MissingPieceStrings> = {
  id: 'missing-piece',
  icon: 'puzzle',
  strings,
  Component: MissingPieceGame,
  Example,
};
