"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { assetDb, audioDb, historyDb, listeningDb } from "@/lib/history";
import { BUILTIN_LISTENING } from "@/lib/builtin-listening";
import { BUILTIN_VOCABULARY } from "@/lib/builtin-vocabulary";
import type { HistoryRecord, ListeningContent, ListeningLine, VocabularyAsset } from "@/lib/types";

type PracticeMode = "word" | "sentence" | "picture" | "dialogue";
const audioUrls = new Map<string, string>();

function useBlobUrl(blob?: Blob | null) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!blob) { setUrl(""); return; }
    const next = URL.createObjectURL(blob); setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return url;
}

export function SpeakingPractice() {
  const [mode, setMode] = useState<PracticeMode>("word");
  const [assets, setAssets] = useState<VocabularyAsset[]>([]);
  const [photos, setPhotos] = useState<HistoryRecord[]>([]);
  const [customContents, setCustomContents] = useState<ListeningContent[]>([]);
  const [grade, setGrade] = useState<ListeningContent["level"]>(1);
  const [itemIndex, setItemIndex] = useState(0);
  const [dialogueId, setDialogueId] = useState("");
  const [practiceRole, setPracticeRole] = useState("");
  const [recording, setRecording] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedSeconds, setRecordedSeconds] = useState(0);
  const [notice, setNotice] = useState("");
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const recordStartedRef = useRef(0);
  const recordingTokenRef = useRef(0);
  const playerRef = useRef<HTMLAudioElement | null>(null);
  const recordingUrl = useBlobUrl(recordedBlob);
  const photoUrl = useBlobUrl(photos[itemIndex % Math.max(1, photos.length)]?.image);

  useEffect(() => {
    Promise.all([assetDb.list(), historyDb.list(), listeningDb.list()]).then(([savedAssets, history, custom]) => {
      setAssets(savedAssets); setPhotos(history.filter((record) => record.type === "photo" && record.image)); setCustomContents(custom);
    });
    return () => {
      recordingTokenRef.current += 1; mediaRecorderRef.current?.stop(); streamRef.current?.getTracks().forEach((track) => track.stop()); playerRef.current?.pause();
    };
  }, []);

  const words = assets.length ? assets : BUILTIN_VOCABULARY;
  const contents = useMemo(() => [...customContents, ...BUILTIN_LISTENING], [customContents]);
  const sentenceLines = useMemo(() => contents.filter((content) => content.level === grade).flatMap((content) => content.lines), [contents, grade]);
  const dialogues = useMemo(() => contents.filter((content) => content.level === grade && content.type === "dialogue"), [contents, grade]);
  const dialogue = dialogues.find((content) => content.id === dialogueId) || dialogues[0];
  const roles = useMemo(() => [...new Set(dialogue?.lines.map((line) => line.role).filter(Boolean) as string[])], [dialogue]);

  useEffect(() => {
    setDialogueId(dialogues[0]?.id || ""); setPracticeRole(""); setItemIndex(0); clearRecording();
    // Reset the exercise whenever the selected grade changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grade]);

  function clearRecording() { setRecordedBlob(null); setRecordedSeconds(0); setNotice(""); }
  function changeMode(next: PracticeMode) { stopRecording(true); setMode(next); setItemIndex(0); clearRecording(); }
  function changeGrade(next: ListeningContent["level"]) { stopRecording(true); setGrade(next); }
  function move(step: number, length: number) { setItemIndex((old) => (old + step + length) % length); clearRecording(); }

  async function getAudioUrl(text: string, purpose: "word" | "sentence") {
    const key = `tts-v1:${purpose}:${text.trim().toLowerCase()}`;
    if (audioUrls.has(key)) return audioUrls.get(key)!;
    let blob = await audioDb.get(key);
    if (!blob) {
      const response = await fetch("/api/tts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, purpose }) });
      if (!response.ok) throw new Error("标准发音加载失败");
      blob = await response.blob(); await audioDb.put(key, blob);
    }
    const url = URL.createObjectURL(blob); audioUrls.set(key, url); return url;
  }

  async function playStandard(text: string, purpose: "word" | "sentence") {
    try {
      playerRef.current?.pause();
      const audio = new Audio(await getAudioUrl(text, purpose)); playerRef.current = audio; await audio.play();
    } catch (error) { setNotice(error instanceof Error ? error.message : "标准发音播放失败"); }
  }

  async function startRecording() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") return setNotice("当前浏览器不支持录音，请换用最新版浏览器");
    try {
      clearRecording();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      streamRef.current = stream; chunksRef.current = [];
      const preferred = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"].find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(stream, preferred ? { mimeType: preferred } : undefined);
      const recordingToken = ++recordingTokenRef.current;
      mediaRecorderRef.current = recorder;
      recorder.ondataavailable = (event) => { if (event.data.size) chunksRef.current.push(event.data); };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (recordingToken === recordingTokenRef.current) {
          if (blob.size) setRecordedBlob(blob);
          setRecordedSeconds(Math.max(1, Math.round((Date.now() - recordStartedRef.current) / 1000)));
        }
        stream.getTracks().forEach((track) => track.stop());
        if (streamRef.current === stream) streamRef.current = null;
        if (recordingToken === recordingTokenRef.current) setRecording(false);
      };
      recordStartedRef.current = Date.now(); recorder.start(); setRecording(true); setNotice("正在录音，说完后点击停止");
    } catch { setNotice("没有获得麦克风权限，请在浏览器设置中允许使用麦克风"); }
  }

  function stopRecording(discard = false) {
    if (discard) { recordingTokenRef.current += 1; setRecording(false); }
    if (mediaRecorderRef.current?.state === "recording") mediaRecorderRef.current.stop();
    else streamRef.current?.getTracks().forEach((track) => track.stop());
  }

  function Recorder({ prompt }: { prompt: string }) {
    return <div className="recorder-box"><p>先听标准发音，再录下自己的声音进行对照。</p><div className="record-actions"><button onClick={() => playStandard(prompt, prompt.trim().split(/\s+/).length === 1 ? "word" : "sentence")}>🔊 标准发音</button>{recording ? <button className="recording" onClick={() => stopRecording()}>■ 停止录音</button> : <button className="record" onClick={startRecording}>● 开始录音</button>}</div>{recordingUrl && <div className="my-recording"><span>我的录音 · {recordedSeconds} 秒</span><audio src={recordingUrl} controls/><button onClick={startRecording}>重新录制</button></div>}{notice && <p className="speak-notice">{notice}</p>}</div>;
  }

  const word = words[itemIndex % words.length];
  const sentence = sentenceLines[itemIndex % Math.max(1, sentenceLines.length)];
  const photo = photos[itemIndex % Math.max(1, photos.length)];
  const pictureSentence = photo?.items[0] ? `I can see ${photo.items[0].en}.` : "This is my picture.";

  return <section className="speaking-practice">
    <div className="privacy-note">🔒 录音只在当前页面临时使用，不上传、不评分，离开后自动清除。</div>
    <div className="speak-tabs"><button className={mode === "word" ? "active" : ""} onClick={() => changeMode("word")}>单词跟读</button><button className={mode === "sentence" ? "active" : ""} onClick={() => changeMode("sentence")}>句子跟读</button><button className={mode === "picture" ? "active" : ""} onClick={() => changeMode("picture")}>看图说话</button><button className={mode === "dialogue" ? "active" : ""} onClick={() => changeMode("dialogue")}>情景对话</button></div>

    {(mode === "sentence" || mode === "dialogue") && <div className="grade-tabs speak-grades">{[1,2,3,4,5,6].map((value) => <button key={value} className={grade === value ? "active" : ""} onClick={() => changeGrade(value as ListeningContent["level"])}>{value} 年级</button>)}</div>}

    {mode === "word" && <><div className="practice-card"><span>WORD</span><h2>{word.en}</h2>{word.phonetic && <em>{word.phonetic}</em>}<p>{word.zh}</p></div><PracticePager index={itemIndex} total={words.length} onMove={(step) => move(step, words.length)}/><Recorder prompt={word.en}/></>}
    {mode === "sentence" && sentence && <><div className="practice-card sentence"><span>SENTENCE</span><h2>{sentence.en}</h2>{sentence.zh && <p>{sentence.zh}</p>}</div><PracticePager index={itemIndex} total={sentenceLines.length} onMove={(step) => move(step, sentenceLines.length)}/><Recorder prompt={sentence.en}/></>}
    {mode === "picture" && (photo ? <><div className="picture-practice">{photoUrl && <img src={photoUrl} alt="学习记录中的照片"/>}<div><span>试着描述这张照片</span><h2>{pictureSentence}</h2><p>也可以不用示例，自己说一到三句。</p></div></div><PracticePager index={itemIndex} total={photos.length} onMove={(step) => move(step, photos.length)}/><Recorder prompt={pictureSentence}/></> : <div className="speak-empty"><span>📷</span><strong>还没有可练习的照片</strong><p>先去“拍一拍”保存一条学习记录吧。</p></div>)}
    {mode === "dialogue" && dialogue && <div className="dialogue-practice"><label>选择场景<select value={dialogue.id} onChange={(event) => { setDialogueId(event.target.value); setPracticeRole(""); clearRecording(); }}>{dialogues.map((item) => <option value={item.id} key={item.id}>{item.title}</option>)}</select></label><div className="role-picker"><span>我来扮演：</span>{roles.map((role) => <button key={role} className={practiceRole === role ? "active" : ""} onClick={() => { setPracticeRole(role); clearRecording(); }}>{role}</button>)}</div>{practiceRole ? <div className="dialogue-lines">{dialogue.lines.map((line) => <DialogueLine key={line.id} line={line} mine={line.role === practiceRole} onPlay={() => playStandard(line.en, "sentence")}/>)}</div> : <p className="choose-role">先选择一个角色。对方台词可以点播放，轮到你的台词时录音练习。</p>}{practiceRole && <Recorder prompt={dialogue.lines.find((line) => line.role === practiceRole)?.en || dialogue.lines[0].en}/>}</div>}
  </section>;
}

function PracticePager({ index, total, onMove }: { index: number; total: number; onMove: (step: number) => void }) {
  return <div className="practice-pager"><button onClick={() => onMove(-1)}>‹ 上一个</button><span>{index + 1} / {total}</span><button onClick={() => onMove(1)}>下一个 ›</button></div>;
}

function DialogueLine({ line, mine, onPlay }: { line: ListeningLine; mine: boolean; onPlay: () => void }) {
  return <article className={mine ? "mine" : "partner"}><b>{line.role}</b><div><strong>{line.en}</strong>{line.zh && <small>{line.zh}</small>}</div>{mine ? <span>轮到我说</span> : <button onClick={onPlay}>🔊</button>}</article>;
}
