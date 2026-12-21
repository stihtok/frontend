import { fireEvent, render, screen } from "@testing-library/react";
import PoemFeed from "./PoemFeed";

const originalCSS = window.CSS;
const originalMatchMedia = window.matchMedia;

beforeEach(() => {
  jest.useFakeTimers();
  window.CSS = { supports: () => true };
  window.matchMedia = () => ({ matches: false });
});

afterEach(() => {
  jest.useRealTimers();
  window.CSS = originalCSS;
  window.matchMedia = originalMatchMedia;
});

function setupFeed() {
  render(<PoemFeed><nav /><article /></PoemFeed>);
  const feed = screen.getByRole("main");
  feed.scrollBy = jest.fn(({ top }) => { feed.scrollTop += top; });
  feed.style.lineHeight = "24px";
  Object.defineProperty(feed, "clientHeight", { value: 800 });
  return feed;
}

test.each([
  [0, 100, 100],
  [1, -3, -72],
  [2, 1, 800],
])("Firefox wheel mode %i converts distances to pixels", (deltaMode, deltaY, top) => {
  const feed = setupFeed();
  const allowed = fireEvent.wheel(screen.getByRole("article"), { deltaMode, deltaY });
  expect(allowed).toBe(false);
  expect(feed.scrollBy).toHaveBeenCalledTimes(1);
  expect(feed.scrollBy).toHaveBeenCalledWith({ top, behavior: "instant" });
});

test("a burst turns one page smoothly and restores CSS snapping", () => {
  const feed = setupFeed();
  feed.scrollBy.mockImplementation(() => { feed.scrollTop = 810; });
  fireEvent.wheel(feed, { deltaY: 100 });
  expect(feed.scrollTop).toBe(0);
  jest.advanceTimersByTime(80);
  expect(feed.scrollTop).toBeGreaterThan(0);
  expect(feed.scrollTop).toBeLessThan(810);
  fireEvent.wheel(feed, { deltaY: 100 });
  jest.advanceTimersByTime(120);
  expect(feed.scrollBy).toHaveBeenCalledTimes(1);
  expect(feed.scrollTop).toBe(810);
  expect(feed.style.scrollSnapType).toBe("");
});

test("fast wheel ticks within a long poem travel the full distance", () => {
  const feed = setupFeed();
  for (let i = 0; i < 7; i++) {
    fireEvent.wheel(feed, { deltaY: 100 });
    jest.advanceTimersByTime(30);
  }
  jest.advanceTimersByTime(100);
  expect(feed.scrollTop).toBe(700);
});

test("reversing a page turn goes back immediately", () => {
  const feed = setupFeed();
  feed.scrollBy.mockImplementation(({ top }) => { feed.scrollTop += Math.sign(top) * 810; });
  fireEvent.wheel(feed, { deltaY: 100 });
  jest.advanceTimersByTime(80);
  fireEvent.wheel(feed, { deltaY: -100 });
  jest.advanceTimersByTime(200);
  expect(feed.scrollTop).toBe(0);
  expect(feed.style.scrollSnapType).toBe("");
});

test("menu, zoom and horizontal scrolling stay native", () => {
  const feed = setupFeed();
  fireEvent.wheel(screen.getByRole("navigation"), { deltaY: 100 });
  fireEvent.wheel(feed, { deltaY: 100, ctrlKey: true });
  fireEvent.wheel(feed, { deltaY: 100, shiftKey: true });
  fireEvent.wheel(feed, { deltaY: 5, deltaX: 100 });
  expect(feed.scrollBy).not.toHaveBeenCalled();
});

test("respects changes to the reduced motion preference", () => {
  const preference = { matches: false };
  window.matchMedia = () => preference;
  const feed = setupFeed();
  preference.matches = true;
  expect(fireEvent.wheel(feed, { deltaY: 100 })).toBe(true);
  expect(feed.scrollBy).not.toHaveBeenCalled();
});

test("other engines keep native snapping", () => {
  window.CSS = { supports: () => false };
  const feed = setupFeed();
  expect(fireEvent.wheel(feed, { deltaY: 100 })).toBe(true);
  expect(feed.scrollBy).not.toHaveBeenCalled();
});
