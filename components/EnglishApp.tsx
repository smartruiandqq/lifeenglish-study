"use client";

import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { assetDb, historyDb, studyDb } from "@/lib/history";
import { compressImage } from "@/lib/image";
import type { EnglishItem, HistoryRecord, StudyStats, VocabularyAsset } from "@/lib/types";
import { EarTraining } from "@/components/EarTraining";
import { SpeakingPractice } from "@/components/SpeakingPractice";

type View = "home" | "ask" | "photo" | "ear" | "speak" | "history" | "assets";
const PAGE_SIZE = 6;

const icons = {
  camera: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.5 10 3h4l1.5 2.5H19A2.5 2.5 0 0 1 21.5 8v9A2.5 2.5 0 0 1 19 19.5H5A2.5 2.5 0 0 1 2.5 17V8A2.5 2.5 0 0 1 5 5.5h3.5Z"/><circle cx="12" cy="12.5" r="4"/></svg>,
  chat: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 11.5a8.2 8.2 0 0 1-9 8.1 9.4 9.4 0 0 1-3.2-.9L3 20.5l1.6-4.6a8.3 8.3 0 1 1 15.9-4.4Z"/><path d="M8 11.5h.1M12 11.5h.1M16 11.5h.1"/></svg>,
  clock: <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>,
  sound: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10v4h3l4 3V7l-4 3H5Z"/><path d="M15 9.5a4 4 0 0 1 0 5M17.5 7a7 7 0 0 1 0 10"/></svg>,
  book: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v17H6.5A2.5 2.5 0 0 0 4 22V5.5ZM20 5.5A2.5 2.5 0 0 0 17.5 3H13v17h4.5A2.5 2.5 0 0 1 20 22V5.5Z"/></svg>,
  headphones: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><path d="M7 13H5a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h2v-7ZM17 13h2a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2v-7Z"/></svg>,
  microphone: <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="3" width="8" height="12" rx="4"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/></svg>,
};

// 点读发音按设备分流：
// - 电脑：优先浏览器原生 speechSynthesis（快、可离线），失败自动回退服务端 Edge TTS。
// - 手机：直接用服务端 Edge TTS 生成音频播放（手机浏览器普遍缺英文语音引擎）。
let audioCtx: AudioContext | null = null;
const voiceBufferCache = new Map<string, AudioBuffer>();
const voiceUrlCache = new Map<string, string>();

function getAudioCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  return audioCtx;
}

function showSpeechNotice(message: string) {
  if (typeof document === "undefined") return;
  let el = document.getElementById("speech-notice") as HTMLDivElement | null;
  if (!el) {
    el = document.createElement("div");
    el.id = "speech-notice";
    el.setAttribute("role", "status");
    el.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);max-width:86%;background:#2f3542;color:#fff;padding:10px 16px;border-radius:10px;font-size:14px;line-height:1.5;z-index:9999;text-align:center;box-shadow:0 4px 16px rgba(0,0,0,.25)";
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.style.display = "block";
  window.setTimeout(() => { if (el) el.style.display = "none"; }, 3200);
}

function hideSpeechNotice() {
  const el = document.getElementById("speech-notice");
  if (el) el.style.display = "none";
}

// 判断是否移动设备（含 iPad 桌面模式）
function isMobile(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) return true;
  return navigator.maxTouchPoints > 1 && /Macintosh/i.test(ua);
}

// 电脑端：浏览器原生朗读。成功返回 true；不支持或超时静默失败时返回 false 以便回退。
function speakNative(text: string, onFail: () => void): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") return false;
  try {
    const synth = window.speechSynthesis;
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = "en-US";
    speech.rate = 0.85;
    let done = false;
    let failed = false;
    const failOnce = () => { if (!done && !failed) { failed = true; onFail(); } };
    speech.onstart = () => { done = true; };
    speech.onerror = (e) => {
      const reason = (e as SpeechSynthesisErrorEvent).error;
      if (reason === "interrupted" || reason === "canceled") return;
      failOnce();
    };
    synth.cancel();
    synth.speak(speech);
    window.setTimeout(failOnce, 900); // 超时未开始视为失败，回退 Edge TTS
    return true;
  } catch {
    return false;
  }
}

