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
import { paintCabinet, paintBinding } from "../room/cabinet";
import { fixtures, startRoom } from "../room/game";
import { currentPeriod, periods } from "../room/weather";
import roomArt from "../assets/pixel-study.png";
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

const heights=[81,73,77,70,84,79,76,82];

function Library(){
  const [current,setCurrent]=useState(null);
  const lastBook=useRef(null);
  const back=useRef(null);
  useEffect(()=>{
    const button=current?back.current:lastBook.current;
    button?.focus({preventScroll:true});
    if(button) button.closest(".room-sheet").scrollTop=0;
  },[current]);
  return <div className="library">
    <div hidden={!!current} className="pixel-cabinet">
      <canvas ref={paintCabinet} width="240" height="220" aria-hidden="true"/>
      {SHELVES.map((shelf,row)=>
        <div className="shelf-volumes" key={shelf.label} role="group" aria-label={row?"半学":"半文与半趣"}>
          {shelf.books.map((book,i)=>{
            const id=row*4+i;
            const count=bookItems(book).length;
            return <button key={book.category} className="volume"
              style={{height:heights[id]/.88+"%"}}
              aria-label={book.title+" · "+count+(book.kind==="project"?" 个项目":" 篇")}
              onClick={e=>{lastBook.current=e.currentTarget;setCurrent(book);}}>
              <canvas ref={node=>paintBinding(node,id)} width="30" height="88" aria-hidden="true"/>
              <strong>{book.title}</strong>
              <span>{count}</span>
            </button>;
          })}
        </div>)}
    </div>
    {current && <div className="volume-pages" onKeyDown={event=>{
      if(event.key==="Escape"){event.preventDefault();setCurrent(null);}
    }}>
      <div>
        <button ref={back} onClick={()=>setCurrent(null)}>← 放回书架</button>
        <strong>{current.title} · 目录</strong>
      </div>
      {bookItems(current).map(item=>
        <Link key={item.target} to={item.target}>{item.title}<small>{item.date || item.readTime} ↗</small></Link>)}
    </div>}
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
  useDocumentTitle("半城 · 人间 — Halface");
  const music=useMusicPlayer();
  const modal=useRef(null);
  const canvas=useRef(null);
  const controls=useRef({});
  const [active,setActive]=useState(null);
  const [lamp,setLamp]=useState(true);
  const [rain,setRain]=useState(true);
  const [guide,setGuide]=useState(false);
  const [period,setPeriod]=useState(null);
  const [ready,setReady]=useState(false);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    const art=new Image();
    let dispose;
    art.onload=()=>{
      dispose=startRoom(canvas.current,art,controls);
      setReady(true);
    };
    art.onerror=()=>setFailed(true);
    art.src=roomArt;
    return ()=>{art.onload=null;art.onerror=null;dispose?.();};
  },[]);
  function activateObject(index){
    if(index===1){setLamp(!lamp);return lamp?"熄灯了。":"灯亮了。";}
    if(index===2){setRain(!rain);return rain?"雨停了。":"成都又下雨了。";}
    if(index===6) return "呼噜噜……";
    if(index===7) return "炉火正暖。";
    if(index===8){
      const next=period===3?null:((period??currentPeriod())+1)%4;
      setPeriod(next);
      return next===null?"回到现在":"一觉醒来，已是"+periods[next];
    }
    if(index===10) return "靠一会儿，听听窗外。";
    if(index===9){window.location.hash="/realm";return;}
    setActive(index);
    modal.current.showModal();
  }
  function label(i){
    if(i===1) return lamp?"熄灯":"开灯";
    if(i===2) return rain?"停雨":"落雨";
    if(i===8 && period===3) return "回到现在";
    return fixtures[i][0];
  }
  useEffect(()=>{
    Object.assign(controls.current,{action:activateObject,label,lamp,rain,period,
      paused:()=>guide||modal.current.open,playing:music.isPlaying});
  });
  function visit(i){
    setGuide(false);
    if(!ready) activateObject(i);
    else controls.current.go?.(i);
  }
  return <section className="study-room">
    <header>
      <h1>半城 <span>人间小屋</span></h1>
      <Link to="/realm">← 返回半境</Link>
    </header>
    <div className="game-frame">
      <canvas ref={canvas} tabIndex={0} aria-label="像素小屋。点击地面移动，点击家具互动。方向键或 WASD 移动，E 互动。"/>
      {!ready && <p>{failed?"地图加载失败，可从物件菜单访问书房。":"正在推开木门…"}</p>}
    </div>
    <footer>
      <RoomClock/>
      <span className="key-hint">方向键 / WASD 移动&emsp;·&emsp;E 互动&emsp;·&emsp;点击寻路</span>
      <span className="touch-hint">滑动看房间 · 点按行走</span>
      {music.isPlaying && <button className="playing" onClick={()=>visit(5)}>♫ {music.playlist[music.currentIndex].title}</button>}
      <button className="guide-toggle" aria-expanded={guide} onClick={()=>setGuide(!guide)}>{guide?"收起 ×":"物件 ＋"}</button>
    </footer>
    {guide && <nav aria-label="房间物件" onKeyDown={e=>{if(e.key==="Escape")setGuide(false);}}>
      {fixtures.map(([name],i)=><button key={name} onClick={()=>visit(i)}>{label(i)}</button>)}
    </nav>}
    <dialog className="room-panel" data-item={active} ref={modal} aria-label={fixtures[active]?.[0]}
      onClick={e=>{if(e.target===modal.current) modal.current.close();}} onClose={()=>setActive(null)}>
      <div>
        <div className="room-bar">
          <i aria-hidden="true"/>
          <h2>{fixtures[active]?.[0]}</h2>
          <button aria-label="关闭" onClick={()=>modal.current.close()}>×</button>
        </div>
        <div className="room-sheet">
        {active===0 && <Library/>}
        {active===3 && <Mailbox future/>}
        {active===4 && <><small>翻开这一页，给来过小屋的人留句话吧。</small><GiscusComments theme="light"/></>}
        {active===5 && <RadioPlayer {...music}/>}
        </div>
      </div>
    </dialog>
  </section>;
}
