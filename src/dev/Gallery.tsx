import { useState } from 'react';
import { Diagram } from '../diagrams/Diagram';
import { icons } from '../diagrams/icons';
import { samples } from '../diagrams/samples';
import { type Answer, QuestionView } from '../lessons/questions/QuestionView';
import type { Question } from '../lessons/schema';
import '../lessons/lessons.css';
import './gallery.css';
import { questionSamples } from './questionSamples';

function SampleQuestion({ question }: { question: Question }) {
  const [answer, setAnswer] = useState<Answer>();
  return (
    <section className="card sample-question" data-topic="world" aria-label={question.id}>
      <QuestionView question={question} answer={answer} onAnswer={setAnswer} />
    </section>
  );
}

/** Development only. The production build leaves this page out. */
export default function Gallery() {
  return (
    <main className="screen">
      <h1>Gallery</h1>
      {Object.entries(samples).map(([name, [short, long]], i) => (
        <section key={name} data-topic={['business', 'mind', 'world', 'books'][i % 4]} className="sample">
          <h2>{name}: short</h2>
          <Diagram card={short} />
          <h2>{name}: longest</h2>
          <Diagram card={long} />
        </section>
      ))}
      {questionSamples.map((question) => (
        <SampleQuestion key={question.id} question={question} />
      ))}
      <h2>Icons</h2>
      <div className="sample-icons">
        {Object.entries(icons).map(([name, icon]) => (
          <svg key={name} viewBox="0 0 24 24" className="line-icon" aria-label={name}>
            {icon}
          </svg>
        ))}
      </div>
    </main>
  );
}
