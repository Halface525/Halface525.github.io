import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { writingArticlesData } from "../data/writingArticles";
import "./relics.css";

const objects = ["漂流瓶","流星","孤独的卫星","黑洞","一封信","旅行者号"];
const pick = items => items[Math.floor(Math.random()*items.length)];

function Voyage() {
  const [now,setNow] = useState(Date.now);
  useEffect(()=>{
    const timer=setInterval(()=>setNow(Date.now()),1000);
    return ()=>clearInterval(timer);
  },[]);
  const seconds=Math.max(0,Math.floor((now-Date.parse("2026-03-25T00:00:00+08:00"))/1000));
  const clock=[3600,60,1].map(n=>String(Math.floor(seconds/n)%(n===3600?24:60)).padStart(2,"0")).join(":");
  return <><p>从 2026 年 3 月 25 日出发，Halface 已航行</p>
    <strong className="voyage">{Math.floor(seconds/86400)} 天&emsp;{clock}</strong>
    <small>以首版发布日期为起点 · 北京时间</small></>;
}

function localDate(offset=0){
  const d=new Date();
  d.setDate(d.getDate()+offset);
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
}

export function Mailbox({ future = false }) { // eslint-disable-line react/prop-types
  const key=future?"halface-letters-v1":"halface-wishes-v1";
  const [records,setRecords]=useState([]);
  const [status,setStatus]=useState("");
  const [today,setToday]=useState(localDate);
  const [blocked,setBlocked]=useState(false);
  useEffect(()=>{
    function load(){
      try {
        const data=JSON.parse(localStorage.getItem(key)||"[]");
        if(!Array.isArray(data)) throw Error();
        setRecords(data);
        setBlocked(false);
      } catch { setBlocked(true); }
    }
    load();
    const id=setInterval(()=>setToday(localDate()),10000);
    window.addEventListener("storage",load);
    return ()=>{clearInterval(id);window.removeEventListener("storage",load);};
  },[key]);
  function save(event){
    event.preventDefault();
    const form=event.currentTarget;
    const text=form.elements.message.value.trim();
    if(!text) return setStatus("请先写下几句话。");
    const date=future?form.elements.date.value:localDate();
    if(future && date<=localDate()) return setStatus("请选择未来的日期。");
    try {
      const updated=[{date,text,created:localDate()},...JSON.parse(localStorage.getItem(key)||"[]")];
      localStorage.setItem(key,JSON.stringify(updated));
      setRecords(updated);
      setStatus(future?"已封存，到期后请回到这里拆信。":"流星收下了你的愿望。");
      form.reset();
    } catch {setStatus("保存失败，请复制文字后检查浏览器存储。");}
  }
  return <>
    <form onSubmit={save}>
      <textarea name="message" maxLength={future?5000:240} placeholder={future?"未来的我，见字如面。":"趁星光还在，许个愿吧。"} aria-label={future?"信件正文":"愿望"} required/>
      {future && <label>开信日期 <input name="date" required type="date" min={localDate(1)} defaultValue={localDate(365)}/></label>}
      <small>仅明文保存在此浏览器，清除站点数据会丢失。{future && "到期后在这里打开，不会发送邮件。"}</small>
      <button className="signal-action" disabled={blocked}>{future?"封好这封信":"许愿"}</button>
      <p role="status">{blocked?"无法读取本地记录，请检查浏览器设置。":status}</p>
    </form>
    {records.map(({text,date,created},i)=>future && date>today
      ? <p key={i}>✉&emsp;{date} 开启</p>
      : <details key={i}><summary>{created} · {future?"拆信":"查看愿望"}</summary><p>{text}</p></details>)}
  </>;
}

export function Relics(){
  const modal=useRef(null);
  const navigate=useNavigate();
  const [active,setActive]=useState(null);
  const [message,setMessage]=useState(null);
  const [passage,setPassage]=useState(null);
  useEffect(()=>{
    if(!message || (active!==0 && active!==2)) return;
    const controller=new AbortController();
    fetch("/"+message.file,{signal:controller.signal})
      .then(result=>{
        if(!result.ok) throw Error();
        return result.text();
      })
      .then(text=>{
        const paragraphs=text.replace(/^---[\s\S]*?\n---\s*/,"").split(/\r?\n\s*\r?\n/)
          .map(p=>p.trim().replaceAll("**",""))
          .filter(p=>p.length>=12 && p.length<=210 && !/^[#>!<`]|\]\(/.test(p));
        if(!controller.signal.aborted) setPassage(pick(paragraphs)||message.desc);
      })
      .catch(()=>{if(!controller.signal.aborted) setPassage(message.desc);});
    return ()=>controller.abort();
  },[active,message]);

  function open(index){
    if(index===3) return navigate("/face");
    if(index===0 || index===2){
      const choices=writingArticlesData.filter(item=>item!==message && (index===0 || item.date<"2026-01-01"));
      setPassage(null);
      setMessage(pick(choices));
    }
    setActive(index);
    if(!modal.current.open) modal.current.showModal();
  }
  return <>
    {objects.map((name,i)=>
      <button key={name} className={"relic relic-"+i} aria-label={name} onClick={()=>open(i)}>
        {i===1 || i===3
          ? <canvas width={i===1 ? 720 : 300} height={i===1 ? 720 : 300} aria-hidden="true"/>
          : <i aria-hidden="true"/>}
        <span>{name}</span>
      </button>)}
    <dialog ref={modal} className="signal-panel" aria-label={objects[active]}
      onClick={e=>{if(e.target===modal.current) modal.current.close();}} onClose={()=>setActive(null)}>
      <div>
        <button className="signal-close" aria-label="关闭" onClick={()=>modal.current.close()}>×</button>
        <h2>{objects[active]}</h2>
        {(active===0 || active===2) && message && <>
          <small>{active===2?"接收到旧日信号":"拾于星海"} · {message.date}</small>
          <blockquote aria-live="polite">{passage ?? "正在接收…"}</blockquote>
          <Link to={"/article/"+message.file}>《{message.title}》 ↗</Link>
          <button className="signal-action" onClick={()=>open(active)}>{active===0?"再捞一只":"切换频率"}</button>
        </>}
        {active===1 && <Mailbox/>}
        {active===4 && <Mailbox future/>}
        {active===5 && <Voyage/>}
      </div>
    </dialog>
  </>;
}
