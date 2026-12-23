import { useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import "./portal.css";

import { fly } from "./portalVortex";

export function PortalPortrait() {
  const navigate = useNavigate();
  const dialog = useRef(null);
  const stop = useRef(null);
  useEffect(() => () => stop.current?.abort(), []);

  function finish() {
    stop.current?.abort();
    stop.current = null;
    dialog.current.close();
    navigate("/realm");
  }

  function enter(event) {
    const modal = dialog.current;
    if (modal.open) return;
    const canvas = modal.querySelector("canvas");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return finish();
    const rect = event.currentTarget.getBoundingClientRect();
    const point = {
      x: (event.detail ? event.clientX : rect.left + rect.width / 2) / innerWidth,
      y: (event.detail ? event.clientY : rect.top + rect.height / 2) / innerHeight,
    };
    modal.showModal();
    const controller = new AbortController();
    stop.current = controller;
    fly(canvas, point, finish, controller.signal).catch(error => {
      if (controller.signal.aborted) return;
      console.warn("Portal transition unavailable", error);
      finish();
    });
  }

  return (
    <>
      <button className="portal-portrait group" onClick={enter} aria-label="穿越至半境">
        <img src="/images/avatar.jpg" alt="头像"
          className="w-full h-full object-cover transition-all duration-700 group-hover:scale-105"
          onError={e => { e.currentTarget.src = "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix&backgroundColor=b6e3f4"; }} />
      </button>
      <dialog ref={dialog} className="portal-flight" aria-label="穿越至半境" onCancel={finish}>
        <canvas aria-hidden="true" />
        <div><strong>半&emsp;境</strong><small>Somewhere in Between</small></div>
        <button onClick={finish}>跳过&emsp;→</button>
      </dialog>
    </>
  );
}