// 服务端 Edge TTS：生成音频后播放，手机端与回退场景使用。
async function speakEdge(text: string) {
  if (typeof window === "undefined") return;
  const ctx = getAudioCtx();
  // iOS 需要在用户点击的同步阶段解锁音频上下文，放在 await 之前
  if (ctx && ctx.state === "suspended") void ctx.resume();

  try {
    if (ctx && voiceBufferCache.has(text)) {
      if (ctx.state === "suspended") await ctx.resume();
      const src = ctx.createBufferSource();
      src.buffer = voiceBufferCache.get(text)!;
      src.connect(ctx.destination);
      src.start();
      return;
    }
    const cachedUrl = voiceUrlCache.get(text);
    if (!ctx && cachedUrl) { await new Audio(cachedUrl).play(); return; }

    showSpeechNotice("发音生成中…");
    const response = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (!response.ok) {
      const detail = await response.json().catch(() => ({}));
      throw new Error(detail.error || "发音生成失败，请重试");
    }
    hideSpeechNotice();
    const arr = await response.arrayBuffer();

    if (ctx) {
      const buffer = await ctx.decodeAudioData(arr);
      voiceBufferCache.set(text, buffer);
      if (ctx.state === "suspended") await ctx.resume();
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.destination);
      src.start();
    } else {
      const url = URL.createObjectURL(new Blob([arr], { type: "audio/mpeg" }));
      voiceUrlCache.set(text, url);
      await new Audio(url).play();
    }
  } catch (e) {
    hideSpeechNotice();
    showSpeechNotice(e instanceof Error ? e.message : "发音加载失败，请检查网络");
  }
}

// 统一入口：电脑优先原生朗读，手机及回退走服务端 Edge TTS。
function speak(text: string) {
  if (!isMobile()) {
    const started = speakNative(text, () => { void speakEdge(text); });
    if (started) return;
  }
  void speakEdge(text);
}

function useBlobUrl(blob?: Blob | null) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!blob) { setUrl(""); return; }
    let active = true;
    const reader = new FileReader();
    reader.onload = () => { if (active && typeof reader.result === "string") setUrl(reader.result); };
    reader.onerror = () => { if (active) setUrl(""); };
    reader.readAsDataURL(blob);
    return () => { active = false; if (reader.readyState === FileReader.LOADING) reader.abort(); };
  }, [blob]);
  return url;
}

function groupItems(items: EnglishItem[]) {
  return items.reduce<Record<string, EnglishItem[]>>((groups, item) => {
    const first = item.en.trim().charAt(0).toUpperCase(); const key = /^[A-Z]$/.test(first) ? first : "#";
    (groups[key] ||= []).push(item); return groups;
  }, {});
}

function ResultList({ items, selectable = false, selected = new Set(), onToggle, onRemove }: { items: EnglishItem[]; selectable?: boolean; selected?: Set<string>; onToggle?: (key: string) => void; onRemove?: (id: string) => void }) {
  const groups = groupItems(items);
  return <div className="letter-groups">{Object.keys(groups).sort().map((letter) => <section className="letter-group" key={letter}>
    <div className="letter-badge">{letter}</div><div className="result-list">{groups[letter].map((item) => {
      const key = item.en.trim().toLowerCase();
      const assetId = "id" in item && typeof item.id === "string" ? item.id : "";
      return <div className={`word-card ${selected.has(key) ? "selected" : ""} ${assetId && onRemove ? "has-remove" : ""}`} key={assetId || key}>
        {selectable && <input aria-label={`选择 ${item.en}`} type="checkbox" checked={selected.has(key)} onChange={() => onToggle?.(key)}/>}<button className="word-main" onClick={() => speak(item.en)}><span><strong>{item.en}</strong>{item.phonetic && <em>{item.phonetic}</em>}<small>{item.zh}</small></span><span className="sound">{icons.sound}</span></button>
        {assetId && onRemove && <button className="remove-word" onClick={() => onRemove(assetId)}>从资产库移除</button>}
      </div>;
    })}</div>
  </section>)}</div>;
}

