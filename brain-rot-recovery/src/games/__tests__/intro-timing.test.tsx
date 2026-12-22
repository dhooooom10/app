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

describe('game header', () => {
  beforeEach(() => setupApp({ lang: 'en' }));

  it('lays out the counter line before play, so the title keeps its place when play starts', async () => {
    await renderUI(<GameShell gameId="memory-cards" level={2} context="free" onComplete={jest.fn()} onExit={jest.fn()} />);
    // Hidden from screen readers: it holds only a no-break space.
    expect(screen.getByTestId('game-counter-space', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByTestId('game-counter-space')).toBeNull();
    expect(screen.queryByTestId('game-counter')).toBeNull();
  });
});

describe('Reaction intro', () => {
  beforeEach(() => setupApp({ lang: 'en' }));

  it('describes the no-go panel by its label, as the game shows it, and pictures it', async () => {
    await renderUI(<GameShell gameId="reaction" level={4} context="free" onComplete={jest.fn()} onExit={jest.fn()} />);
    expect(screen.getByText(/If it says “Don’t tap”, hold back/)).toBeTruthy();
    expect(screen.queryByText(/red/)).toBeNull();
    expect(screen.getByTestId('reaction-example')).toHaveTextContent(/Tap!.*Don’t tap/);
  });
});
