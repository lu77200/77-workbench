"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Tab = "today" | "calendar" | "tasks" | "idea" | "topics" | "viral" | "review" | "life" | "data";
type Area = "工作" | "自媒体" | "生活";
type Todo = { id: number; text: string; done: boolean; area: Area; dueDate?: string; dueTime?: string };
type CalEvent = { id: number; title: string; date: string; time: string; area: Area };
type Topic = { id: number; title: string; angle: string; platform: string; status: string };
type ViralAnalysis = { score: number; hook: string; audience: string; reasons: string[]; structure: string; angles: string[]; advice: string };
type Viral = { id: number; title: string; url: string; platform: string; hook: string; lesson: string; structure?: string; sourceText?: string; analysis?: ViralAnalysis; mediaKey?: string; mediaUrl?: string; mediaType?: "image"|"video"; mediaName?: string };
type CreatorAccount = "工作账号" | "自媒体账号";
type Review = { date: string; account: CreatorAccount; ideas: number; scripts: number; filmed: number; edited: number; published: number; note: string };
type Habit = { id: number; name: string; area: Area; target: number; points: number; core: boolean; doneDates: string[] };
type InboxItem = { id: number; text: string; createdAt: string };
type AppState = { todos: Todo[]; events: CalEvent[]; topics: Topic[]; virals: Viral[]; reviews: Review[]; habits: Habit[]; inbox: InboxItem[]; inspirations: string[]; reading: string; journal: string; exercise: boolean; experienceDone: boolean; weeklyGoal: number; rewardText: string };

const areas: Area[] = ["工作", "自媒体", "生活"];
const nav: { id: Tab; icon: string; label: string; sub: string }[] = [
  { id: "today", icon: "⌂", label: "今日工作台", sub: "今天最重要的事" },
  { id: "calendar", icon: "▦", label: "三域日历", sub: "工作 · 自媒体 · 生活" },
  { id: "tasks", icon: "✓", label: "Todo 与打卡", sub: "稳定推进" },
  { id: "idea", icon: "✦", label: "灵感生成器", sub: "从想法到候选选题" },
  { id: "topics", icon: "◫", label: "正式选题库", sub: "进入创作流程" },
  { id: "viral", icon: "↗", label: "网络爆款库", sub: "参考与拆解" },
  { id: "review", icon: "◎", label: "创作复盘", sub: "记录真实产出" },
  { id: "life", icon: "◌", label: "阅读与生活", sub: "手帐 · 运动 · 新体验" },
  { id: "data", icon: "↓", label: "数据与账户", sub: "同步 · 备份 · 导出" },
];

const seed: AppState = {
  todos: [
    { id: 1, text: "完成今天最重要的一项工作", done: false, area: "工作", dueDate: new Date().toISOString().slice(0,10), dueTime: "10:00" },
    { id: 2, text: "推进一条内容到下一个阶段", done: false, area: "自媒体", dueDate: new Date().toISOString().slice(0,10), dueTime: "15:00" },
  ],
  events: [
    { id: 11, title: "集中处理工作", date: new Date().toISOString().slice(0,10), time: "10:00", area: "工作" },
    { id: 12, title: "脚本与拍摄", date: new Date().toISOString().slice(0,10), time: "15:00", area: "自媒体" },
    { id: 13, title: "散步与阅读", date: new Date().toISOString().slice(0,10), time: "20:00", area: "生活" },
  ],
  topics: [],
  virals: [],
  reviews: [],
  habits: [
    { id: 101, name: "阅读", area: "生活", target: 5, points: 3, core: true, doneDates: [] },
    { id: 102, name: "写手帐", area: "生活", target: 5, points: 3, core: true, doneDates: [] },
    { id: 103, name: "运动", area: "生活", target: 3, points: 5, core: true, doneDates: [] },
    { id: 104, name: "新体验", area: "生活", target: 3, points: 5, core: true, doneDates: [] },
  ],
  inbox: [],
  inspirations: [],
  reading: "",
  journal: "",
  exercise: false,
  experienceDone: false,
  weeklyGoal: 100,
  rewardText: "去吃一次最近很想吃的东西",
};

const experiences = [
  "换一条没有走过的路，散步 15 分钟",
  "去一家没去过的小店，只观察不做任务",
  "挑一个陌生主题，读 10 分钟",
  "用照片记录今天最容易忽略的 5 个细节",
  "尝试一种没吃过的食物或饮品",
  "把今天的一页手帐换一种布局",
  "给一个很久没联系的人发一句真诚问候",
];

function dateKey(d: Date) { return d.toISOString().slice(0, 10); }
function monthDays(view: Date) {
  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const start = new Date(first); start.setDate(first.getDate() - first.getDay());
  return Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
}
function makeAngles(raw: string): Topic[] {
  const idea = raw.trim().replace(/[。！？!?]+$/, "");
  return [
    { id: Date.now()+1, title: `我为什么开始重新思考「${idea}」`, angle: "个人经历：从一个真实转折切入", platform: "小红书", status: "候选" },
    { id: Date.now()+2, title: `关于「${idea}」，大多数人忽略了这件事`, angle: "反常识观点：制造认知差", platform: "抖音", status: "候选" },
    { id: Date.now()+3, title: `如果你也在经历「${idea}」，可以先做这 3 步`, angle: "实用方法：给出低门槛行动", platform: "小红书", status: "候选" },
    { id: Date.now()+4, title: `「${idea}」背后，其实是很多女生共同的处境`, angle: "群体共鸣：从个人连接到女性成长", platform: "视频号", status: "候选" },
  ];
}

function normalizeState(value: Partial<AppState> | null): AppState {
  return {
    ...seed,
    ...(value ?? {}),
    todos: value?.todos ?? seed.todos,
    events: value?.events ?? seed.events,
    topics: value?.topics ?? [],
    virals: value?.virals ?? [],
    reviews: (value?.reviews ?? []).map(r => ({ ...r, account: r.account ?? "自媒体账号" })),
    habits: value?.habits ?? seed.habits,
    inbox: value?.inbox ?? [],
    inspirations: value?.inspirations ?? [],
  };
}

