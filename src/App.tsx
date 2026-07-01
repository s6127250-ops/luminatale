import { Image, Mic, Moon, Pause, Play, Settings, Sparkles, Type, Volume2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSegmentedTts } from "./audio/useSegmentedTts";
import { StarfieldCanvas } from "./components/StarfieldCanvas";
import { createContinuationStory, generateStory } from "./data/story";
import type { AgeStage, FeedbackRecord, NightInput, Story, UserProfile } from "./types";

type View = "home" | "setup" | "input" | "clues" | "player" | "memory" | "feedback";

const defaultProfile: UserProfile = {
  ageStage: "18+",
  nickname: "旅人",
  favoriteGenre: "自然",
  sleepNeed: "暂时放下烦恼",
  defaultDuration: 15,
  saveStories: true,
};

const feelings = ["平静", "有点累", "还在想事", "想要温暖", "想去远方", "只想听雨"];
const genres = ["自然", "旅行", "安静冒险", "宇宙", "日常治愈"];
const ageStages: AgeStage[] = ["3-5", "6-8", "9-12", "13-17", "18+"];
const durations = [15, 20, 30, 45];
const worldVariants = ["harbor", "rain", "forest", "stars", "orchard"];
const worldVariantSignals: Record<string, string[]> = {
  harbor: ["海边灯塔", "旧码头"],
  rain: ["窗边那场", "旧街窗边"],
  forest: ["杉树林"],
  stars: ["夜航邮船", "观星甲板"],
  orchard: ["草莓冰淇淋", "果园旁的小店"],
};

