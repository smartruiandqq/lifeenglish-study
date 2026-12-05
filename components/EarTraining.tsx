"use client";

import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { assetDb, audioDb, listeningDb, studyDb } from "@/lib/history";
import { BUILTIN_LISTENING } from "@/lib/builtin-listening";
import { BUILTIN_VOCABULARY } from "@/lib/builtin-vocabulary";
import type { EnglishItem, ListeningContent, ListeningLine, StudyStats, VocabularyAsset } from "@/lib/types";

type TrainingWord = EnglishItem & { id?: string; nextReviewAt?: number };
type Speed = 0.75 | 1 | 1.2;
type Mode = "words" | "game" | "library" | "add";
type Purpose = "word" | "sentence";
const audioUrls = new Map<string, string>();

function daySeed() { const now = new Date(); return Number(`${now.getFullYear()}${now.getMonth() + 1}${now.getDate()}`); }
function rotateDaily<T>(rows: T[], count: number) { const start = daySeed() % rows.length; return Array.from({ length: Math.min(count, rows.length) }, (_, i) => rows[(start + i) % rows.length]); }
function dailyWords(assets: VocabularyAsset[]): TrainingWord[] {
  if (!assets.length) return rotateDaily(BUILTIN_VOCABULARY, 5);
  const now = Date.now();
  return [...assets.filter((w) => !w.nextReviewAt || w.nextReviewAt <= now), ...assets.filter((w) => w.nextReviewAt && w.nextReviewAt > now)].slice(0, 5);
}
function shuffle<T>(rows: T[]) { return [...rows].sort(() => Math.random() - 0.5); }
function parseLines(raw: string, type: ListeningContent["type"]): ListeningLine[] {
  return raw.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line, index) => {
    const [left, zh] = line.split("|").map((part) => part?.trim());
    if (type === "dialogue") {
      const match = left.match(/^([^:：]{1,30})[:：]\s*(.+)$/);
      return { id: crypto.randomUUID(), role: match?.[1] || `角色${index + 1}`, en: match?.[2] || left, zh };
    }
    return { id: crypto.randomUUID(), en: left, zh };
  }).filter((line) => line.en);
}