export default function Workbench({ accountEmail }: { accountEmail: string | null }) {
  const [active, setActive] = useState<Tab>("today");
  const [state, setState] = useState<AppState>(seed);
  const [ready, setReady] = useState(false);
  const [sync, setSync] = useState<"正在读取"|"已同步"|"本机预览"|"等待登录"|"同步中">("正在读取");
  const [menu, setMenu] = useState(false);
  const [areaFilter, setAreaFilter] = useState<Area | "全部">("全部");
  const [viewMonth, setViewMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(dateKey(new Date()));
  const [eventTitle, setEventTitle] = useState("");
  const [eventArea, setEventArea] = useState<Area>("工作");
  const [eventTime, setEventTime] = useState("09:00");
  const [todoText, setTodoText] = useState("");
  const [todoArea, setTodoArea] = useState<Area>("工作");
  const [todoDate, setTodoDate] = useState("");
  const [todoTime, setTodoTime] = useState("09:00");
  const [ideaInput, setIdeaInput] = useState("");
  const [candidates, setCandidates] = useState<Topic[]>([]);
  const [viralTitle, setViralTitle] = useState("");
  const [viralUrl, setViralUrl] = useState("");
  const [viralPlatform, setViralPlatform] = useState("小红书");
  const [experience, setExperience] = useState(experiences[0]);
  const [manualTopic, setManualTopic] = useState("");
  const [manualPlatform, setManualPlatform] = useState("小红书");
  const [scraping, setScraping] = useState(false);
  const [scrapeMessage, setScrapeMessage] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const [analyzingId, setAnalyzingId] = useState<number | null>(null);
  const [creatorAccount, setCreatorAccount] = useState<CreatorAccount>("工作账号");
  const [calendarKind, setCalendarKind] = useState<"任务"|"日程">("任务");
  const [habitName, setHabitName] = useState("");
  const [habitArea, setHabitArea] = useState<Area>("生活");
  const [habitTarget, setHabitTarget] = useState(5);
  const [captureOpen, setCaptureOpen] = useState(false);
  const [captureText, setCaptureText] = useState("");
  const [detailMode, setDetailMode] = useState<"today"|"month">("today");
  const [historyMonth, setHistoryMonth] = useState(new Date());
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetch("/api/state").then(async r => {
      if (!r.ok) throw new Error();
      const data = await r.json();
      if (data.state) setState(normalizeState(data.state));
      setSync(accountEmail ? "已同步" : "本机预览");
    }).catch(() => {
      const local = localStorage.getItem("77-workbench-v2");
      if (local) try { setState(normalizeState(JSON.parse(local))); } catch {}
      setSync(accountEmail ? "同步中" : "等待登录");
    }).finally(() => setReady(true));
  }, [accountEmail]);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem("77-workbench-v2", JSON.stringify(state));
    setSync(accountEmail ? "同步中" : "本机预览");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      fetch("/api/state", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ state }) })
        .then(r => { if (r.ok) setSync(accountEmail ? "已同步" : "本机预览"); })
        .catch(() => setSync(accountEmail ? "同步中" : "本机预览"));
    }, 700);
    return () => { if (saveTimer.current) clearTimeout(saveTimer.current); };
  }, [state, ready, accountEmail]);

  const today = dateKey(new Date());
  const todayEvents = state.events.filter(e => e.date === today);
  const doneTodos = state.todos.filter(t => t.done).length;
  const emptyReview: Review = { date: today, account: creatorAccount, ideas: 0, scripts: 0, filmed: 0, edited: 0, published: 0, note: "" };
  const todayReview = state.reviews.find(r => r.date === today && r.account === creatorAccount) ?? emptyReview;
  const reviewScore = (r: Review) => r.ideas*2+r.scripts*6+r.filmed*10+r.edited*8+r.published*20;
  const habitPoints = state.habits.reduce((sum,h)=>sum+(h.doneDates.includes(today)?h.points:0),0);
  const points = state.reviews.reduce((sum,r) => sum+reviewScore(r),0) + state.todos.filter(t=>t.done).length*3 + habitPoints;
  const workPoints = state.reviews.filter(r=>r.account==="工作账号").reduce((sum,r)=>sum+reviewScore(r),0);
  const mediaPoints = state.reviews.filter(r=>r.account==="自媒体账号").reduce((sum,r)=>sum+reviewScore(r),0);
  const weekPoints = workPoints + mediaPoints + habitPoints;
  const days = useMemo(() => monthDays(viewMonth), [viewMonth]);
  const historyDays = useMemo(() => monthDays(historyMonth), [historyMonth]);
  const historyPrefix = `${historyMonth.getFullYear()}-${String(historyMonth.getMonth()+1).padStart(2,"0")}`;
  const monthReviews = state.reviews.filter(r=>r.date.startsWith(historyPrefix));
  const monthWorkPoints = monthReviews.filter(r=>r.account==="工作账号").reduce((sum,r)=>sum+reviewScore(r),0);
  const monthMediaPoints = monthReviews.filter(r=>r.account==="自媒体账号").reduce((sum,r)=>sum+reviewScore(r),0);

  function addEvent() {
    if (!eventTitle.trim()) return;
    if (calendarKind === "任务") {
      setState(s => ({ ...s, todos: [...s.todos, { id: Date.now(), text: eventTitle.trim(), done: false, area: eventArea, dueDate: selectedDate, dueTime: eventTime }] }));
    } else {
      setState(s => ({ ...s, events: [...s.events, { id: Date.now(), title: eventTitle.trim(), date: selectedDate, time: eventTime, area: eventArea }] }));
    }
    setEventTitle("");
  }
  function addTodo() {
    if (!todoText.trim()) return;
    setState(s => ({ ...s, todos: [...s.todos, { id: Date.now(), text: todoText.trim(), done: false, area: todoArea, dueDate: todoDate || undefined, dueTime: todoDate ? todoTime : undefined }] }));
    setTodoText("");
  }
  function saveReview<K extends keyof Review>(key: K, value: Review[K]) {
    setState(s => {
      const exists = s.reviews.some(r => r.date === today && r.account === creatorAccount);
      return { ...s, reviews: exists ? s.reviews.map(r => r.date === today && r.account === creatorAccount ? { ...r, [key]: value } : r) : [...s.reviews, { ...todayReview, [key]: value }] };
    });
  }
  function toggleHabit(id: number) {
    setState(s=>({...s,habits:s.habits.map(h=>h.id===id?{...h,doneDates:h.doneDates.includes(today)?h.doneDates.filter(d=>d!==today):[...h.doneDates,today]}:h)}));
  }
  function captureInbox() {
    if (!captureText.trim()) return;
    setState(s=>({...s,inbox:[{id:Date.now(),text:captureText.trim(),createdAt:new Date().toISOString()},...s.inbox]}));
    setCaptureText("");
    setCaptureOpen(false);
  }
  function organizeInbox(item: InboxItem, area: Area) {
    setState(s=>({...s,todos:[...s.todos,{id:item.id,text:item.text,done:false,area}],inbox:s.inbox.filter(x=>x.id!==item.id)}));
  }
  async function scrapeViral() {
    if (!viralUrl.trim()) { setScrapeMessage("请先粘贴公开链接"); return; }
    setScraping(true);
    setScrapeMessage("正在真实访问链接并提取正文…");
    try {
      const response = await fetch("/api/scrape", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: viralUrl, title: viralTitle }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setState(s => ({ ...s, virals: [...s.virals, {
        id: Date.now(), title: data.title || viralTitle || "未命名内容", url: viralUrl,
        platform: viralPlatform, hook: data.hook, structure: data.structure, lesson: data.lesson,
      }] }));
      setViralTitle(""); setViralUrl("");
      setScrapeMessage("已访问网页并完成基础拆解");
    } catch {
      setScrapeMessage("该链接暂时无法抓取，可能需要登录或受到平台限制。");
    } finally {
      setScraping(false);
    }
  }
  async function uploadViralMedia() {
    if (!uploadFile) { setUploadMessage("请先选择一张截图或一个视频"); return; }
    setUploading(true);
    setUploadMessage("正在保存到你的私人文件空间…");
    try {
      const form = new FormData();
      form.append("file", uploadFile);
      const response = await fetch("/api/upload", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setState(s => ({ ...s, virals: [...s.virals, {
        id: Date.now(),
        title: viralTitle.trim() || uploadFile.name.replace(/\.[^.]+$/, ""),
        url: viralUrl.trim(),
        platform: viralPlatform,
        hook: "素材已保存，请根据画面或口播补充开头钩子",
        structure: "等待手动拆解",
        lesson: "保留素材作为参考，转化时加入你的真实经历和个人判断。",
        mediaKey: data.key, mediaUrl: data.url, mediaType: data.type, mediaName: data.name,
      }] }));
      setUploadFile(null); setViralTitle(""); setViralUrl("");
      setUploadMessage("素材已上传，可以在下方直接预览");
    } catch (error) {
      setUploadMessage(error instanceof Error && error.message ? error.message : "上传失败，请稍后重试");
    } finally {
      setUploading(false);
    }
  }
  async function analyzeViral(item: Viral) {
    setAnalyzingId(item.id);
    setUploadMessage("DeepSeek 正在分析素材…");
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: item.title, platform: item.platform, sourceText: item.sourceText, hook: item.hook, structure: item.structure }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (data.error === "ai_not_configured") throw new Error("DeepSeek 密钥尚未配置");
        if (data.error === "material_too_short") throw new Error("请先补充素材文字、字幕或画面描述");
        throw new Error(data.detail || "AI 分析暂时失败");
      }
      setState(s => ({ ...s, virals: s.virals.map(v => v.id === item.id ? { ...v, analysis: data } : v) }));
      setUploadMessage("AI 分析完成，结果已自动保存");
    } catch (error) {
      setUploadMessage(error instanceof Error ? error.message : "AI 分析暂时失败");
    } finally {
      setAnalyzingId(null);
    }
  }
  function exportData(type: "json"|"csv") {
    let content = JSON.stringify(state, null, 2), mime = "application/json", name = "77-workbench-backup.json";
    if (type === "csv") {
      content = "\ufeff类型,日期,板块,内容,状态\n" + [
        ...state.todos.map(t => `待办,,${t.area},"${t.text.replaceAll('"','""')}",${t.done?"完成":"未完成"}`),
        ...state.events.map(e => `日程,${e.date} ${e.time},${e.area},"${e.title.replaceAll('"','""')}",`),
        ...state.topics.map(t => `选题,,自媒体,"${t.title.replaceAll('"','""')}",${t.status}`),
      ].join("\n");
      mime = "text/csv"; name = "77-workbench-data.csv";
    }
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([content], {type:mime})); a.download = name; a.click(); URL.revokeObjectURL(a.href);
  }

  const screen = (() => {
    if (active === "today") return <div className="page-stack">
      <section className="hero">
        <div><span className="eyebrow">77 · PERSONAL OPERATING SYSTEM</span><h1>今天，只推进真正重要的事</h1><p>工作、自媒体和生活，各自前进一步。</p></div>
        <div className="level"><small>本周能量</small><strong>{points}</strong><span>每一次真实行动都会积累</span></div>
      </section>
      <div className="domain-grid">{areas.map(area => <article className={`domain-card ${area}`} key={area}><header><span>{area}</span><button onClick={()=>{setActive("calendar");setAreaFilter(area)}}>查看排期 →</button></header><strong>{state.todos.find(t=>t.area===area&&!t.done)?.text ?? "今天已完成"}</strong><small>{todayEvents.filter(e=>e.area===area).length} 项日程</small></article>)}</div>
      <div className="today-grid">
        <section className="panel"><div className="panel-title"><div><span className="mini-label">TODAY</span><h2>今日三件事</h2></div><button className="text-btn" onClick={()=>setActive("tasks")}>全部 →</button></div><div className="todo-list">{state.todos.filter(t=>!t.done).slice(0,3).map(t=><label className="todo" key={t.id}><button className="check" onClick={()=>setState(s=>({...s,todos:s.todos.map(x=>x.id===t.id?{...x,done:true}:x)}))}></button><span className={`area-dot ${t.area}`}/><span className="task-copy"><strong>{t.text}</strong><small>{t.area}</small></span></label>)}</div></section>
        <section className="panel experience"><div className="panel-title"><div><span className="mini-label">TODAY'S SPARK</span><h2>今日微体验</h2></div></div><span className="time-pill">约 15 分钟 · 低门槛</span><h3>{experience}</h3><p>不等动力出现，给行动一个具体契机。</p><div><button className="primary-btn" onClick={()=>setState(s=>({...s,experienceDone:!s.experienceDone}))}>{state.experienceDone?"✓ 已体验":"接受今天的体验"}</button><button className="ghost-btn" onClick={()=>setExperience(experiences[(experiences.indexOf(experience)+1)%experiences.length])}>换一个</button></div></section>
      </div>
      <section className="panel daily-line"><span>今日产出</span><strong>{todayReview.scripts} 脚本 · {todayReview.filmed} 拍摄 · {todayReview.edited} 剪辑 · {todayReview.published} 发布</strong><button onClick={()=>setActive("review")}>记录今天 →</button></section>
    </div>;

    if (active === "calendar") return <div className="page-stack">
      <div className="section-intro"><span className="eyebrow">THREE WORLDS, ONE RHYTHM</span><h1>三域日历</h1><p>分别安排工作、自媒体和生活，也可以叠加查看完整的一天。</p></div>
      <div className="calendar-tools"><div className="segmented">{(["全部",...areas] as const).map(a=><button className={areaFilter===a?"selected":""} onClick={()=>setAreaFilter(a)} key={a}>{a}</button>)}</div><div className="month-switch"><button onClick={()=>setViewMonth(new Date(viewMonth.getFullYear(),viewMonth.getMonth()-1,1))}>‹</button><strong>{viewMonth.getFullYear()}年 {viewMonth.getMonth()+1}月</strong><button onClick={()=>setViewMonth(new Date(viewMonth.getFullYear(),viewMonth.getMonth()+1,1))}>›</button></div></div>
      <div className="calendar-wrap"><div className="calendar"><div className="weekdays">{["日","一","二","三","四","五","六"].map(x=><span key={x}>{x}</span>)}</div><div className="month-grid">{days.map(d=>{const key=dateKey(d);const events=state.events.filter(e=>e.date===key&&(areaFilter==="全部"||e.area===areaFilter));const tasks=state.todos.filter(t=>t.dueDate===key&&(areaFilter==="全部"||t.area===areaFilter));return <button className={`day ${key===today?"today":""} ${key===selectedDate?"picked":""} ${d.getMonth()!==viewMonth.getMonth()?"muted":""}`} key={key} onClick={()=>setSelectedDate(key)}><b>{d.getDate()}</b><div>{tasks.slice(0,2).map(t=><span className={`${t.area} calendar-task ${t.done?"task-done":""}`} key={`t${t.id}`}>□ {t.dueTime} {t.text}</span>)}{events.slice(0,2).map(e=><span className={e.area} key={`e${e.id}`}>{e.time} {e.title}</span>)}</div></button>})}</div></div>
      <aside className="event-editor panel"><span className="mini-label">NEW ITEM</span><h2>{selectedDate}</h2><div className="kind-switch"><button className={calendarKind==="任务"?"selected":""} onClick={()=>setCalendarKind("任务")}>可完成任务</button><button className={calendarKind==="日程"?"selected":""} onClick={()=>setCalendarKind("日程")}>普通日程</button></div><label>{calendarKind}<input value={eventTitle} onChange={e=>setEventTitle(e.target.value)} placeholder="要安排什么？"/></label><label>时间<input type="time" value={eventTime} onChange={e=>setEventTime(e.target.value)}/></label><label>板块<select value={eventArea} onChange={e=>setEventArea(e.target.value as Area)}>{areas.map(a=><option key={a}>{a}</option>)}</select></label><button className="primary-btn" onClick={addEvent}>加入日历</button><div className="event-list">{state.todos.filter(t=>t.dueDate===selectedDate).map(t=><div key={`t${t.id}`}><button className={`mini-check ${t.done?"done":""}`} onClick={()=>setState(s=>({...s,todos:s.todos.map(x=>x.id===t.id?{...x,done:!x.done}:x)}))}>{t.done?"✓":""}</button><p><strong>{t.dueTime} {t.text}</strong><small>{t.area} · 任务</small></p><button onClick={()=>setState(s=>({...s,todos:s.todos.filter(x=>x.id!==t.id)}))}>×</button></div>)}{state.events.filter(e=>e.date===selectedDate).map(e=><div key={`e${e.id}`}><span className={`area-dot ${e.area}`}/><p><strong>{e.time} {e.title}</strong><small>{e.area} · 日程</small></p><button onClick={()=>setState(s=>({...s,events:s.events.filter(x=>x.id!==e.id)}))}>×</button></div>)}</div></aside></div>
    </div>;

    if (active === "tasks" && detailMode === "month") return <div className="page-stack"><div className="section-intro"><span className="eyebrow">MONTHLY ROUTINES</span><h1>本月习惯记录</h1><p>每天只需打卡，月度完成情况会自动沉淀在这里。</p></div><div className="history-summary">{state.habits.slice(0,4).map(h=>{const count=h.doneDates.filter(d=>d.startsWith(historyPrefix)).length;return <article key={h.id}><span>{h.name}</span><strong>{count}</strong><small>天完成</small></article>})}</div><div className="habit-history-list">{state.habits.map(h=>{const count=h.doneDates.filter(d=>d.startsWith(historyPrefix)).length;return <section className="panel habit-history" key={h.id}><header><div><h2>{h.name}</h2><p>本月完成 {count} 天</p></div><strong>{Math.round(count/new Date(historyMonth.getFullYear(),historyMonth.getMonth()+1,0).getDate()*100)}%</strong></header><div className="mini-month">{historyDays.map(d=>{const key=dateKey(d);return <span className={`${h.doneDates.includes(key)?"done":""} ${d.getMonth()!==historyMonth.getMonth()?"muted":""}`} key={key}>{d.getDate()}</span>})}</div></section>})}</div></div>;

    if (active === "review" && detailMode === "month") return <div className="page-stack"><div className="section-intro"><span className="eyebrow">MONTHLY CREATION</span><h1>本月创作复盘</h1><p>工作账号和自媒体账号分别统计，也能看到合计结果。</p></div><section className="score-split"><article><span>工作账号</span><strong>{monthWorkPoints}</strong><small>本月积分</small></article><div className="score-plus">＋</div><article><span>自媒体账号</span><strong>{monthMediaPoints}</strong><small>本月积分</small></article><div className="score-equal">＝</div><article className="total"><span>本月合计</span><strong>{monthWorkPoints+monthMediaPoints}</strong><small>创作积分</small></article></section><div className="month-review-stats">{(["ideas","scripts","filmed","edited","published"] as const).map((key,i)=><article key={key}><span>{["灵感","脚本","拍摄","剪辑","发布"][i]}</span><strong>{monthReviews.reduce((sum,r)=>sum+r[key],0)}</strong></article>)}</div><section className="panel history-calendar"><div className="history-weekdays">{["日","一","二","三","四","五","六"].map(x=><span key={x}>{x}</span>)}</div><div className="history-days">{historyDays.map(d=>{const key=dateKey(d);const daily=monthReviews.filter(r=>r.date===key);const score=daily.reduce((sum,r)=>sum+reviewScore(r),0);return <div className={d.getMonth()!==historyMonth.getMonth()?"muted":""} key={key}><b>{d.getDate()}</b>{score>0&&<span>{score}分</span>}</div>})}</div></section></div>;

    if (active === "life" && detailMode === "month") {const cores=state.habits.filter(h=>["阅读","写手帐","运动","新体验"].includes(h.name));const activeDays=new Set(cores.flatMap(h=>h.doneDates.filter(d=>d.startsWith(historyPrefix))));const fullDays=historyDays.filter(d=>{const key=dateKey(d);return d.getMonth()===historyMonth.getMonth()&&cores.length===4&&cores.every(h=>h.doneDates.includes(key))}).length;return <div className="page-stack"><div className="section-intro"><span className="eyebrow">MONTHLY GARDEN</span><h1>本月生活花园</h1><p>这个月有 {activeDays.size} 天，你认真照顾了自己的生活。</p></div><div className="history-summary">{cores.map(h=><article key={h.id}><span>{h.name}</span><strong>{h.doneDates.filter(d=>d.startsWith(historyPrefix)).length}</strong><small>天</small></article>)}</div><section className="panel life-month"><header><h2>{fullDays} 天四片花瓣全部开放</h2><p>黄色花瓣代表当天完成，空心花瓣代表还没有记录。</p></header><div className="history-weekdays">{["日","一","二","三","四","五","六"].map(x=><span key={x}>{x}</span>)}</div><div className="life-history-days">{historyDays.map(d=>{const key=dateKey(d);return <div className={d.getMonth()!==historyMonth.getMonth()?"muted":""} key={key}><b>{d.getDate()}</b><span>{cores.map(h=><i className={h.doneDates.includes(key)?"done":""} key={h.id}/>)}</span></div>})}</div></section></div>}

    if (active === "tasks") return <div className="page-stack"><div className="section-intro"><span className="eyebrow">SMALL STEPS, REAL PROGRESS</span><h1>Todo 与习惯</h1><p>设置日期的任务会自动进入日历；从任意入口完成，另一边同步更新。</p></div><div className="task-columns">{areas.map(area=><section className={`panel task-col ${area}`} key={area}><div className="panel-title"><h2>{area}</h2><span>{state.todos.filter(t=>t.area===area&&t.done).length}/{state.todos.filter(t=>t.area===area).length}</span></div><div className="todo-list">{state.todos.filter(t=>t.area===area).map(t=><label className={`todo ${t.done?"done":""}`} key={t.id}><button className="check" onClick={()=>setState(s=>({...s,todos:s.todos.map(x=>x.id===t.id?{...x,done:!x.done}:x)}))}>{t.done?"✓":""}</button><span className="task-copy"><strong>{t.text}</strong><small>{t.dueDate?`${t.dueDate} ${t.dueTime??""} · 已同步日历`:"待安排"}</small></span><button className="remove" onClick={()=>setState(s=>({...s,todos:s.todos.filter(x=>x.id!==t.id)}))}>×</button></label>)}</div></section>)}</div><div className="panel add-row task-add"><input value={todoText} onChange={e=>setTodoText(e.target.value)} placeholder="添加一项具体行动…"/><select value={todoArea} onChange={e=>setTodoArea(e.target.value as Area)}>{areas.map(a=><option key={a}>{a}</option>)}</select><input type="date" value={todoDate} onChange={e=>setTodoDate(e.target.value)}/><input type="time" value={todoTime} onChange={e=>setTodoTime(e.target.value)} disabled={!todoDate}/><button className="primary-btn" onClick={addTodo}>添加</button></div><section className="habit-section"><div className="section-intro compact"><span className="eyebrow">MY ROUTINES</span><h1>我的日常习惯</h1><p>按周目标累计，不会因为漏掉一天全部归零。</p></div><div className="habit-grid">{state.habits.map(h=><article className={`habit-card ${h.doneDates.includes(today)?"checked":""}`} key={h.id}><button className="habit-main" onClick={()=>toggleHabit(h.id)}><span className="habit-icon">{h.doneDates.includes(today)?"✓":"○"}</span><span><strong>{h.name}</strong><small>本周目标 {h.target} 次 · +{h.points} 分</small></span></button><div className="habit-week">{Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);const key=dateKey(d);return <i className={h.doneDates.includes(key)?"done":""} key={key}/>})}</div><button className="remove" onClick={()=>setState(s=>({...s,habits:s.habits.filter(x=>x.id!==h.id)}))}>删除</button></article>)}</div><div className="panel habit-add"><input value={habitName} onChange={e=>setHabitName(e.target.value)} placeholder="添加日常习惯…"/><select value={habitArea} onChange={e=>setHabitArea(e.target.value as Area)}>{areas.map(a=><option key={a}>{a}</option>)}</select><label>每周目标<input type="number" min="1" max="7" value={habitTarget} onChange={e=>setHabitTarget(Number(e.target.value)||1)}/></label><button className="primary-btn" onClick={()=>{if(!habitName.trim())return;setState(s=>({...s,habits:[...s.habits,{id:Date.now(),name:habitName.trim(),area:habitArea,target:habitTarget,points:3,core:s.habits.filter(h=>h.core).length<5,doneDates:[]}]}));setHabitName("")}}>创建习惯</button></div></section></div>;

    if (active === "idea") return <div className="page-stack">
      <div className="section-intro"><span className="eyebrow">FROM A SPARK TO A STORY</span><h1>灵感生成器</h1><p>先完整保存真实灵感，再决定是否把它发展成选题。</p></div>
      <section className="idea-generator"><textarea value={ideaInput} onChange={e=>setIdeaInput(e.target.value)} placeholder="记录当时的场景、感受和你真正想说的话…"/><div className="idea-actions"><button onClick={()=>{if(!ideaInput.trim())return;setState(s=>({...s,inspirations:[ideaInput.trim(),...s.inspirations]}));setIdeaInput("")}}>只保存灵感</button><button onClick={()=>ideaInput.trim()&&setCandidates(makeAngles(ideaInput))}>基础发展</button></div></section>
      <p className="capability-note">真正的 AI 个性化生成需要接入模型服务；当前“基础发展”不会冒充 AI。你的原始灵感会完整保留在下面。</p>
      {candidates.length>0&&<div className="candidate-grid">{candidates.map(c=><article className="idea-card" key={c.id}><div><span>{c.platform}</span><small>{c.angle}</small></div><h2>{c.title}</h2><footer><button className="primary-btn" onClick={()=>{setState(s=>({...s,topics:[...s.topics,{...c,status:"待写脚本"}]}));setCandidates(x=>x.filter(i=>i.id!==c.id))}}>加入选题库</button><button className="ghost-btn" onClick={()=>setCandidates(x=>x.filter(i=>i.id!==c.id))}>不适合</button></footer></article>)}</div>}
      <section className="panel inspiration-list"><div className="panel-title"><div><span className="mini-label">RAW IDEAS</span><h2>我的灵感</h2></div><span>{state.inspirations.length} 条</span></div>{state.inspirations.length===0?<p>先保存一条未经加工的真实想法。</p>:state.inspirations.map((idea,i)=><article key={`${idea}-${i}`}><p>{idea}</p><div><button onClick={()=>{setIdeaInput(idea);setCandidates(makeAngles(idea));window.scrollTo({top:0,behavior:"smooth"})}}>发展选题</button><button onClick={()=>setState(s=>({...s,inspirations:s.inspirations.filter((_,x)=>x!==i)}))}>删除</button></div></article>)}</section>
    </div>;

    if (active === "topics") return <div className="page-stack"><div className="section-intro"><span className="eyebrow">CONTENT PIPELINE</span><h1>正式选题库</h1><p>从灵感进入，也可以直接手动添加一个已经想清楚的选题。</p></div><section className="panel manual-topic"><input value={manualTopic} onChange={e=>setManualTopic(e.target.value)} placeholder="手动输入选题标题…"/><select value={manualPlatform} onChange={e=>setManualPlatform(e.target.value)}><option>小红书</option><option>抖音</option><option>视频号</option><option>其他</option></select><button className="primary-btn" onClick={()=>{if(!manualTopic.trim())return;setState(s=>({...s,topics:[...s.topics,{id:Date.now(),title:manualTopic.trim(),angle:"手动添加",platform:manualPlatform,status:"待写脚本"}]}));setManualTopic("")}}>添加到选题库</button></section>{state.topics.length===0?<Empty text="还没有正式选题，可以手动添加，或者去灵感生成器发展一个想法。" action={()=>setActive("idea")}/>:<div className="topic-board">{["待写脚本","待拍摄","待剪辑","待发布","已发布"].map(status=><section key={status}><header>{status}<span>{state.topics.filter(t=>t.status===status).length}</span></header>{state.topics.filter(t=>t.status===status).map(t=><article className="topic-card" key={t.id}><span>{t.platform}</span><h3>{t.title}</h3><small>{t.angle}</small><select value={t.status} onChange={e=>setState(s=>({...s,topics:s.topics.map(x=>x.id===t.id?{...x,status:e.target.value}:x)}))}>{["待写脚本","待拍摄","待剪辑","待发布","已发布"].map(x=><option key={x}>{x}</option>)}</select></article>)}</section>)}</div>}</div>;

    if (active === "viral") return <div className="page-stack">
      <div className="section-intro"><span className="eyebrow">LEARN, DON&apos;T COPY</span><h1>网络爆款库</h1><p>链接打不开也没关系：可以直接上传截图或视频，把参考素材完整留在私人工作台。</p></div>
      <section className="panel viral-add"><input value={viralTitle} onChange={e=>setViralTitle(e.target.value)} placeholder="标题可选，抓取成功后会自动填写"/><input value={viralUrl} onChange={e=>setViralUrl(e.target.value)} placeholder="粘贴公开内容链接"/><select value={viralPlatform} onChange={e=>setViralPlatform(e.target.value)}><option>小红书</option><option>抖音</option><option>视频号</option><option>其他</option></select><button className="primary-btn" disabled={scraping} onClick={scrapeViral}>{scraping?"正在访问…":"访问并拆解"}</button></section>
      {scrapeMessage&&<p className="scrape-message">{scrapeMessage}</p>}
      <section className="panel media-upload">
        <div><span className="mini-label">BACKUP THE ORIGINAL</span><h2>上传截图或视频</h2><p>支持手机相册、截图和视频，单个文件不超过 50MB。原链接可留空。</p></div>
        <label className="upload-picker"><input type="file" accept="image/*,video/*" onChange={e=>setUploadFile(e.target.files?.[0]??null)}/><span>{uploadFile?uploadFile.name:"选择截图或视频"}</span><small>{uploadFile?`${uploadFile.type.startsWith("video/")?"视频":"图片"} · ${(uploadFile.size/1024/1024).toFixed(1)}MB`:"点击后从手机相册或电脑文件中选择"}</small></label>
        <button className="primary-btn" disabled={uploading||!uploadFile} onClick={uploadViralMedia}>{uploading?"上传中…":"保存素材"}</button>
      </section>
      {uploadMessage&&<p className="scrape-message">{uploadMessage}</p>}
      <p className="capability-note">上传会保存原素材并支持直接预览；当前不会假装自动看懂视频，钩子、结构和可借鉴点可在后续接入视觉 AI 后自动生成。</p>
      {state.virals.length===0?<Empty text="粘贴一条公开链接，或上传截图、视频，建立属于你的参考资料库。"/>:<div className="viral-list">{state.virals.map(v=><article className="viral-card" key={v.id}>
        <div className="viral-source"><span>{v.platform}</span>{v.url&&<a href={v.url} target="_blank" rel="noreferrer">原内容 ↗</a>}</div>
        {v.mediaUrl&&<div className="viral-media">{v.mediaType==="video"?<video controls preload="metadata" src={v.mediaUrl}/>:<img src={v.mediaUrl} alt={v.title}/>}<small>{v.mediaName}</small></div>}
        <h2>{v.title}</h2>
        <label className="source-text"><span>素材文字 / 视频字幕 / 画面描述</span><textarea value={v.sourceText??""} onChange={e=>setState(s=>({...s,virals:s.virals.map(x=>x.id===v.id?{...x,sourceText:e.target.value}:x)}))} placeholder="链接抓取成功会使用正文；上传视频或截图时，请粘贴字幕，或简单描述画面和口播内容，DeepSeek 才能准确分析。"/></label>
        <div className="ai-command"><div><span className="mini-label">DEEPSEEK ANALYSIS</span><strong>{v.analysis?`爆款潜力 ${v.analysis.score} 分`:"让 AI 拆解这条内容"}</strong></div><button className="primary-btn" disabled={analyzingId===v.id} onClick={()=>analyzeViral(v)}>{analyzingId===v.id?"分析中…":v.analysis?"重新分析":"开始 AI 分析"}</button></div>
        {v.analysis?<section className="ai-result"><div><b>钩子</b><p>{v.analysis.hook}</p></div><div><b>目标人群</b><p>{v.analysis.audience}</p></div><div><b>爆款原因</b><ul>{v.analysis.reasons.map(x=><li key={x}>{x}</li>)}</ul></div><div><b>结构节奏</b><p>{v.analysis.structure}</p></div><div className="ai-angles"><b>为 77 生成的原创选题</b>{v.analysis.angles.map((x,i)=><article key={x}><span>{i+1}</span><p>{x}</p><button onClick={()=>setState(s=>({...s,topics:[...s.topics,{id:Date.now()+i,title:x,angle:`来自「${v.title}」的 AI 转化`,platform:v.platform,status:"待写脚本"}]}))}>加入选题库</button></article>)}</div><div><b>避免同质化</b><p>{v.analysis.advice}</p></div></section>:<div className="analysis"><p><b>原文钩子</b>{v.hook}</p><p><b>内容结构</b>{v.structure??"等待补充"}</p><p><b>原创转化</b>{v.lesson}</p></div>}
        <div className="viral-actions"><button className="text-btn" onClick={()=>{setIdeaInput(v.title);setActive("idea")}}>继续发展选题 →</button><button className="remove" onClick={()=>{if(v.mediaKey)fetch(`/api/upload?key=${encodeURIComponent(v.mediaKey)}`,{method:"DELETE"});setState(s=>({...s,virals:s.virals.filter(x=>x.id!==v.id)}))}}>删除</button></div>
      </article>)}</div>}
    </div>;

    if (active === "review") return <div className="page-stack"><div className="section-intro"><span className="eyebrow">REWARD REAL OUTPUT</span><h1>今日创作复盘</h1><p>两个账号分别计算，合计积分一起解锁本周奖励。</p></div><section className="score-split"><article><span>工作账号</span><strong>{workPoints}</strong><small>分开记录</small></article><div className="score-plus">＋</div><article><span>自媒体账号</span><strong>{mediaPoints}</strong><small>分开记录</small></article><div className="score-equal">＝</div><article className="total"><span>合计总分</span><strong>{weekPoints}</strong><small>/ {state.weeklyGoal} 达成奖励</small></article></section><div className="account-tabs">{(["工作账号","自媒体账号"] as CreatorAccount[]).map(a=><button className={creatorAccount===a?"selected":""} onClick={()=>setCreatorAccount(a)} key={a}>{a}<small>今天单独记录</small></button>)}</div><section className="reward-banner"><div><small>{creatorAccount} · 今日记录</small><strong>{reviewScore(todayReview)}</strong><span> 点</span></div><p>发布 +20 · 拍摄 +10 · 剪辑 +8 · 脚本 +6 · 灵感 +2</p></section><section className="panel reward-editor"><div><span className="mini-label">WEEKLY REWARD</span><h2>满多少分，奖励自己什么？</h2></div><label>目标积分<input type="number" min="10" step="10" value={state.weeklyGoal} onChange={e=>setState(s=>({...s,weeklyGoal:Number(e.target.value)||100}))}/></label><label>我的奖励<input value={state.rewardText} onChange={e=>setState(s=>({...s,rewardText:e.target.value}))} placeholder="例如：去吃一次想吃的店"/></label><div className="reward-suggestions"><span>按你的爱好推荐：</span>{["去书店认真挑一本书","买一件喜欢的手帐或文具","安排半天独处和散步","去吃一次收藏很久的店"].map(x=><button key={x} onClick={()=>setState(s=>({...s,rewardText:x}))}>{x}</button>)}</div><p className="reward-result">{weekPoints>=state.weeklyGoal?`两个账号合计达成。去兑现奖励：${state.rewardText}`:`两个账号合计还差 ${Math.max(0,state.weeklyGoal-weekPoints)} 分。`}</p></section><div className="counter-grid">{([["ideas","产生灵感",2],["scripts","完成脚本",6],["filmed","拍摄视频",10],["edited","剪辑视频",8],["published","发布内容",20]] as [keyof Review,string,number][]).map(([key,label,score])=><article className="counter" key={key}><span>+{score}</span><strong>{label}</strong><div><button onClick={()=>saveReview(key,Math.max(0,(todayReview[key] as number)-1))}>−</button><b>{todayReview[key]}</b><button onClick={()=>saveReview(key,(todayReview[key] as number)+1)}>＋</button></div></article>)}</div><blockquote className="encouragement">{weekPoints===0?"不必等状态完美，先完成一个最小动作，今天就已经开始改变。":weekPoints<50?"你不是进度太慢，你是在建立一套可以长期走下去的节奏。":weekPoints<state.weeklyGoal?"两个账号都在一点点积累，真实行动不会白费。":`这周的你没有辜负自己。${state.rewardText}，请认真去享受。`}</blockquote><section className="panel reflection"><h2>{creatorAccount}今天创作了什么？</h2><textarea value={todayReview.note} onChange={e=>saveReview("note",e.target.value)} placeholder="记录完成的内容、遇到的问题、值得重复的方法，以及明天最重要的一步…"/><small>自动保存 · 两个账号的复盘彼此独立</small></section></div>;

    if (active === "life") { const coreHabits=state.habits.filter(h=>["阅读","写手帐","运动","新体验"].includes(h.name)); const lit=coreHabits.filter(h=>h.doneDates.includes(today)).length; return <div className="page-stack"><div className="section-intro"><span className="eyebrow">A LIFE WORTH NOTICING</span><h1>生活能量花园</h1><p>不用写记录，点一下就完成。四片花瓣慢慢亮起来，就是今天照顾过自己的证据。</p></div><section className="garden"><div className={`flower lit-${lit}`}><span className={coreHabits.find(h=>h.name==="阅读")?.doneDates.includes(today)?"lit":""}>阅</span><span className={coreHabits.find(h=>h.name==="写手帐")?.doneDates.includes(today)?"lit":""}>帐</span><span className={coreHabits.find(h=>h.name==="运动")?.doneDates.includes(today)?"lit":""}>动</span><span className={coreHabits.find(h=>h.name==="新体验")?.doneDates.includes(today)?"lit":""}>新</span><i/></div><div><span className="mini-label">TODAY'S BLOOM</span><h2>{lit===4?"今天的生活之花完整开放了":`已经点亮 ${lit} / 4 片花瓣`}</h2><p>{lit===0?"不必一次完成全部，先从最容易的一片开始。":lit<4?"你正在把普通的一天，过成值得记住的一天。":"今天的你不只完成了任务，也认真生活了。"}</p></div></section><div className="life-check-grid">{coreHabits.map(h=><button className={`life-check ${h.doneDates.includes(today)?"done":""}`} key={h.id} onClick={()=>toggleHabit(h.id)}><span>{h.name==="阅读"?"▤":h.name==="写手帐"?"✎":h.name==="运动"?"◌":"✦"}</span><strong>{h.name}</strong><small>{h.doneDates.includes(today)?"✓ 今天已完成":h.name==="运动"?"最低行动：活动 10 分钟":h.name==="新体验"?"今天给自己一个新契机":"点一下完成打卡"}</small></button>)}</div><section className="panel experience-draw"><div><span className="mini-label">TODAY'S EXPERIENCE CARD</span><h2>今天试试看</h2><span className="time-pill">约 15 分钟 · 可以换 3 次</span></div><h3>{experience}</h3><div><button className="primary-btn" onClick={()=>{const h=state.habits.find(x=>x.name==="新体验");if(h&&!h.doneDates.includes(today))toggleHabit(h.id)}}>接受并完成</button><button className="ghost-btn" onClick={()=>setExperience(experiences[(experiences.indexOf(experience)+1)%experiences.length])}>换一张</button></div></section><blockquote className="encouragement">生活不是完成工作之后才开始。阅读几页、写一页手帐、动一动身体，都是在把自己重新放回生活中央。</blockquote></div> }

    return <div className="page-stack"><div className="section-intro"><span className="eyebrow">YOUR DATA, YOURS</span><h1>数据与账户</h1><p>跨设备同步，随时导出，不把重要积累困在一个设备里。</p></div><section className="account-card panel"><div className="account-avatar">77</div><div><small>当前账户</small><strong>{accountEmail ?? "本机预览模式"}</strong><span><i className={accountEmail?"online":""}/>{sync}</span></div>{accountEmail?<a href="/signout-with-chatgpt?return_to=/">退出登录</a>:<a className="primary-link" href="/signin-with-chatgpt?return_to=/">使用邮箱登录并同步</a>}</section><div className="data-grid"><button className="panel export-card" onClick={()=>exportData("json")}><span>完整备份</span><strong>导出 JSON</strong><small>包含全部日程、选题、复盘和生活记录</small></button><button className="panel export-card" onClick={()=>exportData("csv")}><span>表格数据</span><strong>导出 CSV</strong><small>可用 Excel 打开任务、日程和选题</small></button><section className="panel privacy"><span className="mini-label">PRIVACY</span><h2>默认私人访问</h2><p>登录后的数据按账户隔离。浏览器会保留一份临时副本，云端是跨设备同步来源。</p></section></div></div>;
  })();

  const current = nav.find(n=>n.id===active)!;
  return <main className="app-shell">
    {menu&&<button className="backdrop" onClick={()=>setMenu(false)} aria-label="关闭菜单"/>}
    <button className="capture-fab" onClick={()=>setCaptureOpen(true)}><span>＋</span> 随手记{state.inbox.length>0&&<b>{state.inbox.length}</b>}</button>
    {captureOpen&&<div className="capture-overlay" onClick={()=>setCaptureOpen(false)}><section className="capture-modal" onClick={e=>e.stopPropagation()}><header><div><span className="mini-label">BRAIN INBOX</span><h2>先放下来，稍后再决定</h2></div><button onClick={()=>setCaptureOpen(false)}>×</button></header><textarea autoFocus value={captureText} onChange={e=>setCaptureText(e.target.value)} onKeyDown={e=>{if((e.metaKey||e.ctrlKey)&&e.key==="Enter")captureInbox()}} placeholder="突然想到什么？不用整理，直接写下来…"/><button className="capture-save" onClick={captureInbox}>放进收件箱</button><small>按 ⌘ + Enter 快速保存</small><div className="capture-list"><h3>待安排 · {state.inbox.length}</h3>{state.inbox.length===0?<p>收件箱是空的，大脑可以轻一点了。</p>:state.inbox.map(item=><article key={item.id}><strong>{item.text}</strong><div><span>安排到：</span>{areas.map(a=><button key={a} onClick={()=>organizeInbox(item,a)}>{a}</button>)}<button onClick={()=>setState(s=>({...s,inbox:s.inbox.filter(x=>x.id!==item.id)}))}>删除</button></div></article>)}</div></section></div>}
    <aside className={`sidebar ${menu?"open":""}`}><div className="brand"><div className="brand-mark">77</div><div><strong>77</strong><span>个人生活与创作工作台</span></div><button className="close-menu" onClick={()=>setMenu(false)}>×</button></div><nav>{nav.map(n=><button key={n.id} className={active===n.id?"active":""} onClick={()=>{setActive(n.id);setMenu(false)}}><span>{n.icon}</span><div><strong>{n.label}</strong><small>{n.sub}</small></div></button>)}</nav><div className="sidebar-foot"><span>账户状态</span><strong><i/> {sync}</strong><small>{accountEmail?"手机和电脑使用同一账户即可同步。":"正式发布后可使用邮箱账户登录。"}</small></div></aside>
    <div className="main-area"><header className="topbar"><button className="menu-btn" onClick={()=>setMenu(true)}>☰</button><div className="mobile-title"><span>{current.icon}</span><strong>{current.label}</strong></div><time>{new Intl.DateTimeFormat("zh-CN",{year:"numeric",month:"long",day:"numeric",weekday:"long"}).format(new Date())}</time><div className="sync-pill"><i className={accountEmail?"online":""}/>{sync}</div></header><div className="content">{(["tasks","review","life"] as Tab[]).includes(active)&&<div className="detail-toolbar"><div><button className={detailMode==="today"?"selected":""} onClick={()=>setDetailMode("today")}>今日</button><button className={detailMode==="month"?"selected":""} onClick={()=>setDetailMode("month")}>本月</button></div>{detailMode==="month"&&<div className="history-month-switch"><button onClick={()=>setHistoryMonth(new Date(historyMonth.getFullYear(),historyMonth.getMonth()-1,1))}>‹</button><strong>{historyMonth.getFullYear()}年{historyMonth.getMonth()+1}月</strong><button onClick={()=>setHistoryMonth(new Date(historyMonth.getFullYear(),historyMonth.getMonth()+1,1))}>›</button></div>}</div>}{screen}</div></div>
  </main>;
}

function Empty({text,action}:{text:string;action?:()=>void}) { return <div className="empty panel"><span>✦</span><h2>从这里开始</h2><p>{text}</p>{action&&<button className="primary-btn" onClick={action}>去生成选题</button>}</div> }
