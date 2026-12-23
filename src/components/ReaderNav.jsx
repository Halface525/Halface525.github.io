import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";

/* eslint-disable react/prop-types */
export function ReaderNav({ body, series, label, study }) {
  const { pathname } = useLocation();
  const dialog = useRef(null);
  const outline = useRef(null);
  const [headings, setHeadings] = useState([]);
  const [active, setActive] = useState(-1);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const article = body.current;
    const navbar = document.querySelector(".site-navbar");
    const reader = article.closest(".reader");
    let offset = 135;
    const nodes = [...article.querySelectorAll("h1,h2,h3,h4,h5,h6")];
    const base = Math.min(...nodes.map(node => Number(node.tagName[1])));
    setHeadings(nodes.map(node => {
      node.tabIndex = -1;
      return { node, text: node.textContent, depth: Number(node.tagName[1]) - base };
    }));

    let frame;
    function update() {
      const rect = article.getBoundingClientRect();
      const end = rect.bottom <= window.innerHeight;
      setProgress(end ? 100 : Math.max(0, Math.floor(100 * (offset - rect.top) /
        Math.max(1, rect.height - window.innerHeight + offset))));
      setActive(end ? nodes.length - 1 : nodes.findLastIndex(node => node.getBoundingClientRect().top <= offset + 20));
    }
    function schedule() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    }
    const observer = new ResizeObserver(() => {
      const height = navbar?.offsetHeight ?? 69;
      reader.style.setProperty("--nav-height", height + "px");
      offset = height + 66;
      schedule();
    });
    if (navbar) observer.observe(navbar);
    observer.observe(article);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [body]);

  useEffect(() => {
    const list = outline.current;
    const item = list?.querySelector('[aria-current="location"]');
    if (!item) return;
    const top = item.offsetTop - list.scrollTop;
    if (top < 0 || top + item.offsetHeight > list.clientHeight)
      list.scrollTop = item.offsetTop - list.clientHeight / 3;
  }, [active]);

  function jump(node) {
    dialog.current.close();
    node.focus({ preventScroll: true });
    node.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  const chapters = (
    <nav aria-label={label}>
      <h2>{label} · {study ? "系列文章" : "同栏文章"}</h2>
      {series.map((item, i) => (
        <Link key={item.file} to={`/article/${item.file}`}
          onClick={() => dialog.current.close()}
          aria-current={pathname === `/article/${item.file}` ? "page" : undefined}>
          <span>{String(i + 1).padStart(2, "0")}</span>{item.title}
        </Link>
      ))}
    </nav>
  );
  const toc = headings.length > 0 && (
    <nav aria-label="本文目录">
      <h2>本文目录</h2>
      {headings.map(({ node, depth, text }, i) => (
        <button key={i} style={{ paddingLeft: 12 + depth * 12 }}
          aria-current={active === i ? "location" : undefined}
          onClick={() => jump(node)}>{text}</button>
      ))}
    </nav>
  );

  return (
    <>
      <div className="reader-tools">
        <button onClick={() => dialog.current.showModal()} aria-haspopup="dialog">☰ 阅读导航</button>
        <button onClick={() => jump(body.current.closest("section"))}>{progress}% ↑ 顶部</button>
        <div style={{ width: progress + "%" }} />
      </div>
      {study && <>
        <aside className="reader-side chapters">{chapters}</aside>
        <aside className="reader-side reader-outline" ref={outline}>{toc}</aside>
      </>}
      <dialog className="reader-dialog" ref={dialog} aria-label="阅读导航"
        onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}>
        <div>
          <button className="reader-close" onClick={() => dialog.current.close()}>关闭 ×</button>
          {toc}
          {chapters}
        </div>
      </dialog>
    </>
  );
}

