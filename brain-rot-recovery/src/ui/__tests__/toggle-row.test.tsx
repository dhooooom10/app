import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { setupApp } from '@/test-utils/render';

import { ToggleRow } from '../ListItem';

function Harness({ onChange }: { onChange: (v: boolean) => void }) {
  const [on, setOn] = useState(false);
  return (
    <ToggleRow
      title="Sounds"
      subtitle="Short tones"
      value={on}
      onChange={(v) => {
        setOn(v);
        onChange(v);
      }}
      testID="t"
    />
  );
}

describe('ToggleRow', () => {
  it('is one switch the size of the row, announced with its state', async () => {
    setupApp({ lang: 'en' });
    const onChange = jest.fn();
    await render(<Harness onChange={onChange} />);
    const row = screen.getByRole('switch', { name: 'Sounds, Short tones' });
    expect(row.props.accessibilityState).toEqual({ checked: false });
    await fireEvent.press(screen.getByTestId('t'));
    expect(onChange).toHaveBeenLastCalledWith(true);
    expect(screen.getByRole('switch').props.accessibilityState).toEqual({ checked: true });
    await fireEvent.press(screen.getByTestId('t'));
    expect(onChange).toHaveBeenLastCalledWith(false);
    // No second, smaller control inside the row.
    expect(screen.queryAllByRole('switch')).toHaveLength(1);
  });
});
