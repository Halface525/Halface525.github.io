import { useEffect, useMemo, useRef } from "react";
import { Link, useParams, useNavigate } from "react-router";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkBreaks from "remark-breaks";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useArticle } from "../hooks/useArticle";
import { GiscusComments } from "../components/GiscusComments";
import { techArticlesData } from "../data/techArticles";
import { writingArticlesData } from "../data/writingArticles";
import { ReaderNav } from "../components/ReaderNav";
import "./reader.css";
import { getCategoryLabel, formatDate } from "../utils/helpers";

/** 装饰性分隔线，替代默认 <hr> */
function ArticleDivider() {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "1rem",
        margin: "2rem 0",
      }}
    >
      <div style={{ flex: 1, height: "1px", background: "var(--line)" }} />
      <span style={{ color: "var(--muted)" }}>&#10022;</span>
      <div style={{ flex: 1, height: "1px", background: "var(--line)" }} />
    </div>
  );
}

/** 检测 remark-math 生成的 code 节点并还原为 $...$ / $$...$$，供 MathJax 排版 */
/* eslint-disable react/prop-types */
function MathCode({ className, children }) {
  const isBlock = className?.includes("math-display");
  const value = String(children).replace(/\n$/, "");
  if (isBlock) {
    return <div>{`$$${value}$$`}</div>;
  }
  return <span>{`$${value}$`}</span>;
}

export function ArticlePage() {
  const { "*": filePath } = useParams();
  return <Reader key={filePath} decodedPath={filePath || ""} />;
}

function Reader({ decodedPath }) {
  const navigate = useNavigate();
  const articleRef = useRef(null);
  const study = decodedPath.startsWith("content/study/");
  const articles = study ? techArticlesData : writingArticlesData;
  const { data, loading, error } = useArticle(decodedPath);

  const meta = useMemo(() => {
    const found = articles.find((item) => item.file === decodedPath);
    if (found) return found;
    if (data?.metadata) {
      return {
        title: data.metadata.title || "文章",
        category: data.metadata.category || "",
        date: data.metadata.date || "",
      };
    }
    return null;
  }, [decodedPath, data, articles]);

  useDocumentTitle(meta?.title ? `${meta.title} — Halface` : "文章 — Halface");

  // 文章正文渲染完成后触发 MathJax 排版
  useEffect(() => {
    if (!data?.content || !articleRef.current) return;

    let cancelled = false;

    const renderMath = async () => {
      if (!window.MathJax?.typesetPromise) return;
      if (cancelled || !articleRef.current) return;

      try {
        // 等待 MathJax 初始化完成
        if (window.MathJax.startup?.promise) {
          await window.MathJax.startup.promise;
        }
        if (cancelled || !articleRef.current) return;

        // 给 React 一次绘制机会，确保 DOM 稳定
        await new Promise((resolve) => requestAnimationFrame(resolve));
        if (cancelled || !articleRef.current) return;

        window.MathJax.typesetClear?.([articleRef.current]);
        await window.MathJax.typesetPromise([articleRef.current]);
      } catch (err) {
        console.error("MathJax typeset failed:", err);
      }
    };

    renderMath();
    return () => {
      cancelled = true;
    };
  }, [data?.content]);

  if (loading || (!error && !data)) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-24 text-center" style={{ color: "var(--muted)" }}>
        <i className="fas fa-circle-notch fa-spin mr-2"></i>
        正在加载文章…
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-24 text-center">
        <p className="mb-4" style={{ color: "var(--muted)" }}>
          文章加载失败：{error}
        </p>
        <button onClick={() => navigate("/")} className="mag-btn">
          返回首页
        </button>
      </div>
    );
  }

  const label = getCategoryLabel(meta.category);
  const series = articles.filter(item => item.category === meta.category)
    .sort((a, b) => study ? a.file.localeCompare(b.file, "zh", { numeric: true }) : a.date.localeCompare(b.date));
  const index = series.findIndex(item => item.file === decodedPath);
  const hasNeighbors = index >= 0 && series.length > 1;
  const home = study ? "/study" : "/writing";

  return (
    <section id="article-detail" className={`reader ${study ? "notes" : "essay"}`}>
      <ReaderNav body={articleRef} series={series} label={label} study={study} />
      <div className="reading-column">
        <div className="reader-path">
          <button onClick={() => window.history.state?.idx ? navigate(-1) : navigate(home)}>← 返回</button>
          <Link to={home}>{study ? "半学" : "半文"} / {label}</Link>
        </div>
        <header className="reader-title">
          <div className="reader-kicker">{study
            ? `${label}  /  ${String(index + 1).padStart(2, "0")} OF ${series.length}`
            : `HALFACE   ·   ${label}`}</div>
          <h1>{meta.title}</h1>
          <div className="reader-meta">
            {meta.date && <time>{formatDate(String(meta.date))}</time>}
            {meta.readTime && <span>约 {meta.readTime.replace("min", "分钟")}</span>}
            <span id="busuanzi_page_pv" />
            <span id="busuanzi_page_uv" />
          </div>
        </header>
        <article ref={articleRef} className="article-body">
          {data?.content && (
            <ReactMarkdown
              remarkPlugins={[remarkGfm, remarkMath, remarkBreaks]}
              components={{
                hr: ArticleDivider,
                code: ({ className, children }) => {
                  if (className?.includes("language-math")) {
                    return <MathCode className={className}>{children}</MathCode>;
                  }
                  return <code className={className}>{children}</code>;
                },
                pre: ({ children }) => {
                  // remark-math 的块级公式会包在 <pre><code class="language-math math-display"> 中，
                  // 这里直接透传 MathCode 生成的 div，避免再套一层 pre 样式。
                  if (children?.props?.className?.includes("language-math")) {
                    return children;
                  }
                  return <pre>{children}</pre>;
                },
              }}
            >
              {data.content}
            </ReactMarkdown>
          )}
        </article>
        {hasNeighbors && (
          <nav className="reader-next" aria-label="相邻文章">
            {[-1, 1].map(step => {
              const item = series[index + step];
              return item && (
                <Link key={item.file} to={`/article/${item.file}`} data-step={step}>
                  <small>{step < 0 ? "← 上一篇" : "下一篇 →"}</small>
                  {item.title}
                </Link>
              );
            })}
          </nav>
        )}

        <div className="mt-16 pt-8" style={hasNeighbors ? undefined : { borderTop: "1px solid var(--line)" }}>
          <GiscusComments />
        </div>
      </div>
    </section>
  );
}

