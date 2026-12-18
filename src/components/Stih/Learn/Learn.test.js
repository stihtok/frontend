import { render, screen, fireEvent } from '@testing-library/react';
import { LearnBody, LearnControls } from './Learn';

const body = 'Ночь, улица, фонарь, аптека,\nБессмысленный и тусклый свет.\n\nЖиви ещё хоть четверть века.';

test('all modes retain text and line breaks in the layout; transitions reuse character elements', () => {
  const { container, rerender } = render(<LearnBody body={body} mode={0} />);
  const firstCharacter = container.querySelector('.learn-ink');
  for (let mode = 1; mode < 5; mode++) {
    rerender(<LearnBody body={body} mode={mode} />);
    expect(container.textContent).toBe(body);
    expect(container.querySelector('.learn-ink')).toBe(firstCharacter);
    expect(container.querySelectorAll('.learn-ink-hidden').length).toBeGreaterThan(0);
  }
  expect(container.querySelector('.learn-underline-visible')).not.toBeNull();
});

test('word hints open with keyboard and reset when switching modes', () => {
  const { container, rerender } = render(<LearnBody body={body} mode={1} />);
  const count = screen.getAllByRole('button', { name: 'Открыть слово' }).length;
  fireEvent.keyDown(screen.getAllByRole('button', { name: 'Открыть слово' })[0], { key: 'Enter' });
  expect(screen.getAllByRole('button', { name: 'Открыть слово' })).toHaveLength(count - 1);
  rerender(<LearnBody body={body} mode={2} />);
  rerender(<LearnBody body={body} mode={1} />);
  expect(screen.getAllByRole('button', { name: 'Открыть слово' })).toHaveLength(count);
  expect(container.textContent).toBe(body);
});

test('memory hints reveal a whole line without revealing other lines', () => {
  const { container } = render(<LearnBody body={body} mode={4} />);
  const firstLine = screen.getByRole('button', { name: 'Открыть строку 1' });
  for (const line of screen.getAllByRole('button')) {
    expect(line.querySelector('.learn-underline-visible')).not.toBeNull();
  }
  fireEvent.click(firstLine);
  expect(firstLine.querySelector('.learn-underline-visible')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Открыть строку 1' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Открыть строку 2' }).querySelector('.learn-ink-hidden')).not.toBeNull();
  expect(container.textContent).toBe(body);
});

test('mode name is the only control and cycles back to the full text', () => {
  const onChange = jest.fn();
  const { rerender } = render(<LearnControls mode={0} onChange={onChange} />);
  expect(screen.getAllByRole('button')).toHaveLength(1);
  expect(screen.getByRole('button').textContent).toBe('Полный текст');
  fireEvent.click(screen.getByRole('button', { name: 'Сменить режим: Полный текст' }));
  expect(onChange).toHaveBeenLastCalledWith(1);
  rerender(<LearnControls mode={4} onChange={onChange} />);
  fireEvent.click(screen.getByRole('button', { name: 'Сменить режим: По памяти' }));
  expect(onChange).toHaveBeenLastCalledWith(0);
});

test('full text underlines only one line at a time and clears it when the mode changes', () => {
  const { rerender } = render(<LearnBody body={body} mode={0} />);
  const [first, second] = screen.getAllByRole('button');
  fireEvent.click(first);
  expect(first.getAttribute('aria-pressed')).toBe('true');
  expect(second.getAttribute('aria-pressed')).toBe('false');
  fireEvent.click(second);
  expect(first.getAttribute('aria-pressed')).toBe('false');
  expect(second.getAttribute('aria-pressed')).toBe('true');
  fireEvent.keyDown(second, { key: 'Enter' });
  expect(second.getAttribute('aria-pressed')).toBe('false');
  fireEvent.click(second);
  rerender(<LearnBody body={body} mode={1} />);
  expect(screen.queryAllByRole('button', { pressed: true })).toHaveLength(0);
  rerender(<LearnBody body={body} mode={0} />);
  expect(screen.queryAllByRole('button', { pressed: true })).toHaveLength(0);
});
