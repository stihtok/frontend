import "./MainApp.css";
import { useState, useEffect } from "react";
import Stih from "./Stih/Stih";
import Container from "react-bootstrap/Container";
import Row from "react-bootstrap/Row";
import Col from "react-bootstrap/Col";
import "bootstrap/dist/css/bootstrap.min.css";
import Loading from "./Loading";
import ky from "ky";
import { useParams } from "react-router-dom";
import BackButton from "./Parts/BackButton";
import Navigation from "./Parts/Navigation";
import {Helmet} from "react-helmet";
import { useLocation } from "react-router-dom";
import Animation from "./Animation";
import { db } from "./db";
import ErrorPage from "./error-page";

function SinglePage() {

  let { stihId } = useParams()
  const [loaded, setLoaded] = useState(null);
  const stih = loaded?.stih;
  let [isLoading, setIsLoading] = useState(true);
  const location = useLocation();
  const learning = new URLSearchParams(location.search).get("learn") === "1";
  const readSavedPoemOnly = learning && location.state?.readSavedPoemOnly === true;

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setLoaded(null);
    async function load() {
      try {
        let cached;
        try {
          cached = await db.likes.get({ stihId: Number(stihId) });
          if (!cached?.stih) cached = (await db.likes.get({ stihId })) ?? cached;
        } catch (error) {
          // Reading a poem still works when local storage is unavailable.
        }
        let result = cached?.stih ?? null;
        if (!result && !readSavedPoemOnly) {
          result = await ky.get("/api/stih/" + stihId, { timeout: 20000 }).json();
        }
        if (!cancelled) setLoaded({ stih: result, initiallyLiked: Boolean(cached) });
      } catch (error) {
        console.log(error);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [stihId, readSavedPoemOnly]);

  function MetaTags() {
    if (!isLoading && stih) {
      return(
        <Helmet>
        <meta property="og:type" content="article" />
        <meta property="og:title" content={stih.title} />
        <meta property="og:description" content={stih.author.name} />
        <meta property="og:image" content={stih.author.photo} />

        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content={stih.title} />
        <meta name="twitter:description" content={stih.author.name} />
        <meta name="twitter:image" content={stih.author.photo} />

        <meta name="description" content={stih.title} />
      </Helmet>
      )
    } else {
      return
    }
  }


  return (
    
    <div className="Single">
      <MetaTags />
      <Container fluid>
        <Navigation />
        <BackButton />
        <Animation>
        <Row className="justify-content-center">
          <Col xs="auto">
            {isLoading ? <Loading /> : stih ? (
              <Stih key={`${stihId}-${location.search}`} stih={stih} learning={learning} initiallyLiked={loaded.initiallyLiked} />
            ) : readSavedPoemOnly ? (
              <p className="message center">Сохранённый текст недоступен. Попробуйте открыть стихотворение заново из «Уголков».</p>
            ) : <ErrorPage />}
          </Col>
        </Row>
        </Animation>
      </Container>
    </div>
  );
}

export default SinglePage;