function VocabularyResults({ items, source }: { items: EnglishItem[]; source: "ask" | "photo" }) {
  const [selected, setSelected] = useState<Set<string>>(new Set()); const [notice, setNotice] = useState(""); const [adding, setAdding] = useState(false);
  const keyed = items.map((item) => ({ item, key: item.en.trim().toLowerCase() }));
  function toggle(key: string) { setSelected((old) => { const next = new Set(old); next.has(key) ? next.delete(key) : next.add(key); return next; }); }
  async function add(chosen: EnglishItem[]) {
    setAdding(true); setNotice("");
    try { const enriched = await ensurePhonetics(chosen); const count = await assetDb.addMany(enriched, source); setNotice(count ? `已添加 ${count} 个到单词资产库` : "这些内容已经在资产库里，缺失音标也已补全"); }
    catch (error) { setNotice(error instanceof Error ? error.message : "添加失败，请重试"); }
    finally { setAdding(false); }
  }
  return <div className="vocabulary-results"><div className="asset-actions"><button disabled={adding} onClick={() => add(items)}>{adding ? "正在补全音标…" : "全部加入资产库"}</button><button disabled={adding || !selected.size} onClick={() => add(keyed.filter((row) => selected.has(row.key)).map((row) => row.item))}>加入已选（{selected.size}）</button></div>{notice && <p className="success">{notice}</p>}<ResultList items={items} selectable selected={selected} onToggle={toggle}/></div>;
}

async function readError(response: Response, fallback: string) { const body = await response.json().catch(() => ({})); return body.error || fallback; }
async function ensurePhonetics(items: EnglishItem[]) {
  if (items.every((item) => item.phonetic)) return items;
  const response = await fetch("/api/phonetics", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items }) });
  if (!response.ok) throw new Error(await readError(response, "音标补充失败，请重试"));
  const data = await response.json();
  const phonetics = new Map<string, string>((data.items as EnglishItem[]).map((item) => [item.en.trim().toLowerCase(), item.phonetic || ""]));
  return items.map((item, index) => ({ ...item, phonetic: item.phonetic || phonetics.get(item.en.trim().toLowerCase()) || data.items[index]?.phonetic }));
}

