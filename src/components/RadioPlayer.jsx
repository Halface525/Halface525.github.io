function formatTime(seconds) {
  if (!seconds || isNaN(seconds)) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

const modes = {list:"顺序",single:"单曲",random:"随机"};

/* eslint-disable react/prop-types */
export function RadioPlayer({
  playlist,
  currentIndex,
  isPlaying,
  progress,
  duration,
  volume,
  playMode,
  toggle,
  prev,
  next,
  playAt,
  toggleMode,
  seek,
  changeVolume,
}) {
  const current=playlist[currentIndex];
  return <div className="receiver">
    <div className="receiver-face">
      <div className="receiver-grille" aria-hidden="true" />
      <div>
        <strong>{current.title}</strong>
        <small>{current.artist}</small>
        <input aria-label="播放进度" type="range" min="0" max={duration||1}
          step=".1" value={progress} disabled={!duration} onChange={e=>seek(Number(e.target.value))}/>
        <div>{formatTime(progress)} / {formatTime(duration)}</div>
      </div>
    </div>
    <div className="receiver-keys">
      <button onClick={prev} aria-label="上一首">◀◀</button>
      <button onClick={toggle}>{isPlaying?"暂停":"播放"}</button>
      <button onClick={next} aria-label="下一首">▶▶</button>
      <button title="切换播放模式" onClick={toggleMode}>{modes[playMode]}</button>
    </div>
    <label>音量<input type="range" min="0" max="1" step=".01" value={volume}
      onChange={e=>changeVolume(Number(e.target.value))}/></label>
    <div className="station-list">
      {playlist.map((track,i)=><button key={track.src} aria-pressed={i===currentIndex}
        onClick={()=>playAt(i)}>
        <small>{String(i+1).padStart(2,"0")}</small>
        {track.title}<small>{track.artist}</small>
      </button>)}
    </div>
  </div>;
}
