import "./MainApp.css";
import { useState, useEffect } from "react";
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
          transition={{ duration: reducedMotion ? 0 : 0.8, ease: "easeInOut" }}
        />
      </AnimatePresence>
    </div>
  );
}

function VibesPage() {
  let [vibes, setVibes] = useState([]);
  let [selectedVibes, setSelectedVibes] = useState([]);
  let [vibeStihs, setVibeStihs] = useState([]);
  let [isLoading, setIsLoading] = useState(true);
  let [isError, setIsError] = useState(false);
  const selectedColors = selectedVibes
    .map(id => vibes.find(tag => tag.id === id))
    .filter(Boolean)
    .map(moodColor);
  const colors = selectedColors.length ? selectedColors : defaultColors;

  useEffect(() => {
    async function loadSelectedVibes() {
      try {
        const rows = await db.selectedVibes.orderBy("id").toArray();
        const ids = rows.map(r => r.vibeId);
        setSelectedVibes(ids);
      } catch (e) {
        // ignore db errors
      }
    }
    loadSelectedVibes();
  }, []);

  useEffect(() => {
    setIsLoading(true);
    ky
      .get("/api/tags/", { timeout: 20000 })
      .json()
      .then((response) => {
        setVibes(response);
      })
      .finally(() => setIsLoading(false))
      .catch((error) => {
        console.log(error);
        setIsError(true);
      });
  }, []);

  useEffect(() => {
    if (selectedVibes.length === 0) {
        setVibeStihs([]);
        return;
    }
    setIsLoading(true);
    const queryParams = selectedVibes.map(vibeId => `q=${vibeId}`).join('&');
    const url = `/api/tags/query?${queryParams}`;
    console.log(url);
    ky
      .get(url, { timeout: 20000 })
      .json()
      .then((response) => {
        setVibeStihs(response);
      })
      .finally(() => setIsLoading(false))
      .catch((error) => {
        console.log(error);
        setIsError(true);
      });
  }, [selectedVibes]);


  if (isError) return <ErrorPage />

  async function handleTagClick(vibeId) {
    setSelectedVibes(prev => {
      if (prev.includes(vibeId)) {
        return prev.filter(id => id !== vibeId);
      } else {
        return [...prev, vibeId];
      }
    });
    try {
      const exists = await db.selectedVibes.get({ vibeId });
      if (exists) {
        await db.selectedVibes.where("vibeId").equals(vibeId).delete();
      } else {
        await db.selectedVibes.add({ vibeId });
      }
    } catch (e) {
      // ignore db errors
    }
  }

  function Feed() {
    return (
      vibeStihs.map((stih) => {
        return (
          <Animation key={stih.id}>
          <Row className="justify-content-center page">
            <Col xs="auto">
              <Stih stih={stih} />
            </Col>
          </Row>
          </Animation>
        )
      })
    )
  }

  return (
    <div className="App vibes-page">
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
        {isLoading ? <Loading /> : <Feed />}
        </Animation>
      </Container>
    </div>
  );
}

export default VibesPage;
