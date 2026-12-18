import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LearnControls, LearnIcon } from './Learn/Learn';
import Author from './Author/Author';
import Body from './Body/Body';
import Date from './Date/Date';
import Epigraph from './Epigraph/Epigraph';
import './Stih.css'
import Title from './Title/Title';
import { forwardRef } from 'react';
import Like from './Like/Like';

const Stih = forwardRef((props, ref) => {
  const [mode, setMode] = useState(0);
  return (
    <div ref={ref} className="stih">
        <Author id={props.stih.author.id} author={props.stih.author.name} authorImg={props.stih.author.photo}/>
        <Title id={props.stih.id} title={props.stih.title}/>
        <Epigraph epigraph={props.stih.epigraph}/>
        <Body body={props.stih.body} highlight={props.highlight} learnMode={props.learning ? mode : undefined}/>
        <Date date={props.stih.createdAt} />
        <div className="stih-actions">
          {props.learning && <LearnControls mode={mode} onChange={setMode} />}
          <Like key={props.stih.id} id={props.stih.id} stih={props.stih} initiallyLiked={props.initiallyLiked}>
            {!props.learning && (
              <Link className="learn-action learn-entry" to={`/stih/${props.stih.id}?learn=1`}
                state={props.learnFromFavorites ? { readSavedPoemOnly: true } : undefined}
                aria-label="Учить наизусть" title="Учить наизусть">
                <LearnIcon />
              </Link>
            )}
          </Like>
        </div>
    </div>
  );
}
)

export default Stih;
