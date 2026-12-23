import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { writingArticlesData } from "../data/writingArticles";
import { techArticlesData } from "../data/techArticles";
import { projectsList } from "../data/siteData";
import { Relics } from "./Relics";
import { getCategoryLabel } from "../utils/helpers";
import { mountSky } from "./realmSky";
import "./realm.css";

const worlds = [
  { title: "人间", name: "Reality", path: "/bookshelf", hint: "书架与电台" },
  { title: "梦境", name: "Dreams", path: "/realm/dreams", hint: "随笔与诗词" },
  { title: "万象", name: "Cosmos", path: "/realm/cosmos", hint: "项目与半学系列" },
];
const series = [...new Set(techArticlesData.map(item => item.category))].map(category => ({
  category, items: techArticlesData.filter(item => item.category === category)
    .sort((a,b) => a.file.localeCompare(b.file,"zh",{numeric:true})),
}));
const galleries = {
  "/realm/dreams": writingArticlesData.filter(item => item.category !== "reading")
    .sort((a,b) => b.date.localeCompare(a.date)),
  "/realm/cosmos": projectsList,
};

export function Realm() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const scene = useRef(null);
  const timer = useRef(null);
  const [leaving, setLeaving] = useState(false);
  const selected = worlds.findIndex(w => w.path === pathname);
  const works = galleries[pathname];
  useDocumentTitle((works ? worlds[selected].title + " · " : "") + "半境 — Halface");

  useEffect(() => {
    const el = scene.current;
    const dispose = mountSky(el,selected);
    function escape(event) {
      if (event.key === "Escape" && !el.parentElement.querySelector("dialog[open]")) navigate(works ? "/realm" : "/face");
    }
    window.addEventListener("keydown",escape);
    return () => {
      clearTimeout(timer.current);
      window.removeEventListener("keydown",escape);
      dispose();
    };
  }, [selected,works,navigate]);

  function enter(index) {
    const el = scene.current;
    if (leaving || el.dataset.dragging) return;
    const dest = worlds[index].path;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return navigate(dest);
    const box = el.querySelectorAll(".world")[index].getBoundingClientRect();
    el.style.setProperty("--dx", innerWidth/2 - box.left - box.width/2 + "px");
    el.style.setProperty("--dy", innerHeight/2 - box.top - box.width/2 + "px");
    setLeaving(true);
    timer.current = setTimeout(() => navigate(dest),850);
  }

  return (
    <section className={`realm${works ? " gallery" : ""}${leaving ? " leaving" : ""}`}>
      <div className="realm-space" ref={scene}>
        <canvas className="sky-dust" aria-hidden="true" />
        {!works && <canvas className="gravity-dust" aria-hidden="true" />}
        {worlds.map(({title,name,hint},i) => (
          <button type="button" key={name} className={`world planet-${i}`}
            hidden={!!works && selected !== i} disabled={!!works}
            onClick={() => enter(i)} aria-label={`${title} · ${hint}`}>
            <canvas aria-hidden="true" />
            {!works && <span className="world-label">
              <strong>{title}</strong><small>{name}</small><em>{hint} ↗</em>
            </span>}
          </button>
        ))}
      </div>
      {!works && <Relics />}
      <header>
        <h1>半境<small>Somewhere in Between</small></h1>
        <Link to={works ? "/realm" : "/face"}>←&emsp;{works ? "返回半境" : "返回现实"}</Link>
      </header>
      {works ? (
        <article className="exhibition">
          <small>{worlds[selected].name}&emsp; /&emsp;{worlds[selected].hint}</small>
          <h2>{worlds[selected].title}</h2>
          {selected === 2 && <h3 className="collection-name">独立项目</h3>}
          {works.map((item,i) => (
            <Link key={item.file || item.id} to={item.file ? "/article/"+item.file : "/fun?project="+item.id}>
              <small>{String(i+1).padStart(2,"0")}</small>
              <div><h3>{item.title}</h3><p>{item.desc || item.description}</p></div>
              <span>↗</span>
            </Link>
          ))}
          {selected === 2 && <>
            <h3 className="collection-name">半学 · 系列集</h3>
            {series.map(({category,items}) => (
              <details key={category}>
                <summary>{getCategoryLabel(category)} <small>{items.length} 篇</small></summary>
                {items.map((item,i) => <Link key={item.file} to={"/article/"+item.file}>
                  <small>{String(i+1).padStart(2,"0")}</small>{item.title}<span>↗</span>
                </Link>)}
              </details>
            ))}
          </>}
        </article>
      ) : (
        <footer>
          <span>拖动探索&emsp;·&emsp;点击星球进入</span>
          <button onClick={() => enter(Math.floor(Math.random()*worlds.length))}>随机漫游&emsp;↗</button>
        </footer>
      )}
    </section>
  );
}
