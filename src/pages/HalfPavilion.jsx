import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useMusicPlayer } from "../hooks/useMusicPlayer";
import { RadioPlayer } from "../components/RadioPlayer";
import { techArticlesData } from "../data/techArticles";
import { writingArticlesData } from "../data/writingArticles";
import { projectsList } from "../data/siteData";
import { GiscusComments } from "../components/GiscusComments";
import { Mailbox } from "./Relics";
import "./studyRoom.css";

const SHELVES = [
  {
    label: "半文",
    books: [
      { kind: "article", category: "thinking", title: "半思", source: writingArticlesData },
      { kind: "article", category: "reading", title: "半读", source: writingArticlesData },
      { kind: "article", category: "travel", title: "半游", source: writingArticlesData },
      { kind: "project", category: "fun", title: "半趣", source: projectsList },
    ],
  },
  {
    label: "半学",
    books: [
      { kind: "article", category: "ml", title: "机器学习", source: techArticlesData },
      { kind: "article", category: "modeling", title: "数学建模", source: techArticlesData },
      { kind: "article", category: "convex", title: "凸优化", source: techArticlesData },
      { kind: "article", category: "array", title: "阵列处理", source: techArticlesData },
    ],
  },
];

// 书里的内容：文章按序号升序；项目原样
function bookItems(book) {
  if (book.kind === "project") {
    return book.source.map((p) => ({
      title: p.title,
      desc: p.description,
      date: "",
      readTime: "查看详情",
      target: `/fun?project=${p.id}`,
    }));
  }
  return book.source
    .filter((a) => a.category === book.category)
    .sort((a, b) => {
      const na = parseInt(a.file.match(/(\d+)-/)?.[1] || 0, 10);
      const nb = parseInt(b.file.match(/(\d+)-/)?.[1] || 0, 10);
      return na - nb;
    })
    .map((a) => ({
      title: a.title,
      desc: a.desc,
      date: a.date,
      readTime: a.readTime,
      target: `/article/${a.file}`,
    }));
}

const objects = [
  ["藏书架", 9, 39], ["台灯", 34, 45], ["窗外", 62, 32],
  ["未来信箱", 23, 84], ["留言簿", 54, 80], ["收音机", 79, 67],
];
const drops = Array.from({length:94},(_,i)=>({
  left:(i*47.3)%100+"%", animationDelay:-(i%19)*.37+"s",
  animationDuration:1.1+(i%11)*.12+"s",
}));

function Library(){
  const [current,setCurrent]=useState(SHELVES[0].books[0]);
  return <div className="library">
    {SHELVES.map(shelf=>
      <div className="library-tabs" key={shelf.label}>
        {shelf.books.map(book=>
          <button key={book.category} aria-pressed={book===current} onClick={()=>setCurrent(book)}>{book.title}</button>)}
      </div>)}
    {bookItems(current).map(item=>
      <Link key={item.target} to={item.target}>{item.title}<small>{item.date || item.readTime} ↗</small></Link>)}
  </div>;
}

function RoomClock(){
  const [time,setTime]=useState(()=>new Date());
  useEffect(()=>{
    const timer=setInterval(()=>setTime(new Date()),1000);
    return ()=>clearInterval(timer);
  },[]);
  return <time>{time.toLocaleTimeString("zh-CN",{hour12:false})}</time>;
}

export function HalfPavilion() {
  useDocumentTitle("人间 · 半阁 — Halface");
  const music=useMusicPlayer();
  const modal=useRef(null);
  const panorama=useRef(null);
  const [active,setActive]=useState(null);
  const [lamp,setLamp]=useState(true);
  const [rain,setRain]=useState(true);
  const [guide,setGuide]=useState(false);
  useEffect(()=>{
    const el=panorama.current;
    function center(){el.scrollLeft=(el.scrollWidth-el.clientWidth)*.5;}
    center();
    window.addEventListener("resize",center);
    return ()=>window.removeEventListener("resize",center);
  },[]);
  function activateObject(index){
    setGuide(false);
    if(index===1) return setLamp(!lamp);
    if(index===2) return setRain(!rain);
    setActive(index);
    modal.current.showModal();
  }
  function label(i){
    if(i===1) return lamp?"熄灯":"开灯";
    if(i===2) return rain?"停雨":"落雨";
    return objects[i][0];
  }
  return <section className={`study-room${lamp?"":" midnight"}${guide?" guided":""}`}>
    <div className="room-scroll" ref={panorama}>
      <div className="room-panorama">
        <div className="room-art"/>
        {rain && <div className="room-rain" aria-hidden="true">
          {drops.map((style,i)=><i key={i} style={style}/>)}
        </div>}
        {objects.map(([title,left,top],index)=>
          <button key={title} aria-label={label(index)} className="room-spot"
            style={{left:left+"%",top:top+"%"}} onClick={()=>activateObject(index)}>
            <span>{label(index)}</span>
          </button>)}
      </div>
    </div>
    <header>
      <h1>人间 <span>半阁</span></h1>
      <Link to="/realm">←&emsp;返回半境</Link>
    </header>
    <footer>
      <RoomClock/>
      {music.isPlaying && <button onClick={()=>activateObject(5)}>♫ {music.playlist[music.currentIndex].title}</button>}
      <button aria-expanded={guide} onClick={()=>setGuide(!guide)}>{guide?"收起 ×":"探索书房 ＋"}</button>
    </footer>
    {guide && <nav aria-label="房间物件">
      {objects.map(([name],i)=><button key={name} onClick={()=>activateObject(i)}>{label(i)}</button>)}
    </nav>}
    <dialog className="signal-panel room-panel" ref={modal} aria-label={objects[active]?.[0]}
      onClick={e=>{if(e.target===modal.current) modal.current.close();}} onClose={()=>setActive(null)}>
      <div>
        <button className="signal-close" aria-label="关闭" onClick={()=>modal.current.close()}>×</button>
        <h2>{objects[active]?.[0]}</h2>
        {active===0 && <Library/>}
        {active===3 && <Mailbox future/>}
        {active===4 && <><small>在半阁留下一句话 · Giscus</small><GiscusComments/></>}
        {active===5 && <RadioPlayer {...music}/>}
      </div>
    </dialog>
  </section>;
}