export function App() {
  const [view, setView] = useState<View>("home");
  const [profile, setProfile] = useState<UserProfile>(() => {
    const saved = localStorage.getItem("luminatale-profile");
    return saved ? JSON.parse(saved) : defaultProfile;
  });
  const [nightInput, setNightInput] = useState<NightInput>({ text: "", voiceNote: "", imageName: "", feeling: feelings[0], quietOnly: false });
  const [story, setStory] = useState<Story | null>(null);
  const [showContinuationChoices, setShowContinuationChoices] = useState(false);
  const [showSupplementInput, setShowSupplementInput] = useState(false);
  const [supplementText, setSupplementText] = useState("");
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    const saved = localStorage.getItem("luminatale-favorites");
    return saved ? JSON.parse(saved) : [];
  });
  const [autoStartPlayback, setAutoStartPlayback] = useState(false);
  const playback = useSegmentedTts(story);

  const memories = useMemo<Story[]>(() => {
    const saved = localStorage.getItem("luminatale-memories");
    return saved ? JSON.parse(saved) : [];
  }, [story]);

  useEffect(() => {
    const pendingId = localStorage.getItem("luminatale-pending-feedback");
    if (!pendingId || story) return;
    const pendingStory = memories.find((item) => item.id === pendingId);
    if (!pendingStory) return;
    setStory(pendingStory);
    setView("feedback");
  }, [memories, story]);

  useEffect(() => {
    localStorage.setItem("luminatale-profile", JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    if (!autoStartPlayback || view !== "player" || !story) return;
    playback.playFromStart();
    setAutoStartPlayback(false);
  }, [autoStartPlayback, playback, story, view]);

  useEffect(() => {
    if (playback.status !== "ended" || !story) return;
    localStorage.setItem("luminatale-pending-feedback", story.id);
  }, [playback.status, story]);

  const createStory = () => {
    const nextStory = generateStory(profile, nightInput);
    setStory(nextStory);
    setView("clues");
  };

  const startStory = () => {
    if (story && profile.saveStories) {
      const nextMemories = [story, ...memories.filter((item) => item.id !== story.id)].slice(0, 6);
      localStorage.setItem("luminatale-memories", JSON.stringify(nextMemories));
    }
    setAutoStartPlayback(true);
    setView("player");
  };

  const startVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setNightInput((current) => ({ ...current, voiceNote: "当前浏览器暂不支持语音识别，可以改用文字输入。" }));
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "zh-CN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const transcript = event.results[0]?.[0]?.transcript ?? "";
      setNightInput((current) => ({ ...current, voiceNote: transcript, text: current.text || transcript }));
    };
    recognition.start();
  };

  const saveFeedback = (feedback: Omit<FeedbackRecord, "storyId" | "createdAt">) => {
    if (!story) return;
    const saved = localStorage.getItem("luminatale-feedback");
    const records: FeedbackRecord[] = saved ? JSON.parse(saved) : [];
    localStorage.setItem(
      "luminatale-feedback",
      JSON.stringify([{ ...feedback, storyId: story.id, createdAt: new Date().toISOString() }, ...records].slice(0, 12)),
    );
    localStorage.removeItem("luminatale-pending-feedback");
    setView("input");
  };

  const toggleFavorite = (storyId: string) => {
    setFavoriteIds((current) => {
      const next = current.includes(storyId) ? current.filter((id) => id !== storyId) : [storyId, ...current];
      localStorage.setItem("luminatale-favorites", JSON.stringify(next));
      return next;
    });
  };

  const regenerateWithWorld = () => {
    const currentStorySignal = [story?.title, story?.clues.destination].filter(Boolean).join(" ");
    const availableVariants = worldVariants.filter((variant) => {
      const isCurrentInputVariant = variant === nightInput.worldVariant;
      const isCurrentStoryVariant = worldVariantSignals[variant]?.some((signal) => currentStorySignal.includes(signal));
      return !isCurrentInputVariant && !isCurrentStoryVariant;
    });
    const nextVariant = availableVariants[Math.floor(Math.random() * availableVariants.length)] || worldVariants[0];
    const nextInput = { ...nightInput, worldVariant: nextVariant };
    setNightInput(nextInput);
    setStory(generateStory(profile, nextInput));
  };

  const applySupplement = () => {
    if (!supplementText.trim()) return;
    const nextInput = {
      ...nightInput,
      text: [nightInput.text, supplementText.trim()].filter(Boolean).join(" "),
    };
    setNightInput(nextInput);
    setStory(generateStory(profile, nextInput));
    setSupplementText("");
    setShowSupplementInput(false);
  };

  const startContinuation = (minutes: 5 | 10) => {
    if (!story) return;
    const nextStory = createContinuationStory(story, minutes);
    setStory(nextStory);
    setAutoStartPlayback(true);
    setShowContinuationChoices(false);
    setView("player");
  };

  const progress = playback.progress;
  const currentSegment = playback.currentSegment;
  const dimming = progress > 0.72 ? (progress - 0.72) / 0.28 : 0;

  return (
    <main className="app-shell" data-view={view}>
      <StarfieldCanvas dimming={view === "player" ? dimming : 0} />
      <nav className="topbar" aria-label="LuminaTale">
        <button className="icon-button" onClick={() => setView("home")} aria-label="回到首页">
          <Moon size={18} />
        </button>
        <span>LuminaTale</span>
        <button className="icon-button" onClick={() => setView("setup")} aria-label="睡前偏好设置">
          <Settings size={18} />
        </button>
      </nav>

      {view === "home" && (
        <section className="page hero-page">
          <p className="eyebrow">Ambient Editorial Interface</p>
          <h1>织星叙语 LuminaTale</h1>
          <p className="lede">今晚，让故事从一束低低的星光开始。</p>
          <button className="primary-action" onClick={() => setView("input")}>
            去找小梦
          </button>
        </section>
      )}

      {view === "setup" && (
        <section className="page editorial-panel">
          <p className="eyebrow">睡前偏好</p>
          <label>
            称呼
            <input value={profile.nickname} onChange={(event) => setProfile({ ...profile, nickname: event.target.value })} />
          </label>
          <div className="choice-row" aria-label="年龄阶段">
            {ageStages.map((stage) => (
              <button className={profile.ageStage === stage ? "selected" : ""} onClick={() => setProfile({ ...profile, ageStage: stage })} key={stage}>
                {stage}
              </button>
            ))}
          </div>
          <div className="choice-row" aria-label="故事类型">
            {genres.map((genre) => (
              <button className={profile.favoriteGenre === genre ? "selected" : ""} onClick={() => setProfile({ ...profile, favoriteGenre: genre })} key={genre}>
                {genre}
              </button>
            ))}
          </div>
          <div className="choice-row" aria-label="故事时长">
            {durations.map((duration) => (
              <button className={profile.defaultDuration === duration ? "selected" : ""} onClick={() => setProfile({ ...profile, defaultDuration: duration })} key={duration}>
                {duration} 分钟
              </button>
            ))}
          </div>
          <button className="primary-action" onClick={() => setView("input")}>
            回到投递星光
          </button>
        </section>
      )}

      {view === "input" && (
        <section className="page editorial-panel">
          <p className="eyebrow">投递星光</p>
          <div className="input-grid">
            <label className="input-mode">
              <span><Type size={16} /> 文字输入</span>
              <textarea
                value={nightInput.text}
                onChange={(event) => setNightInput({ ...nightInput, text: event.target.value })}
                placeholder="一个地点、一个画面，或几个关键词都可以。"
              />
            </label>
            <div className="input-mode">
              <span><Mic size={16} /> 语音输入</span>
              <button className="secondary-action input-command" onClick={startVoiceInput}>轻声说一句</button>
              <p className="muted">{nightInput.voiceNote || "语音会转成今晚的故事线索。"}</p>
            </div>
            <label className="input-mode">
              <span><Image size={16} /> 图像输入</span>
              <input
                type="file"
                accept="image/*"
                onChange={(event) => setNightInput({ ...nightInput, imageName: event.target.files?.[0]?.name ?? "" })}
              />
              <p className="muted">{nightInput.imageName || "图片名称会作为视觉线索进入故事。"}</p>
            </label>
            <aside className="emotion-column">
              <span>基本情绪</span>
              {feelings.map((feeling) => (
                <button className={nightInput.feeling === feeling ? "selected" : ""} onClick={() => setNightInput({ ...nightInput, feeling })} key={feeling}>
                  {feeling}
                </button>
              ))}
            </aside>
          </div>
          <div className="action-row">
            <button className="primary-action" onClick={createStory}>
              让小梦整理星光
            </button>
            <button className="secondary-action" onClick={() => setView("memory")}>星光回忆</button>
          </div>
        </section>
      )}

      {view === "clues" && story && (
        <section className="page editorial-panel">
          <p className="eyebrow">今晚的星光线索</p>
          <h2 className="clue-title">{story.title}</h2>
          <dl className="clue-list">
            <div><dt>线索</dt><dd>{story.clues.remembered.join(" / ")}</dd></div>
            <div><dt>地点</dt><dd>{story.clues.destination}</dd></div>
            <div><dt>节奏</dt><dd>{story.clues.rhythm}</dd></div>
            <div><dt>星光</dt><dd>{story.clues.lightMood}</dd></div>
          </dl>
          <div className="action-row">
            <button className="primary-action" onClick={startStory}>就从这里开始</button>
            <button className="secondary-action" onClick={regenerateWithWorld}>换一种感觉</button>
            <button className="secondary-action" onClick={() => setShowSupplementInput((value) => !value)}>补充一点</button>
          </div>
          {showSupplementInput && (
            <div className="supplement-box">
              <textarea
                value={supplementText}
                onChange={(event) => setSupplementText(event.target.value)}
                placeholder="再补充一个地点、画面或故事线索。"
              />
              <button className="secondary-action input-command" onClick={applySupplement}>加入线索</button>
            </div>
          )}
        </section>
      )}

      {view === "player" && story && currentSegment && (
        <section className="page player-page" style={{ "--sleep-dim": dimming } as React.CSSProperties}>
          <p className="eyebrow">正在播放</p>
          <h2>{story.title}</h2>
          <article className="story-text">
            <span className="story-part-label">{currentSegment.heading}</span>
            {currentSegment.text}
          </article>
          <div className="bedside-light" style={{ backgroundColor: currentSegment.lightColor, opacity: currentSegment.brightness }} />
          <div className="player-controls">
            <button className="icon-button large" onClick={playback.togglePlayback} aria-label={playback.isPlaying ? "暂停" : "播放"}>
              {playback.isPlaying ? <Pause /> : <Play />}
            </button>
            <Volume2 size={18} />
            <progress value={progress} max={1} />
          </div>
          {playback.status === "ended" ? (
            <div className="action-row">
              <button className="secondary-action" onClick={() => setShowContinuationChoices((value) => !value)}>我还醒着</button>
              <button className="secondary-action" onClick={() => setView("feedback")}>睡后反馈</button>
            </div>
          ) : (
            <div className="action-row">
              <button className="secondary-action" onClick={() => setShowContinuationChoices((value) => !value)}>我还醒着</button>
              <button className="secondary-action" onClick={playback.stopPlayback}>停止</button>
            </div>
          )}
          {showContinuationChoices && (
            <div className="choice-row continuation-inline">
              <button onClick={() => startContinuation(5)}>再陪 5 分钟</button>
              <button onClick={() => startContinuation(10)}>再陪 10 分钟</button>
              <button onClick={() => { playback.stopPlayback(); setShowContinuationChoices(false); }}>保持星光，不再说话</button>
            </div>
          )}
        </section>
      )}

      {view === "feedback" && story && (
        <section className="page editorial-panel">
          <p className="eyebrow">睡后反馈</p>
          <h2>昨晚的故事、亮度和主题，适合以后继续吗？</h2>
          <div className="choice-row">
            <button onClick={() => saveFeedback({ feltSofter: "yes", brightnessComfort: "soft", wantsSimilar: true })}>适合，保持类似</button>
            <button onClick={() => saveFeedback({ feltSofter: "some", brightnessComfort: "bright", wantsSimilar: true })}>星光再暗一点</button>
            <button onClick={() => saveFeedback({ feltSofter: "no", brightnessComfort: "dim", wantsSimilar: false })}>换一种方向</button>
          </div>
        </section>
      )}

      {view === "memory" && (
        <section className="page editorial-panel">
          <p className="eyebrow">星光回忆</p>
          <div className="memory-list">
            {memories.length === 0 ? (
              <p className="muted">还没有保存的故事。</p>
            ) : (
              memories.map((item) => (
                <div className="memory-row" key={item.id}>
                  <button className="memory-item" onClick={() => { setStory(item); setView("player"); }}>
                    <Sparkles size={16} />
                    <span>{item.title}</span>
                    <small>{item.totalDuration} 分钟 · 再次聆听</small>
                  </button>
                  <button className={favoriteIds.includes(item.id) ? "memory-favorite selected" : "memory-favorite"} onClick={() => toggleFavorite(item.id)}>
                    {favoriteIds.includes(item.id) ? "已收藏" : "收藏"}
                  </button>
                </div>
              ))
            )}
          </div>
          <button className="primary-action" onClick={() => setView("input")}>
            投递新的星光
          </button>
        </section>
      )}
    </main>
  );
}
