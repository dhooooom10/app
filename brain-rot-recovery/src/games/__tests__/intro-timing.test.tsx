import { screen } from '@testing-library/react-native';

import { CATALOG, PACED_GAMES } from '@/core/catalog';
import { GameShell } from '@/games/GameShell';
import { renderUI, setupApp } from '@/test-utils/render';

/** The intro chip about time must be true: "No timer" only where the player sets the pace. */
describe('game intro timing chip', () => {
  beforeEach(() => setupApp({ lang: 'en' }));

  it('tells a paced game that ignores speed apart from an untimed one', async () => {
    await renderUI(<GameShell gameId="sustained-attention" level={2} context="free" onComplete={jest.fn()} onExit={jest.fn()} />);
    expect(screen.getByTestId('intro-timing')).toHaveTextContent("Speed doesn't count");
    expect(screen.queryByText('No timer. Take your time.')).toBeNull();
  });

  it('still says "No timer" where the player sets the pace', async () => {
    await renderUI(<GameShell gameId="memory-cards" level={2} context="free" onComplete={jest.fn()} onExit={jest.fn()} />);
    expect(screen.getByTestId('intro-timing')).toHaveTextContent('No timer. Take your time.');
  });

  it('only lists games that exist and do not count speed', () => {
    for (const id of PACED_GAMES) expect(CATALOG[id].speedWeight).toBe(0);
  });
});
