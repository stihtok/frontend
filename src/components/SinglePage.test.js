import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ky from 'ky';
import { db } from './db';
import SinglePage from './SinglePage';

jest.mock('ky', () => ({ get: jest.fn() }));
jest.mock('./db', () => ({ db: { likes: { get: jest.fn() } } }));
jest.mock('./Stih/Stih', () => ({ stih, learning }) => learning && stih.body);
jest.mock('./Parts/Navigation', () => () => null);
jest.mock('./Parts/BackButton', () => () => null);
jest.mock('./Animation', () => ({ children }) => children);

const poem = { title: 'Стихотворение', body: 'Сохранённые строки', author: { name: 'Автор' } };

function openLearningPage(state) {
  render(
    <MemoryRouter initialEntries={[{ pathname: '/stih/42', search: '?learn=1', state }]}>
      <Routes>
        <Route path="/stih/:stihId" element={<SinglePage />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => jest.resetAllMocks());

test('learning from Favorites reads the saved text without a network request', async () => {
  db.likes.get.mockResolvedValue({ stih: poem });
  openLearningPage({ readSavedPoemOnly: true });
  expect(await screen.findByText(poem.body)).toBeTruthy();
  expect(db.likes.get).toHaveBeenCalledWith({ stihId: 42 });
  expect(ky.get).not.toHaveBeenCalled();
});

test('a missing saved text from Favorites does not fall back to the API', async () => {
  db.likes.get.mockResolvedValue(undefined);
  openLearningPage({ readSavedPoemOnly: true });
  expect(await screen.findByText(/Сохранённый текст недоступен/)).toBeTruthy();
  expect(ky.get).not.toHaveBeenCalled();
});

test('a direct learning link still works without a saved copy', async () => {
  db.likes.get.mockResolvedValue(undefined);
  ky.get.mockReturnValue({ json: async () => poem });
  openLearningPage();
  expect(await screen.findByText(poem.body)).toBeTruthy();
  expect(ky.get).toHaveBeenCalledWith('/api/stih/42', { timeout: 20000 });
});
