import { act, fireEvent, render, screen } from '@testing-library/react';
import ky from 'ky';
import VibesPage from './VibesPage';

jest.mock('ky', () => ({ get: jest.fn() }));
jest.mock('./db', () => ({
  db: {
    selectedVibes: { orderBy: () => ({ toArray: async () => [] }) },
    transaction: jest.fn(),
  },
}));
jest.mock('./Parts/Navigation', () => () => null);
jest.mock('./Parts/BackButton', () => () => null);
jest.mock('./Animation', () => ({ children }) => children);
jest.mock('./Stih/Stih', () => ({ stih }) => <article>{stih.title}</article>);
jest.mock('framer-motion', () => ({
  AnimatePresence: ({ children }) => children,
  motion: { div: ({ style }) => <div data-testid="gradient" style={style} /> },
  useReducedMotion: () => false,
}));

const tags = [{ id: 8, title: 'романтическое' }, { id: 6, title: 'спокойное' }];

beforeEach(() => {
  ky.get.mockReset().mockReturnValueOnce({ json: async () => tags });
});

test('selection and gradient update before poems arrive, and earlier responses cannot replace the latest feed', async () => {
  let finishFirst;
  const first = new Promise(resolve => { finishFirst = resolve; });
  ky.get.mockReturnValueOnce({ json: () => first })
    .mockReturnValueOnce({ json: async () => [{ id: 2, title: 'Новая подборка' }] });
  render(<VibesPage />);
  const button = await screen.findByRole('button', { name: tags[0].title });
  const initialColor = screen.getByTestId('gradient').style.backgroundColor;
  fireEvent.click(button);
  expect(button.getAttribute('aria-pressed')).toBe('true');
  expect(screen.getByTestId('gradient').style.backgroundColor).not.toBe(initialColor);
  expect(screen.queryByRole('article')).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: tags[1].title }));
  expect(ky.get.mock.calls[1][1].signal.aborted).toBe(true);
  await screen.findByText('Новая подборка');
  await act(async () => finishFirst([{ id: 1, title: 'Старая подборка' }]));
  expect(screen.getByRole('article').textContent).toBe('Новая подборка');
});

test('a large response is rendered incrementally without fetching it again', async () => {
  const originalObserver = window.IntersectionObserver;
  let onIntersect;
  window.IntersectionObserver = jest.fn(callback => {
    onIntersect = callback;
    return { observe: jest.fn(), disconnect: jest.fn() };
  });
  try {
    const poems = Array.from({ length: 100 }, (_, id) => ({ id, title: String(id) }));
    ky.get.mockReturnValueOnce({ json: async () => poems });
    render(<VibesPage />);
    const button = await screen.findByRole('button', { name: tags[0].title });
    fireEvent.click(button);
    const initial = await screen.findAllByRole('article');
    expect(initial.length).toBeLessThan(poems.length);
    act(() => onIntersect([{ isIntersecting: true }]));
    expect(screen.getAllByRole('article').length).toBeGreaterThan(initial.length);
    expect(ky.get).toHaveBeenCalledTimes(2);
    fireEvent.click(button);
    expect(screen.queryByRole('article')).toBeNull();
  } finally {
    window.IntersectionObserver = originalObserver;
  }
});