export function EnglishApp() {
  const [view, setView] = useState<View>("home"); const [text, setText] = useState(""); const [items, setItems] = useState<EnglishItem[]>([]);
  const [records, setRecords] = useState<HistoryRecord[]>([]); const [assets, setAssets] = useState<VocabularyAsset[]>([]); const [assetQuery, setAssetQuery] = useState(""); const [assetLetter, setAssetLetter] = useState(""); const [selectedRecord, setSelectedRecord] = useState<HistoryRecord | null>(null);
  const [page, setPage] = useState(1); const [image, setImage] = useState<Blob | null>(null); const [busy, setBusy] = useState(false); const [repairingAssets, setRepairingAssets] = useState(false); const [assetNotice, setAssetNotice] = useState(""); const [error, setError] = useState("");
  const [studyStats, setStudyStats] = useState<StudyStats | null>(null);
  const fileRef = useRef<HTMLInputElement>(null); const imageUrl = useBlobUrl(image); const pageCount = Math.max(1, Math.ceil(records.length / PAGE_SIZE));
  const availableLetters = useMemo(() => new Set(assets.map((asset) => asset.en.trim().charAt(0).toUpperCase()).filter((letter) => /^[A-Z]$/.test(letter))), [assets]);
  const filteredAssets = useMemo(() => {
    const query = assetQuery.trim().toLowerCase();
    return assets.filter((asset) => {
      const matchesLetter = !assetLetter || asset.en.trim().toUpperCase().startsWith(assetLetter);
      const matchesQuery = !query || asset.en.toLowerCase().includes(query) || asset.zh.toLowerCase().includes(query) || asset.phonetic?.toLowerCase().includes(query);
      return matchesLetter && matchesQuery;
    });
  }, [assets, assetLetter, assetQuery]);
  useEffect(() => { if (view === "history") historyDb.list().then(setRecords).catch(() => setError("历史记录读取失败")); if (view === "assets") assetDb.list().then(setAssets).catch(() => setError("资产库读取失败")); }, [view]);
  useEffect(() => { studyDb.get().then(setStudyStats).catch(() => undefined); }, [view]);
  function go(next: View) { setView(next); setError(""); setItems([]); setImage(null); setSelectedRecord(null); setPage(1); }

  async function ask() {
    if (!text.trim()) return setError("先写下你想问的内容吧"); setBusy(true); setError(""); setItems([]);
    try { const response = await fetch("/api/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) }); if (!response.ok) throw new Error(await readError(response, "翻译失败，请再试一次")); const data = await response.json(); setItems(data.items); await historyDb.save({ id: crypto.randomUUID(), type: "ask", createdAt: Date.now(), input: text.trim(), items: data.items }); }
    catch (e) { setError(e instanceof Error ? e.message : "翻译失败，请再试一次"); } finally { setBusy(false); }
  }
  async function analyzeImage(blob: Blob) {
    setBusy(true); setError(""); setItems([]);
    try { const form = new FormData(); form.append("image", blob, "photo.jpg"); const response = await fetch("/api/photo", { method: "POST", body: form }); if (!response.ok) throw new Error(await readError(response, "识别失败，请再试一次")); const data = await response.json(); setItems(data.items); await historyDb.save({ id: crypto.randomUUID(), type: "photo", createdAt: Date.now(), image: blob, items: data.items }); }
    catch (e) { setError(e instanceof Error ? e.message : "识别失败，请再试一次"); } finally { setBusy(false); }
  }
  async function chooseImage(event: ChangeEvent<HTMLInputElement>) { const file = event.target.files?.[0]; if (!file) return; try { const compressed = await compressImage(file); setImage(compressed); await analyzeImage(compressed); } catch (e) { setError(e instanceof Error ? e.message : "图片处理失败"); } finally { if (fileRef.current) fileRef.current.value = ""; } }
  async function openRecord(record: HistoryRecord) {
    setSelectedRecord(record);
    if (record.items.every((item) => item.phonetic)) return;
    try {
      const enriched = await ensurePhonetics(record.items);
      const updated = { ...record, items: enriched };
      await historyDb.save(updated);
      setRecords((old) => old.map((row) => row.id === updated.id ? updated : row));
      setSelectedRecord((current) => current?.id === updated.id ? updated : current);
    } catch {
      // 旧记录补全失败时仍允许查看原有内容，稍后重新打开可再次尝试。
    }
  }
  async function removeRecord(id: string) { await historyDb.remove(id); setRecords((old) => old.filter((row) => row.id !== id)); }
  async function removeAsset(id: string) { await assetDb.remove(id); setAssets((old) => old.filter((row) => row.id !== id)); }
  async function repairAssetPhonetics() {
    const missing = assets.filter((asset) => !asset.phonetic); if (!missing.length) return;
    setRepairingAssets(true); setAssetNotice("");
    try { const enriched = await ensurePhonetics(missing); await assetDb.addMany(enriched, missing[0].source); setAssets(await assetDb.list()); setAssetNotice(`已补全 ${missing.length} 个音标`); }
    catch (repairError) { setAssetNotice(repairError instanceof Error ? repairError.message : "音标补充失败，请重试"); }
    finally { setRepairingAssets(false); }
  }

  if (view === "home") return <main className="shell home"><div className="sun"/><div className="cloud cloud-a"/><div className="cloud cloud-b"/><header className="hero"><span className="eyebrow">MY LITTLE ENGLISH</span><h1>生活英语<span>小乐园</span></h1><p>看一看，问一问，英语就在身边</p></header>{studyStats && <button className="today-banner" onClick={() => go("ear")}><span>🔥 连续 {studyStats.streak} 天</span><strong>今日任务：听 5 个单词</strong><b>开始 ›</b></button>}<section className="actions"><button className="action-card coral" onClick={() => go("photo")}><span className="big-icon">{icons.camera}</span><span><strong>拍一拍</strong><small>发现照片里的英语</small></span></button><button className="action-card blue" onClick={() => go("ask")}><span className="big-icon">{icons.chat}</span><span><strong>问一问</strong><small>我想知道怎么说</small></span></button><button className="action-card green" onClick={() => go("ear")}><span className="big-icon">{icons.headphones}</span><span><strong>磨耳朵</strong><small>每天听一点，玩一玩</small></span></button><button className="action-card purple" onClick={() => go("speak")}><span className="big-icon">{icons.microphone}</span><span><strong>开口练</strong><small>听一听，录下来，对照练</small></span></button></section><nav className="home-links"><button onClick={() => go("history")}>{icons.clock}<span>学习记录</span></button><button onClick={() => go("assets")}>{icons.book}<span>单词资产库</span></button></nav><p className="footer-note">每天认识一点点，英语进步一大步！</p></main>;

  const titles: Record<Exclude<View, "home">, [string, string]> = { ask: ["问一问", "中文变英文"], photo: ["拍一拍", "发现身边的单词"], ear: ["磨耳朵", "今天听一点，记得更牢"], speak: ["开口练", "听标准发音，录下自己的声音"], history: ["学习记录", "看看学过什么"], assets: ["单词资产库", "收藏起来慢慢学"] };
  return <main className="shell inner"><header className="topbar"><button className="back" onClick={() => selectedRecord ? setSelectedRecord(null) : go("home")} aria-label="返回">‹</button><div><strong>{selectedRecord ? "记录详情" : titles[view as Exclude<View, "home">][0]}</strong><small>{selectedRecord ? formatDate(selectedRecord.createdAt) : titles[view as Exclude<View, "home">][1]}</small></div></header>
    {view === "ask" && <section className="panel"><label htmlFor="question">你想知道什么英语？</label><textarea id="question" value={text} onChange={(e) => setText(e.target.value)} placeholder={'词语可以用换行、空格、逗号等分开\n也可以写一整句话'} maxLength={500}/><div className="helper"><span>支持语音输入和常见分隔符</span><span>{text.length}/500</span></div><button className="primary" onClick={ask} disabled={busy}>{busy ? "正在认真想…" : "看英文"}</button>{error && <p className="error">{error}</p>}{items.length > 0 && <><h2>英语可以这样说</h2><VocabularyResults items={items} source="ask"/></>}</section>}
    {view === "photo" && <section className="panel photo-panel"><input ref={fileRef} className="sr-only" id="photo" type="file" accept="image/*" onChange={chooseImage}/>{!image && <label className="photo-picker" htmlFor="photo"><span className="picker-icon">{icons.camera}</span><strong>拍照或选择照片</strong><small>找一张身边物品的照片吧</small></label>}{image && <><img className="preview" src={imageUrl} alt="准备识别的照片"/><div className="photo-options"><label htmlFor="photo">换一张</label>{error && <button onClick={() => analyzeImage(image)} disabled={busy}>重新识别</button>}</div></>}{busy && <div className="loading"><span/><p>正在看看照片里有什么…</p></div>}{error && <p className="error">{error}</p>}{items.length > 0 && <><h2>我发现了这些</h2><VocabularyResults items={items} source="photo"/></>}</section>}
    {view === "ear" && <EarTraining onStatsChange={setStudyStats}/>}
    {view === "speak" && <SpeakingPractice/>}
    {view === "history" && (selectedRecord ? <HistoryDetail record={selectedRecord}/> : <section className="history-list">{error && <p className="error">{error}</p>}{!error && !records.length && <Empty text="还没有学习记录" sub="去拍一拍或问一问吧！"/>}{records.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((record) => <HistorySummary key={record.id} record={record} onOpen={() => openRecord(record)} onRemove={removeRecord}/>)}{records.length > PAGE_SIZE && <div className="pagination"><button disabled={page === 1} onClick={() => setPage((p) => p - 1)}>上一页</button><span>{page} / {pageCount}</span><button disabled={page === pageCount} onClick={() => setPage((p) => p + 1)}>下一页</button></div>}</section>)}
    {view === "assets" && <section className="asset-library">{!assets.length && <Empty text="资产库还是空的" sub="识别或查询后，把喜欢的单词加进来吧！"/>}{assets.length > 0 && <><div className="asset-search"><label htmlFor="asset-query">搜索资产库</label><div className="search-box"><span>⌕</span><input id="asset-query" value={assetQuery} onChange={(event) => setAssetQuery(event.target.value)} placeholder="输入英文、中文翻译或音标"/>{assetQuery && <button onClick={() => setAssetQuery("")} aria-label="清空搜索">×</button>}</div><div className="letter-filter"><button className={!assetLetter ? "active" : ""} onClick={() => setAssetLetter("")}>全部</button>{"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((letter) => <button key={letter} className={assetLetter === letter ? "active" : ""} disabled={!availableLetters.has(letter)} onClick={() => setAssetLetter(letter)}>{letter}</button>)}</div><div className="asset-count"><p>共 {assets.length} 个，找到 {filteredAssets.length} 个</p>{assets.some((asset) => !asset.phonetic) && <button disabled={repairingAssets} onClick={repairAssetPhonetics}>{repairingAssets ? "正在补全…" : "补全缺失音标"}</button>}</div>{assetNotice && <p className="success">{assetNotice}</p>}</div>{filteredAssets.length ? <ResultList items={filteredAssets} onRemove={removeAsset}/> : <div className="no-results"><span>🔎</span><strong>没有找到这个单词</strong><p>换个英文、中文翻译或首字母试试</p></div>}</>}</section>}
  </main>;
}

function formatDate(value: number) { return new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(value); }
function Empty({ text, sub }: { text: string; sub: string }) { return <div className="empty"><span>🌱</span><strong>{text}</strong><p>{sub}</p></div>; }
function HistorySummary({ record, onOpen, onRemove }: { record: HistoryRecord; onOpen: () => void; onRemove: (id: string) => void }) {
  const url = useBlobUrl(record.image);
  const title = record.type === "photo" ? `照片里的 ${record.items.length} 个单词` : record.input?.slice(0, 32) || `查询了 ${record.items.length} 项`;
  return <article className="history-summary"><button className="summary-open" onClick={onOpen}>{url ? <img src={url} alt="历史照片"/> : <span className="summary-icon">{icons.chat}</span>}<span className="summary-copy"><strong>{title}</strong><small>{formatDate(record.createdAt)} · {record.items.length} 项</small></span><b>›</b></button><button className="delete-record" onClick={() => onRemove(record.id)}>删除</button></article>;
}
function HistoryDetail({ record }: { record: HistoryRecord }) {
  const url = useBlobUrl(record.image);
  return <section className="record-detail">{url && <img src={url} alt="历史照片"/>}{record.input && <p className="record-input">“{record.input}”</p>}<VocabularyResults items={record.items} source={record.type}/></section>;
}
