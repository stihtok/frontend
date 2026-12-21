import PoemFeed from "./PoemFeed";
import { memo, startTransition, useEffect, useRef, useState } from "react";
import { db } from "./db";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Container from "react-bootstrap/Container";
import Row from "react-bootstrap/Row";
import Col from "react-bootstrap/Col";
import "bootstrap/dist/css/bootstrap.min.css";
import ky from "ky";
import BackButton from "./Parts/BackButton";
import Navigation from "./Parts/Navigation";
import ErrorPage from "./error-page";
import Loading from "./Loading";
import Animation from "./Animation";
import "./VibesPage.css";
import Stih from "./Stih/Stih";

const moodColors = {
  драматичное: "#c75a78",
  ироничное: "#b1ce65",
  торжественное: "#dfa849",
  меланхоличное: "#9986cc",
  радостное: "#ffda62",
  спокойное: "#66cbb6",
  оптимистичное: "#ff9966",
  романтическое: "#f589af",
  грустное: "#7099d6",
  веселое: "#50d2ef",
};
const defaultColors = ["#ffb6a0", "#ffaccc", "#96e3ff", "#ffb8b8"];

function moodColor(tag) {
  const name = tag.title.trim().toLowerCase().replace(/ё/g, "е");
  return moodColors[name] ?? defaultColors[tag.id % defaultColors.length];
}

function VibeGradient({ colors }) {
  const reducedMotion = useReducedMotion();
  const moving = colors.length > 1 && !reducedMotion;
  // Start and end on the newest pair for immediate feedback and a seamless loop.
  const stops = moving ? [...colors.slice(-2), ...colors] : colors;
  const background = stops.length === 1 ? stops[0] : `linear-gradient(90deg, ${stops.join(", ")})`;

  return (
    <div className="vibe-background" aria-hidden="true">
      <AnimatePresence initial={false}>
        <motion.div
          key={colors.join("-")}
          className={moving ? "vibe-strip moving" : "vibe-strip"}
          style={{
            background,
            width: moving ? `${(colors.length + 1) * 100}%` : "100%",
            "--vibe-shift": `-${100 * colors.length / (colors.length + 1)}%`,
            animationDuration: `${colors.length * 9}s`,
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.8, ease: "easeOut" }}
        />
      </AnimatePresence>
    </div>
  );
}

const batchSize = 6;
const VibePoem = memo(Stih);

function VibeFeed({ query, onError }) {
  const [poems, setPoems] = useState(null);
  const [limit, setLimit] = useState(batchSize);
  const lastRow = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    ky.get(`/api/tags/query?${query}`, { timeout: 20000, signal })
      .json()
      .then(response => {
        if (!signal.aborted) startTransition(() => setPoems(response));
      })
      .catch(() => {
        if (!signal.aborted) onError(true);
      });

    return () => controller.abort();
  }, [query, onError]);

  // The API returns the entire selection. Mount only the poems near the reader.
  useEffect(() => {
    const row = lastRow.current;
    if (!row || limit >= poems.length) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      startTransition(() => setLimit(limit + batchSize));
    }, { root: row.closest(".App"), rootMargin: "0px 0px 1200px" });

    observer.observe(row);
    return () => observer.disconnect();
  }, [poems, limit]);

  if (!poems) return <Loading />;

  return poems.slice(0, limit).map((stih, index) => (
    <Animation key={stih.id}>
      <Row ref={index === limit - 1 ? lastRow : null} className="justify-content-center page">
        <Col xs="auto">
          <VibePoem stih={stih} />
        </Col>
      </Row>
    </Animation>
  ));
}

function VibesPage() {
  const [vibes, setVibes] = useState([]);
  const [selectedVibes, setSelectedVibes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const query = selectedVibes.map(id => `q=${id}`).join("&");
  const selectedColors = selectedVibes
    .map(id => vibes.find(tag => tag.id === id))
    .filter(Boolean)
    .map(moodColor);
  const colors = selectedColors.length ? selectedColors : defaultColors;

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    Promise.all([
      ky.get("/api/tags/", { timeout: 20000, signal }).json(),
      db.selectedVibes.orderBy("id").toArray().catch(() => []),
    ]).then(([tags, saved]) => {
      if (signal.aborted) return;
      setVibes(tags);
      setSelectedVibes(saved.map(row => row.vibeId));
      setIsLoading(false);
    }).catch(() => {
      if (!signal.aborted) setIsError(true);
    });

    return () => controller.abort();
  }, []);

  if (isError) return <ErrorPage />;

  async function handleTagClick(vibeId) {
    setSelectedVibes(prev => prev.includes(vibeId)
      ? prev.filter(id => id !== vibeId)
      : [...prev, vibeId]
    );

    try {
      // Keep consecutive taps in order even when the previous write is pending.
      await db.transaction("rw", db.selectedVibes, async () => {
        const saved = await db.selectedVibes.get({ vibeId });
        if (saved) {
          await db.selectedVibes.delete(saved.id);
        } else {
          await db.selectedVibes.add({ vibeId });
        }
      });
    } catch {
      // The selection still works without local storage.
    }
  }

  return (
    <PoemFeed className="vibes-page">
      <BackButton />
      <Navigation />
      <Container fluid>
      <Animation>
        <Row id="start" className="justify-content-center animated vibes center">
          <VibeGradient colors={colors} />
          <Col xs="auto" md="5" lg="4" xl="5">
              {vibes.map((tag) => {
                return (
                  <button
                    type="button"
                    key={tag.id}
                    onClick={() => handleTagClick(tag.id)}
                    className={`tag ${selectedVibes.includes(tag.id) ? 'selected' : ''}`}
                    aria-pressed={selectedVibes.includes(tag.id)}
                  >
                    {tag.title}
                  </button>
                )
              })
            }
          </Col>
        </Row>
        {isLoading && <Loading />}
        {query && <VibeFeed key={query} query={query} onError={setIsError} />}
        </Animation>
      </Container>
    </PoemFeed>
  );
}

export default VibesPage;
