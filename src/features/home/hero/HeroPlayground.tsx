"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { HeroModel } from "./heroModels";

/** Types the selected model's id into the snippet, one character at a time. */
function useTypedSlug(slug: string) {
  const [typed, setTyped] = useState(slug);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (reduced) return;
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      setTyped(slug.slice(0, i));
      if (i >= slug.length) window.clearInterval(id);
    }, 24);
    return () => window.clearInterval(id);
  }, [slug, reduced]);

  const text = reduced ? slug : typed;
  return { text, typing: text !== slug };
}

export function HeroPlayground({ model }: { model: HeroModel }) {
  const { text, typing } = useTypedSlug(model.slug);

  return (
    <div className="nh-play">
      <div className="nh-play-bar">
        <span className="nh-play-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <span className="nh-play-crumbs">
          Token Factory <span aria-hidden="true">/</span> Playground
        </span>
        <span className="nh-play-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/Asset%201.png" alt="NeoCloudz" />
        </span>
        <span className="nh-play-live">
          <span className="nh-play-live-dot" aria-hidden="true" />
          Live
        </span>
      </div>

      <div className="nh-play-body">
        <p className="nh-play-title">
          One API.
          <br />
          <span>Six open models.</span>
        </p>

        <div className="nh-play-code">
          <span className="nh-play-tab">Python</span>
          <pre aria-label={`Python example calling ${model.name}`}>
            <code>
              <Line n={1}>
                <K>from</K> openai <K>import</K> OpenAI
              </Line>
              <Line n={2} />
              <Line n={3}>client = OpenAI()</Line>
              <Line n={4}>
                resp = client.chat.completions.<F>create</F>(
              </Line>
              <Line n={5}>
                {"    "}model=
                <S>
                  &quot;{text}
                  {typing && <span className="nh-caret" aria-hidden="true" />}
                  &quot;
                </S>
                ,
              </Line>
              <Line n={6}>
                {"    "}messages=[{"{"}
                <S>&quot;role&quot;</S>: <S>&quot;user&quot;</S>, <S>&quot;content&quot;</S>:{" "}
                <S>&quot;Hello, NeoCloudz!&quot;</S>
                {"}"}],
              </Line>
              <Line n={7}>)</Line>
            </code>
          </pre>
        </div>
      </div>
    </div>
  );
}

function Line({ n, children }: { n: number; children?: ReactNode }) {
  return (
    <span className="nh-code-line">
      <span className="nh-code-n" aria-hidden="true">
        {n}
      </span>
      <span className="nh-code-t">{children}</span>
    </span>
  );
}

const K = ({ children }: { children: ReactNode }) => <span className="nh-tk-k">{children}</span>;
const F = ({ children }: { children: ReactNode }) => <span className="nh-tk-f">{children}</span>;
const S = ({ children }: { children: ReactNode }) => <span className="nh-tk-s">{children}</span>;