export function EarTraining({ onStatsChange }: { onStatsChange?: (stats: StudyStats) => void }) {
  const [assets, setAssets] = useState<VocabularyAsset[]>([]);
  const [customContents, setCustomContents] = useState<ListeningContent[]>([]);
  const [stats, setStats] = useState<StudyStats | null>(null);
  const [mode, setMode] = useState<Mode>("words");
  const [index, setIndex] = useState(0);
  const [speed, setSpeed] = useState<Speed>(1);
  const [showEnglish, setShowEnglish] = useState(true);
  const [showChinese, setShowChinese] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [selectedContent, setSelectedContent] = useState<ListeningContent | null>(null);
  const [lineIndex, setLineIndex] = useState(0);
  const [title, setTitle] = useState("");
  const [contentType, setContentType] = useState<ListeningContent["type"]>("story");
  const [level, setLevel] = useState<ListeningContent["level"]>(1);
  const [contentText, setContentText] = useState("");
  const [libraryGrade, setLibraryGrade] = useState<ListeningContent["level"]>(1);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playTokenRef = useRef(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const scheduledSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const lineTimersRef = useRef<number[]>([]);
  const lineRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const lastRecordedAt = useRef(Date.now());
  const words = useMemo(() => dailyWords(assets), [assets]);
  const current = words[index % words.length];
  const optionPool: TrainingWord[] = assets.length >= 4 ? assets : BUILTIN_VOCABULARY;
  const options = useMemo(() => shuffle([current, ...shuffle(optionPool.filter((w) => w.en !== current.en)).slice(0, 3)]), [current, optionPool]);
  const allContents = useMemo(() => [...customContents, ...BUILTIN_LISTENING], [customContents]);
  const gradeContents = useMemo(() => allContents.filter((content) => content.level === libraryGrade), [allContents, libraryGrade]);

  useEffect(() => {
    Promise.all([assetDb.list(), studyDb.get(), listeningDb.list()]).then(([savedAssets, savedStats, savedContents]) => { setAssets(savedAssets); setStats(savedStats); setCustomContents(savedContents); });
    return () => {
      audioRef.current?.pause();
      stopScheduledAudio();
      const seconds = Math.floor((Date.now() - lastRecordedAt.current) / 1000);
      if (seconds >= 5) void studyDb.add({ seconds }).then((next) => onStatsChange?.(next));
    };
  }, [onStatsChange]);

  async function record(activity: { listened?: number; correct?: number }) {
    const seconds = Math.floor((Date.now() - lastRecordedAt.current) / 1000);
    if (seconds > 0) lastRecordedAt.current = Date.now();
    const next = await studyDb.add({ ...activity, seconds }); setStats(next); onStatsChange?.(next);
  }
  function stopScheduledAudio() {
    scheduledSourcesRef.current.forEach((source) => { try { source.stop(); } catch { /* already stopped */ } });
    scheduledSourcesRef.current = [];
    lineTimersRef.current.forEach((timer) => window.clearTimeout(timer));
    lineTimersRef.current = [];
  }
  function stopPlayback(message = "") {
    playTokenRef.current += 1;
    audioRef.current?.pause();
    stopScheduledAudio();
    setPlaying(false);
    if (message) setFeedback(message);
  }
  async function getAudioUrl(text: string, purpose: Purpose) {
    const key = `tts-v1:${purpose}:${text.trim().toLowerCase()}`;
    if (audioUrls.has(key)) return audioUrls.get(key)!;
    let blob = await audioDb.get(key);
    if (!blob) {
      const response = await fetch("/api/tts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, purpose }) });
      if (!response.ok) throw new Error("发音加载失败，请稍后重试");
      blob = await response.blob(); await audioDb.put(key, blob);
    }
    const url = URL.createObjectURL(blob); audioUrls.set(key, url); return url;
  }
  async function playAudio(text: string, purpose: Purpose, onEnded?: () => void) {
    stopScheduledAudio(); setFeedback(""); setPlaying(true);
    const token = ++playTokenRef.current;
    try {
      const url = await getAudioUrl(text, purpose);
      if (token !== playTokenRef.current) return;
      const audio = audioRef.current || new Audio();
      audio.pause(); audio.src = url; audio.playbackRate = speed; audioRef.current = audio;
      audio.onended = () => { if (token === playTokenRef.current) { setPlaying(false); onEnded?.(); } };
      audio.onerror = () => { setPlaying(false); setFeedback("音频播放失败，请重试"); };
      await audio.play(); await record({ listened: 1 });
    } catch (error) { setPlaying(false); setFeedback(error instanceof Error ? error.message : "发音加载失败，请稍后重试"); }
  }
  function playWord(continueAfter = autoPlay) {
    void playAudio(current.en, "word", () => { if (continueAfter && mode === "words") window.setTimeout(() => setIndex((old) => (old + 1) % words.length), 650); });
  }
  useEffect(() => { if (autoPlay && mode === "words") playWord(true); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [index]);

  async function rate(result: "correct" | "hard") {
    if (current.id) { await assetDb.review(current.id, result); setAssets(await assetDb.list()); }
    setFeedback(result === "correct" ? "真棒，这张卡记住了！" : "没关系，它今天还会再出现。");
    window.setTimeout(() => { setFeedback(""); setIndex((old) => (old + 1) % words.length); }, 650);
  }
  async function choose(word: TrainingWord) {
    if (answer) return;
    setAnswer(word.en); const correct = word.en === current.en;
    setFeedback(correct ? "答对啦！⭐" : `再听一次，它是 ${current.en}`);
    if (current.id) await assetDb.review(current.id, correct ? "correct" : "wrong");
    if (correct) await record({ correct: 1 });
    window.setTimeout(() => { setAnswer(""); setFeedback(""); setIndex((old) => (old + 1) % words.length); }, 1200);
  }
  function playContent(from = lineIndex) {
    if (!selectedContent?.lines[from]) return;
    setLineIndex(from);
    void playAudio(selectedContent.lines[from].en, "sentence");
  }
  async function playWholeContent() {
    if (!selectedContent) return;
    const token = ++playTokenRef.current;
    audioRef.current?.pause(); stopScheduledAudio(); setPlaying(true); setFeedback("正在准备整篇音频…");
    try {
      const AudioContextCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextCtor) throw new Error("当前浏览器不支持连续播放");
      const context = audioContextRef.current || new AudioContextCtor();
      audioContextRef.current = context;
      if (context.state === "suspended") await context.resume();
      const urls = await Promise.all(selectedContent.lines.map((line) => getAudioUrl(line.en, "sentence")));
      const buffers = await Promise.all(urls.map(async (url) => context.decodeAudioData(await (await fetch(url)).arrayBuffer())));
      if (token !== playTokenRef.current) return;
      setFeedback("");
      const startAt = context.currentTime + 0.12;
      let offset = 0;
      buffers.forEach((buffer, position) => {
        const source = context.createBufferSource();
        source.buffer = buffer; source.playbackRate.value = speed; source.connect(context.destination);
        scheduledSourcesRef.current.push(source);
        lineTimersRef.current.push(window.setTimeout(() => {
          if (token !== playTokenRef.current) return;
          setLineIndex(position);
          lineRefs.current[position]?.scrollIntoView({ behavior: "smooth", block: "nearest" });
          void record({ listened: 1 });
        }, Math.max(0, offset * 1000)));
        source.start(startAt + offset);
        offset += buffer.duration / speed + 0.28;
        if (position === buffers.length - 1) source.onended = () => {
          if (token === playTokenRef.current) { scheduledSourcesRef.current = []; lineTimersRef.current = []; setPlaying(false); setFeedback("整篇播放完成！"); }
        };
      });
    } catch (error) {
      if (token === playTokenRef.current) { stopScheduledAudio(); setPlaying(false); setFeedback(error instanceof Error ? error.message : "整篇音频加载失败，请重试"); }
    }
  }
  async function saveContent() {
    const lines = parseLines(contentText, contentType);
    if (!title.trim()) return setFeedback("请先填写标题");
    if (!lines.length) return setFeedback("请至少填写一句英文内容");
    await listeningDb.save({ id: crypto.randomUUID(), title: title.trim(), type: contentType, level, source: "uploaded", createdAt: Date.now(), lines });
    setCustomContents(await listeningDb.list()); setTitle(""); setContentText(""); setFeedback("内容已保存到我的听力库"); setMode("library");
  }
  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; if (!file) return;
    try {
      const raw = await file.text();
      if (file.name.toLowerCase().endsWith(".json")) {
        const data = JSON.parse(raw) as Partial<ListeningContent>;
        setTitle(data.title || file.name.replace(/\.json$/i, "")); setContentType(data.type === "dialogue" ? "dialogue" : "story");
        setLevel((data.level && data.level >= 1 && data.level <= 6 ? data.level : 1) as ListeningContent["level"]);
        setContentText((data.lines || []).map((line) => `${line.role ? `${line.role}: ` : ""}${line.en}${line.zh ? ` | ${line.zh}` : ""}`).join("\n"));
      } else { setTitle(file.name.replace(/\.(txt|md)$/i, "")); setContentText(raw); }
      setFeedback("文件已读取，请检查后保存");
    } catch { setFeedback("文件格式无法读取，请使用 UTF-8 的 TXT、MD 或 JSON 文件"); }
    event.target.value = "";
  }

  const today = stats?.daily[stats.lastStudyDate] || { seconds: 0, listened: 0, correct: 0 };
  if (selectedContent) return <section className="ear-training content-player">
    <button className="content-back" onClick={() => { stopPlayback(); setSelectedContent(null); }}>‹ 返回听力库</button>
    <div className="content-heading"><span>{selectedContent.type === "dialogue" ? "💬" : "📖"}</span><div><small>{selectedContent.type === "dialogue" ? "生活对话" : "英语故事"} · {selectedContent.level} 年级</small><h2>{selectedContent.title}</h2><p>{selectedContent.description}</p></div></div>
    <div className="content-controls"><button onClick={playWholeContent} disabled={playing}>▶ 整篇播放</button>{playing && <><button className="stop-play" onClick={() => stopPlayback("已停止播放")}>■ 停止</button><span className="now-line">正在读第 {lineIndex + 1} / {selectedContent.lines.length} 句</span></>}<label>速度<select value={speed} onChange={(event) => setSpeed(Number(event.target.value) as Speed)}><option value="0.75">慢速</option><option value="1">正常</option><option value="1.2">稍快</option></select></label>{selectedContent.lines.some((line) => line.zh) && <label><input type="checkbox" checked={showChinese} onChange={(event) => setShowChinese(event.target.checked)}/> 中文</label>}</div>
    <div className="script-lines">{selectedContent.lines.map((line, rowIndex) => <button ref={(element) => { lineRefs.current[rowIndex] = element; }} key={line.id} className={lineIndex === rowIndex && playing ? "active" : ""} onClick={() => playContent(rowIndex)}><b>{line.role || rowIndex + 1}</b><span><strong>{line.en}</strong>{showChinese && line.zh && <small>{line.zh}</small>}</span><i>🔊</i></button>)}</div>
    {feedback && <p className="ear-feedback">{feedback}</p>}
  </section>;

  return <section className="ear-training">
    <div className="study-strip"><span><b>🔥 {stats?.streak || 0}</b> 天连续学习</span><span><b>🎧 {today.listened}</b> 次今日听力</span><span><b>⏱ {Math.floor((stats?.totalSeconds || 0) / 60)}</b> 分钟累计</span></div>
    {!assets.length && <p className="ear-tip">资产库为空，今日单词会从小学 1–6 年级的 200 个内置日常词汇中每天轮换。</p>}
    <div className="mode-tabs four"><button className={mode === "words" ? "active" : ""} onClick={() => setMode("words")}>每日单词</button><button className={mode === "game" ? "active" : ""} onClick={() => { setMode("game"); setAutoPlay(false); }}>听音游戏</button><button className={mode === "library" ? "active" : ""} onClick={() => setMode("library")}>对话故事</button><button className={mode === "add" ? "active" : ""} onClick={() => setMode("add")}>我的内容</button></div>
    {mode === "words" && <><div className="listen-progress"><span>今日第 {index + 1} / {words.length} 张</span><i><b style={{ width: `${((index + 1) / words.length) * 100}%` }}/></i></div><article className="listen-card"><span className="ear-emoji">🎧</span>{showEnglish ? <h2>{current.en}</h2> : <h2 className="hidden-word">点击播放，猜猜是什么</h2>}<p>{current.zh}</p><button className="listen-button" onClick={() => playWord()} disabled={playing}>{playing ? "正在播放…" : "▶ 听一听"}</button></article><div className="listen-settings"><label>速度<select value={speed} onChange={(event) => setSpeed(Number(event.target.value) as Speed)}><option value="0.75">慢速</option><option value="1">正常</option><option value="1.2">稍快</option></select></label><label><input type="checkbox" checked={showEnglish} onChange={(event) => setShowEnglish(event.target.checked)}/> 显示英文</label><label><input type="checkbox" checked={autoPlay} onChange={(event) => setAutoPlay(event.target.checked)}/> 连续播放</label></div><div className="memory-actions"><button onClick={() => rate("hard")}>再练练</button><button onClick={() => rate("correct")}>我记住了</button></div></>}
    {mode === "game" && <><article className="game-card"><span>第 {index + 1} 题</span><h2>听声音，选出正确的卡片</h2><button className="game-sound" onClick={() => playWord(false)} disabled={playing}>🔊 {playing ? "播放中" : "播放单词"}</button></article><div className="answer-grid">{options.map((word) => <button key={word.en} className={answer ? (word.en === current.en ? "right" : word.en === answer ? "wrong" : "") : ""} onClick={() => choose(word)}><strong>{word.zh}</strong><small>{word.en}</small></button>)}</div></>}
    {mode === "library" && <div className="listening-library"><div className="library-head"><div><h2>对话与故事</h2><p>按年级和类型学习，每篇至少 5 句。</p></div><button onClick={() => setMode("add")}>＋ 添加内容</button></div><div className="grade-tabs">{[1,2,3,4,5,6].map((grade) => <button key={grade} className={libraryGrade === grade ? "active" : ""} onClick={() => setLibraryGrade(grade as ListeningContent["level"])}>{grade} 年级</button>)}</div>{(["dialogue", "story"] as const).map((type) => <section className="content-type" key={type}><h3>{type === "dialogue" ? "💬 生活对话" : "📖 英语故事"}</h3><div className="content-grid">{gradeContents.filter((content) => content.type === type).map((content) => <button key={content.id} onClick={() => { setSelectedContent(content); setLineIndex(0); }}><span>{content.type === "dialogue" ? "💬" : "📖"}</span><strong>{content.title}</strong><small>{content.lines.length} 句{content.source === "uploaded" ? " · 我的内容" : " · 精选内容"}</small></button>)}</div></section>)}</div>}
    {mode === "add" && <div className="content-editor"><h2>添加自己的听力内容</h2><p>只填写英文即可，也可以导入 TXT、MD 或 JSON 文件。中文翻译可以留空，内容只保存在当前浏览器。</p><label>标题<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="例如：At the Park" maxLength={80}/></label><div className="editor-row"><label>类型<select value={contentType} onChange={(event) => setContentType(event.target.value as ListeningContent["type"])}><option value="story">故事 / 短文</option><option value="dialogue">小对话</option></select></label><label>建议年级<select value={level} onChange={(event) => setLevel(Number(event.target.value) as ListeningContent["level"])}>{[1,2,3,4,5,6].map((value) => <option key={value} value={value}>{value} 年级</option>)}</select></label></div><label>英文内容<textarea value={contentText} onChange={(event) => setContentText(event.target.value)} placeholder={contentType === "dialogue" ? "Mom: Good morning!\nChild: Good morning, Mom.\nMom: Are you ready for school?" : "The sun is shining.\nWe are playing in the park.\nA little bird is singing in the tree."}/><small>每行一句英文。对话请在句首写“角色名:”。如果已经有中文，仍可在英文后写“ | 中文”，但不是必填。</small></label><div className="import-actions"><label className="file-import">导入文件<input type="file" accept=".txt,.md,.json,text/plain,application/json" onChange={importFile}/></label><button onClick={saveContent}>保存到听力库</button></div></div>}
    {feedback && <p className="ear-feedback" role="status">{feedback}</p>}
  </section>;
}
