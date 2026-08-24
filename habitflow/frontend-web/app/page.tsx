"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import toast from "react-hot-toast";
import { logs, habits as habitsApi, analytics, aiCoach, social, billing, recovery } from "@/lib/api";

// ── Types ─────────────────────────────────────────────────────
interface Habit {
  id: string; title: string; icon: string; color: string;
  difficulty: number; time_of_day: string;
  today_status: "pending"|"completed"|"skipped";
  current_streak: number; best_streak: number; xp_per_completion: number;
  streaks?: { current_streak: number; best_streak: number };
}
interface Summary { total:number; completed:number; pending:number; skipped:number; progress_pct:number; }
interface ChatMsg { role:"user"|"assistant"; content:string; }

// ── Progress Ring ─────────────────────────────────────────────
function ProgressRing({ pct, size=84, stroke=7, color="#14b8a6" }: any) {
  const r=(size-stroke)/2, circ=2*Math.PI*r, offset=circ-(pct/100)*circ;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#1e3048" strokeWidth={stroke}/>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke}
        strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
        style={{ transform:"rotate(-90deg)",transformOrigin:"50% 50%",transition:"stroke-dashoffset 1s cubic-bezier(0.16,1,0.3,1)" }}/>
      <text x={size/2} y={size/2+5} textAnchor="middle" fill="#f0f9ff" fontSize={size*0.2} fontWeight="700" fontFamily="Satoshi,sans-serif">{pct}%</text>
    </svg>
  );
}

// ── Main App ──────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState<"home"|"analytics"|"ai"|"community"|"profile">("home");
  const [habits, setHabits]       = useState<Habit[]>([]);
  const [summary, setSummary]     = useState<Summary>({ total:0,completed:0,pending:0,skipped:0,progress_pct:0 });
  const [heatmap, setHeatmap]     = useState<any[]>([]);
  const [weekly, setWeekly]       = useState<any[]>([]);
  const [analSummary, setAnalSummary] = useState<any>(null);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [challenges, setChallenges]   = useState<any[]>([]);
  const [billingStatus, setBillingStatus] = useState<any>(null);
  const [dailyTip, setDailyTip]   = useState("");
  const [chatMsgs, setChatMsgs]   = useState<ChatMsg[]>([{ role:"assistant", content:"Hey! 👋 I'm your AI habit coach. Ask me anything!" }]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [loading, setLoading]     = useState(true);
  const [showAdd, setShowAdd]     = useState(false);
  const [newTitle, setNewTitle]   = useState("");
  const [newIcon, setNewIcon]     = useState("⚡");
  const [newColor, setNewColor]   = useState("#14b8a6");
  const [celebId, setCelebId]     = useState<string|null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const user = typeof window !== "undefined" ? JSON.parse(localStorage.getItem("user")||"{}") : {};

  // ── Load data ───────────────────────────────────────────────
  const loadHome = useCallback(async () => {
    try {
      const data = await logs.today();
      const hs: Habit[] = (data.habits||[]).map((h:any) => ({
        ...h,
        current_streak: h.streaks?.current_streak ?? 0,
        best_streak: h.streaks?.best_streak ?? 0,
      }));
      setHabits(hs);
      setSummary(data.summary);
    } catch { toast.error("Failed to load habits"); }
    finally { setLoading(false); }
  }, []);

  const loadAnalytics = useCallback(async () => {
    try {
      const [hm, wk, sm] = await Promise.all([analytics.heatmap(90), analytics.weekly(), analytics.summary()]);
      setHeatmap(hm); setWeekly(wk); setAnalSummary(sm);
    } catch {}
  }, []);

  const loadCommunity = useCallback(async () => {
    try {
      const [lb, ch] = await Promise.all([social.leaderboard(), social.challenges()]);
      setLeaderboard(Array.isArray(lb) ? lb : []);
      setChallenges(Array.isArray(ch) ? ch : []);
    } catch {}
  }, []);

  const loadProfile = useCallback(async () => {
    try { setBillingStatus(await billing.status()); } catch {}
  }, []);

  const loadTip = useCallback(async () => {
    try { const t = await aiCoach.dailyTip(); setDailyTip(t.tip); } catch {}
  }, []);

  useEffect(() => { loadHome(); loadTip(); }, []);
  useEffect(() => { if (tab==="analytics") loadAnalytics(); }, [tab]);
  useEffect(() => { if (tab==="community") loadCommunity(); }, [tab]);
  useEffect(() => { if (tab==="profile") loadProfile(); }, [tab]);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior:"smooth" }); }, [chatMsgs]);

  // ── Actions ─────────────────────────────────────────────────
  async function completeHabit(id: string) {
    setCelebId(id);
    setHabits(prev => prev.map(h => h.id===id ? {...h,today_status:"completed",current_streak:h.current_streak+1} : h));
    setSummary(prev => ({...prev, completed:prev.completed+1, pending:Math.max(0,prev.pending-1), progress_pct:Math.round((prev.completed+1)/prev.total*100)}));
    try {
      const res = await logs.complete(id);
      toast.success(`+${res.xp_earned} XP ⚡`, { duration:1500 });
      if (res.new_achievements?.length) {
        res.new_achievements.forEach((a:any) => toast(`${a.icon} ${a.name} unlocked! +${a.xp_reward} XP`, { duration:3000 }));
      }
    } catch (e:any) { toast.error(e.message); loadHome(); }
    setTimeout(() => setCelebId(null), 600);
  }

  async function skipHabit(id: string) {
    setHabits(prev => prev.map(h => h.id===id ? {...h,today_status:"skipped"} : h));
    try { await logs.skip(id); } catch { loadHome(); }
  }

  async function addHabit() {
    if (!newTitle.trim()) return;
    try {
      await habitsApi.create({ title:newTitle, icon:newIcon, color:newColor, difficulty:2, time_of_day:"flexible" });
      setShowAdd(false); setNewTitle(""); loadHome();
      toast.success("Habit added! 🌱");
    } catch (e:any) {
      if (e.status===403) toast.error("Free plan: 3 habits max. Upgrade for unlimited!");
      else toast.error(e.message);
    }
  }

  async function sendChat() {
    if (!chatInput.trim()) return;
    const msg = chatInput;
    setChatMsgs(prev => [...prev, { role:"user", content:msg }]);
    setChatInput(""); setChatLoading(true);
    try {
      const res = await aiCoach.chat(msg);
      setChatMsgs(prev => [...prev, { role:"assistant", content:res.reply }]);
    } catch {
      setChatMsgs(prev => [...prev, { role:"assistant", content:"Connection error — are you offline?" }]);
    } finally { setChatLoading(false); }
  }

  function logout() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
    window.location.href = "/auth";
  }

  const bestStreak = Math.max(...habits.map(h=>h.current_streak), 0);
  const greeting = () => { const h=new Date().getHours(); return h<12?"Good morning":h<17?"Good afternoon":"Good evening"; };
  const heatColors = ["#1e3048","#0d4a3f","#0f766e","#14b8a6"];
  const navItems = [
    {key:"home",icon:"⊞",label:"Home"},
    {key:"analytics",icon:"◑",label:"Stats"},
    {key:"ai",icon:"✦",label:"AI"},
    {key:"community",icon:"◎",label:"Social"},
    {key:"profile",icon:"◉",label:"Profile"},
  ] as const;

  if (loading) return (
    <div style={{ background:"#0f1923",minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center" }}>
      <div style={{ textAlign:"center" }}>
        <div style={{ fontSize:40,marginBottom:12 }}>⚡</div>
        <div style={{ color:"#14b8a6",fontSize:14 }}>Loading your habits...</div>
      </div>
    </div>
  );

  return (
    <div style={{ background:"#0f1923",minHeight:"100vh",maxWidth:480,margin:"0 auto",fontFamily:"Satoshi,sans-serif",position:"relative" }}>

      {/* ── HOME ─────────────────────────────────────── */}
      {tab==="home" && (
        <div style={{ padding:"20px 20px 90px" }}>
          <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:20 }}>
            <div>
              <p style={{ color:"#94a3b8",fontSize:13 }}>{new Date().toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"})}</p>
              <h1 style={{ fontFamily:"'Clash Display',sans-serif",fontSize:24,fontWeight:700,color:"#f0f9ff",marginTop:2 }}>{greeting()}, {user.name?.split(" ")[0] || "Dev"} 👋</h1>
            </div>
            <div style={{ textAlign:"right" }}>
              <div style={{ display:"flex",alignItems:"center",gap:4,justifyContent:"flex-end" }}>
                <span style={{ fontSize:16 }}>🔥</span>
                <span style={{ fontFamily:"'Clash Display',sans-serif",fontSize:22,fontWeight:700,color:"#f97316" }}>{bestStreak}</span>
              </div>
              <p style={{ fontSize:11,color:"#475569" }}>day streak</p>
            </div>
          </div>

          {/* Progress card */}
          <div style={{ background:"linear-gradient(135deg,#162032,#1a2b40)",borderRadius:20,padding:"18px 22px",marginBottom:14,border:"1px solid #1e3048",display:"flex",alignItems:"center",gap:18 }}>
            <ProgressRing pct={summary.progress_pct}/>
            <div>
              <p style={{ color:"#94a3b8",fontSize:13,marginBottom:4 }}>Today's progress</p>
              <p style={{ fontFamily:"'Clash Display',sans-serif",fontSize:26,fontWeight:700,color:"#f0f9ff",lineHeight:1 }}>
                {summary.completed}<span style={{ fontSize:15,color:"#475569",fontWeight:400 }}>/{summary.total} done</span>
              </p>
              <p style={{ color:"#14b8a6",fontSize:13,marginTop:6 }}>
                {summary.completed===summary.total&&summary.total>0?"🎉 All done! Amazing!":summary.progress_pct>50?"🔥 You're on fire!":"Keep going! 💪"}
              </p>
            </div>
          </div>

          {/* AI tip */}
          {dailyTip && (
            <div style={{ background:"rgba(20,184,166,0.07)",border:"1px solid rgba(20,184,166,0.18)",borderRadius:13,padding:"11px 14px",marginBottom:14,display:"flex",gap:10 }}>
              <span style={{ color:"#14b8a6",fontSize:14,flexShrink:0 }}>✦</span>
              <div>
                <p style={{ fontSize:11,color:"#14b8a6",fontWeight:700,marginBottom:2 }}>AI Coach tip</p>
                <p style={{ fontSize:12,color:"#94a3b8",lineHeight:1.5 }}>{dailyTip}</p>
              </div>
            </div>
          )}

          <p style={{ fontSize:16,fontWeight:600,color:"#f0f9ff",marginBottom:10 }}>Today's Habits</p>

          {habits.length===0 && (
            <div style={{ background:"#162032",borderRadius:14,padding:"28px 20px",textAlign:"center",border:"1px solid #1e3048" }}>
              <p style={{ fontSize:28,marginBottom:8 }}>🌱</p>
              <p style={{ color:"#94a3b8",fontSize:14 }}>No habits yet. Tap + to add your first one!</p>
            </div>
          )}

          <div style={{ display:"flex",flexDirection:"column",gap:10 }}>
            {habits.map(h => (
              <div key={h.id} style={{ background:"#162032",borderRadius:15,padding:"13px 15px",border:`1px solid ${h.today_status==="completed"?`${h.color}40`:"#1e3048"}`,display:"flex",alignItems:"center",gap:13,position:"relative",overflow:"hidden",opacity:h.today_status==="skipped"?0.5:1,transition:"transform 0.15s",animation:celebId===h.id?"bounceCard 0.4s":"none" }}>
                <div style={{ position:"absolute",left:0,top:0,bottom:0,width:3,background:h.color,borderRadius:"3px 0 0 3px" }}/>
                <div style={{ width:40,height:40,borderRadius:11,background:`${h.color}20`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0 }}>
                  {h.today_status==="completed"?"✅":h.icon}
                </div>
                <div style={{ flex:1,minWidth:0 }}>
                  <p style={{ fontWeight:500,color:h.today_status==="completed"?"#475569":"#f0f9ff",fontSize:14,textDecoration:h.today_status==="completed"?"line-through":"none" }}>{h.title}</p>
                  <div style={{ display:"flex",alignItems:"center",gap:8,marginTop:3 }}>
                    {h.current_streak>0 && <span style={{ fontSize:11,color:"#f97316" }}>🔥 {h.current_streak}d</span>}
                    <span style={{ fontSize:11,color:"#475569" }}>+{h.xp_per_completion} XP</span>
                    {h.today_status==="skipped" && <span style={{ fontSize:11,color:"#94a3b8" }}>Skipped</span>}
                  </div>
                </div>
                {h.today_status==="pending" && (
                  <div style={{ display:"flex",gap:7 }}>
                    <button onClick={()=>skipHabit(h.id)} style={{ width:32,height:32,borderRadius:9,background:"#0f1923",border:"1px solid #1e3048",color:"#475569",cursor:"pointer",fontSize:14 }}>→</button>
                    <button onClick={()=>completeHabit(h.id)} style={{ width:32,height:32,borderRadius:9,background:`${h.color}20`,border:`1px solid ${h.color}60`,cursor:"pointer",fontSize:17 }}>○</button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* FAB */}
          <button onClick={()=>setShowAdd(true)} style={{ position:"fixed",bottom:84,right:20,width:54,height:54,borderRadius:"50%",background:"linear-gradient(135deg,#14b8a6,#0d9488)",border:"none",color:"#fff",fontSize:26,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 0 28px rgba(20,184,166,0.5)",zIndex:40 }}>+</button>
        </div>
      )}

      {/* ── ANALYTICS ────────────────────────────────── */}
      {tab==="analytics" && (
        <div style={{ padding:"20px 20px 90px" }}>
          <h1 style={{ fontFamily:"'Clash Display',sans-serif",fontSize:24,fontWeight:700,color:"#f0f9ff",marginBottom:18 }}>Your Progress</h1>
          {analSummary && (
            <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:14 }}>
              {[
                { label:"Best streak",val:`${analSummary.best_streak}d`,color:"#f97316" },
                { label:"Completion",val:`${analSummary.completion_rate}%`,color:"#22c55e" },
                { label:"Total XP",val:`${analSummary.xp}`,color:"#14b8a6" },
              ].map(s=>(
                <div key={s.label} style={{ background:"#162032",borderRadius:13,padding:"13px 10px",border:"1px solid #1e3048",textAlign:"center" }}>
                  <p style={{ fontFamily:"'Clash Display',sans-serif",fontSize:20,fontWeight:700,color:s.color }}>{s.val}</p>
                  <p style={{ fontSize:10,color:"#475569",marginTop:3 }}>{s.label}</p>
                </div>
              ))}
            </div>
          )}

          {/* Weekly bars */}
          <div style={{ background:"#162032",borderRadius:16,padding:"18px",marginBottom:12,border:"1px solid #1e3048" }}>
            <p style={{ fontSize:14,fontWeight:600,color:"#f0f9ff",marginBottom:14 }}>This Week</p>
            <div style={{ display:"flex",alignItems:"flex-end",gap:7,height:72 }}>
              {weekly.map((d:any,i:number)=>{
                const isToday = d.day===new Date().toLocaleDateString("en",{weekday:"short"}).slice(0,3);
                return (
                  <div key={i} style={{ flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:4 }}>
                    <div style={{ width:"100%",height:60,display:"flex",alignItems:"flex-end" }}>
                      <div style={{ width:"100%",height:`${Math.max(d.pct||0,5)}%`,minHeight:4,background:isToday?"#14b8a6":"#1e3048",borderRadius:"4px 4px 0 0",transition:"height 0.8s ease",boxShadow:isToday?"0 0 10px rgba(20,184,166,0.4)":"none" }}/>
                    </div>
                    <span style={{ fontSize:9,color:isToday?"#14b8a6":"#475569",fontWeight:isToday?600:400 }}>{d.day}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Heatmap */}
          <div style={{ background:"#162032",borderRadius:16,padding:"18px",marginBottom:12,border:"1px solid #1e3048" }}>
            <p style={{ fontSize:14,fontWeight:600,color:"#f0f9ff",marginBottom:12 }}>90-Day Heatmap</p>
            <div style={{ display:"flex",flexWrap:"wrap",gap:3 }}>
              {heatmap.map((d:any,i:number)=>(
                <div key={i} title={`${d.date}: ${d.count} completions`}
                  style={{ width:10,height:10,borderRadius:2,background:heatColors[d.level],transition:"transform 0.1s",cursor:"default" }}
                  onMouseEnter={e=>(e.currentTarget.style.transform="scale(1.5)")}
                  onMouseLeave={e=>(e.currentTarget.style.transform="scale(1)")}/>
              ))}
            </div>
            <div style={{ display:"flex",gap:5,alignItems:"center",marginTop:8 }}>
              <span style={{ fontSize:10,color:"#475569" }}>Less</span>
              {heatColors.map(c=><div key={c} style={{ width:10,height:10,borderRadius:2,background:c }}/>)}
              <span style={{ fontSize:10,color:"#475569" }}>More</span>
            </div>
          </div>

          {/* Per-habit bars */}
          <div style={{ background:"#162032",borderRadius:16,padding:"18px",border:"1px solid #1e3048" }}>
            <p style={{ fontSize:14,fontWeight:600,color:"#f0f9ff",marginBottom:14 }}>Habit Details</p>
            {habits.map(h=>{
              const rate = h.today_status==="completed"?85:40;
              return (
                <div key={h.id} style={{ marginBottom:13 }}>
                  <div style={{ display:"flex",justifyContent:"space-between",marginBottom:4 }}>
                    <span style={{ fontSize:13,color:"#f0f9ff" }}>{h.icon} {h.title}</span>
                    <span style={{ fontSize:12,color:"#94a3b8" }}>{rate}%</span>
                  </div>
                  <div style={{ height:5,background:"#1e3048",borderRadius:3,overflow:"hidden" }}>
                    <div style={{ height:"100%",width:`${rate}%`,background:h.color,borderRadius:3,transition:"width 1s ease" }}/>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── AI COACH ─────────────────────────────────── */}
      {tab==="ai" && (
        <div style={{ display:"flex",flexDirection:"column",height:"100vh",paddingBottom:70 }}>
          <div style={{ padding:"16px 18px 14px",borderBottom:"1px solid #1e3048",display:"flex",alignItems:"center",gap:12 }}>
            <div style={{ width:40,height:40,borderRadius:12,background:"rgba(20,184,166,0.15)",border:"1px solid rgba(20,184,166,0.25)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18 }}>✦</div>
            <div>
              <p style={{ fontFamily:"'Clash Display',sans-serif",fontSize:17,fontWeight:700,color:"#f0f9ff" }}>AI Coach</p>
              <p style={{ fontSize:11,color:"#14b8a6" }}>● Groq · llama3-70b</p>
            </div>
          </div>
          <div style={{ padding:"10px 16px",display:"flex",gap:7,overflowX:"auto",borderBottom:"1px solid #1e3048" }}>
            {["Motivate me","Analyze patterns","Why am I struggling?","Simplify a habit"].map(q=>(
              <button key={q} onClick={()=>{setChatInput(q);}} style={{ flexShrink:0,background:"rgba(20,184,166,0.1)",border:"1px solid rgba(20,184,166,0.25)",borderRadius:20,padding:"5px 13px",color:"#14b8a6",fontSize:11,cursor:"pointer",fontWeight:500,whiteSpace:"nowrap" }}>{q}</button>
            ))}
          </div>
          <div style={{ flex:1,overflowY:"auto",padding:"14px 18px",display:"flex",flexDirection:"column",gap:10 }}>
            {chatMsgs.map((m,i)=>(
              <div key={i} style={{ display:"flex",justifyContent:m.role==="user"?"flex-end":"flex-start" }}>
                <div style={{ maxWidth:"82%",padding:"11px 15px",borderRadius:m.role==="user"?"17px 17px 4px 17px":"17px 17px 17px 4px",background:m.role==="user"?"#14b8a6":"#162032",border:m.role==="assistant"?"1px solid #1e3048":"none",color:"#f0f9ff",fontSize:14,lineHeight:1.5 }}>
                  {m.role==="assistant"&&<p style={{ fontSize:10,color:"#14b8a6",fontWeight:700,marginBottom:4 }}>✦ Coach</p>}
                  {m.content}
                </div>
              </div>
            ))}
            {chatLoading && (
              <div style={{ background:"#162032",border:"1px solid #1e3048",borderRadius:14,padding:"12px 16px",width:70,display:"flex",gap:4 }}>
                {[0,1,2].map(i=><div key={i} style={{ width:6,height:6,borderRadius:"50%",background:"#14b8a6",animation:`bounce 0.6s ${i*0.2}s infinite` }}/>)}
              </div>
            )}
            <div ref={chatEndRef}/>
          </div>
          <div style={{ padding:"10px 14px 14px",borderTop:"1px solid #1e3048",display:"flex",gap:9 }}>
            <input value={chatInput} onChange={e=>setChatInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&sendChat()} placeholder="Ask your coach anything..." style={{ flex:1,background:"#162032",border:"1px solid #1e3048",borderRadius:13,padding:"11px 15px",color:"#f0f9ff",fontSize:14,outline:"none",fontFamily:"Satoshi,sans-serif" }}/>
            <button onClick={sendChat} disabled={!chatInput.trim()||chatLoading} style={{ width:44,height:44,borderRadius:13,background:chatInput.trim()?"#14b8a6":"#1e3048",border:"none",cursor:chatInput.trim()?"pointer":"default",color:"#fff",fontSize:18,display:"flex",alignItems:"center",justifyContent:"center" }}>→</button>
          </div>
        </div>
      )}

      {/* ── COMMUNITY ────────────────────────────────── */}
      {tab==="community" && (
        <div style={{ padding:"20px 20px 90px" }}>
          <h1 style={{ fontFamily:"'Clash Display',sans-serif",fontSize:24,fontWeight:700,color:"#f0f9ff",marginBottom:4 }}>Community</h1>
          <p style={{ color:"#94a3b8",fontSize:14,marginBottom:18 }}>Accountability + friendly competition</p>

          <div style={{ background:"#162032",borderRadius:16,padding:"18px",marginBottom:14,border:"1px solid #1e3048" }}>
            <p style={{ fontSize:14,fontWeight:600,color:"#f0f9ff",marginBottom:14 }}>Friends Leaderboard</p>
            {leaderboard.length===0 && <p style={{ color:"#475569",fontSize:13,textAlign:"center",padding:"16px 0" }}>Invite friends to see the leaderboard!</p>}
            {leaderboard.map((u:any,i:number)=>(
              <div key={u.id} style={{ display:"flex",alignItems:"center",gap:11,padding:"9px 0",borderBottom:i<leaderboard.length-1?"1px solid #1e3048":"none" }}>
                <span style={{ fontSize:13,fontWeight:700,color:u.rank===1?"#f97316":"#475569",width:20 }}>#{u.rank}</span>
                <div style={{ width:34,height:34,borderRadius:"50%",background:u.rank===1?"rgba(249,115,22,0.2)":"#0f1923",border:u.rank===1?"2px solid #f97316":"1px solid #1e3048",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16 }}>🧑</div>
                <div style={{ flex:1 }}>
                  <p style={{ fontSize:13,fontWeight:u.rank===1?600:400,color:u.rank===1?"#f0f9ff":"#94a3b8" }}>{u.name}</p>
                  <p style={{ fontSize:10,color:"#475569" }}>🔥 {u.current_streak||0}d streak</p>
                </div>
                <div style={{ textAlign:"right" }}>
                  <p style={{ fontSize:16,fontWeight:700,color:u.rank===1?"#14b8a6":"#475569" }}>{u.xp}</p>
                  <p style={{ fontSize:10,color:"#475569" }}>XP</p>
                </div>
              </div>
            ))}
          </div>

          {challenges.map((c:any)=>(
            <div key={c.id} style={{ background:"rgba(20,184,166,0.06)",border:"1px solid rgba(20,184,166,0.18)",borderRadius:16,padding:"18px",marginBottom:12 }}>
              <div style={{ display:"flex",justifyContent:"space-between",marginBottom:8 }}>
                <p style={{ fontSize:16,fontWeight:700,color:"#f0f9ff" }}>{c.title}</p>
                <span style={{ background:"rgba(20,184,166,0.2)",color:"#14b8a6",fontSize:11,fontWeight:700,padding:"3px 10px",borderRadius:20 }}>+{c.xp_reward} XP</span>
              </div>
              <p style={{ fontSize:13,color:"#94a3b8",lineHeight:1.5,marginBottom:12 }}>{c.description}</p>
              <button onClick={()=>social.joinChallenge(c.id).then(()=>toast.success("Challenge joined! 🚀")).catch((e:any)=>toast.error(e.message))} style={{ width:"100%",background:"#14b8a6",border:"none",borderRadius:11,padding:"11px",color:"#fff",fontWeight:700,cursor:"pointer",fontSize:14 }}>Join challenge →</button>
            </div>
          ))}
        </div>
      )}

      {/* ── PROFILE ──────────────────────────────────── */}
      {tab==="profile" && (
        <div style={{ padding:"20px 20px 90px" }}>
          <div style={{ textAlign:"center",marginBottom:22 }}>
            <div style={{ width:72,height:72,borderRadius:"50%",background:"linear-gradient(135deg,#14b8a6,#0d9488)",margin:"0 auto 12px",display:"flex",alignItems:"center",justifyContent:"center",fontSize:32,boxShadow:"0 0 28px rgba(20,184,166,0.3)" }}>🧑</div>
            <h2 style={{ fontFamily:"'Clash Display',sans-serif",fontSize:22,fontWeight:700,color:"#f0f9ff" }}>{user.name||"Dev Builder"}</h2>
            <p style={{ color:"#94a3b8",fontSize:14,marginTop:4 }}>{user.email}</p>
          </div>

          {analSummary && (
            <div style={{ background:"#162032",borderRadius:16,padding:"18px",marginBottom:14,border:"1px solid #1e3048" }}>
              <div style={{ display:"flex",justifyContent:"space-between",marginBottom:10 }}>
                <div><p style={{ fontSize:11,color:"#94a3b8" }}>LEVEL</p><p style={{ fontFamily:"'Clash Display',sans-serif",fontSize:26,fontWeight:700,color:"#14b8a6",lineHeight:1 }}>{analSummary.level}</p></div>
                <div style={{ textAlign:"right" }}><p style={{ fontSize:11,color:"#94a3b8" }}>XP</p><p style={{ fontFamily:"'Clash Display',sans-serif",fontSize:26,fontWeight:700,color:"#f0f9ff",lineHeight:1 }}>{analSummary.xp}</p></div>
              </div>
              <div style={{ height:5,background:"#1e3048",borderRadius:3,overflow:"hidden" }}>
                <div style={{ height:"100%",width:`${(analSummary.xp%100)}%`,background:"linear-gradient(90deg,#14b8a6,#38bdf8)",borderRadius:3 }}/>
              </div>
              <p style={{ fontSize:11,color:"#475569",marginTop:5 }}>{100-(analSummary.xp%100)} XP to Level {analSummary.level+1}</p>
            </div>
          )}

          {billingStatus && !billingStatus.is_premium && (
            <div style={{ background:"rgba(20,184,166,0.07)",border:"1px solid rgba(20,184,166,0.2)",borderRadius:16,padding:"18px",marginBottom:14 }}>
              <p style={{ fontSize:11,color:"#14b8a6",fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:6 }}>Free Plan</p>
              <h3 style={{ fontSize:17,fontWeight:700,color:"#f0f9ff",marginBottom:8 }}>Upgrade to Premium</h3>
              <p style={{ fontSize:13,color:"#94a3b8",marginBottom:14,lineHeight:1.5 }}>Unlimited habits · Full AI Coach · Deep analytics · Habit buddies</p>
              <button onClick={()=>window.location.href="/billing"} style={{ background:"#14b8a6",border:"none",borderRadius:11,padding:"12px 22px",color:"#fff",fontWeight:700,fontSize:14,cursor:"pointer" }}>Upgrade — ₹199/month</button>
            </div>
          )}

          {billingStatus?.is_premium && (
            <div style={{ background:"rgba(34,197,94,0.08)",border:"1px solid rgba(34,197,94,0.2)",borderRadius:14,padding:"13px 16px",marginBottom:14,display:"flex",alignItems:"center",gap:12 }}>
              <span style={{ fontSize:20 }}>💎</span>
              <div>
                <p style={{ fontWeight:600,color:"#22c55e",fontSize:14 }}>Premium Member</p>
                <p style={{ fontSize:12,color:"#94a3b8",marginTop:2 }}>Renews {billingStatus.subscription?.current_period_end?.split("T")[0]}</p>
              </div>
            </div>
          )}

          <button onClick={logout} style={{ width:"100%",background:"transparent",border:"1px solid #1e3048",borderRadius:13,padding:"13px",color:"#94a3b8",fontWeight:500,fontSize:14,cursor:"pointer" }}>Sign out</button>
        </div>
      )}

      {/* ── BOTTOM NAV ───────────────────────────────── */}
      <div style={{ position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:480,background:"rgba(15,25,35,0.97)",borderTop:"1px solid #1e3048",backdropFilter:"blur(16px)",zIndex:50,padding:"0 6px" }}>
        <div style={{ display:"flex" }}>
          {navItems.map(item=>{
            const active=tab===item.key;
            return (
              <button key={item.key} onClick={()=>setTab(item.key)} style={{ flex:1,padding:"10px 0 14px",background:"none",border:"none",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:3,position:"relative" }}>
                {active&&<div style={{ position:"absolute",top:0,left:"50%",transform:"translateX(-50%)",width:28,height:2,background:"#14b8a6",borderRadius:"0 0 2px 2px" }}/>}
                <span style={{ fontSize:19,filter:active?"none":"opacity(0.3)" }}>{item.icon}</span>
                <span style={{ fontSize:9,fontWeight:500,color:active?"#14b8a6":"#475569",textTransform:"uppercase",letterSpacing:"0.04em" }}>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── ADD HABIT MODAL ──────────────────────────── */}
      {showAdd && (
        <div style={{ position:"fixed",inset:0,background:"rgba(0,0,0,0.7)",zIndex:100,display:"flex",alignItems:"flex-end",backdropFilter:"blur(4px)" }} onClick={()=>setShowAdd(false)}>
          <div style={{ background:"#162032",borderRadius:"22px 22px 0 0",padding:"22px 20px 36px",width:"100%",maxWidth:480,margin:"0 auto",border:"1px solid #1e3048",borderBottom:"none",animation:"slideUp 0.3s ease" }} onClick={e=>e.stopPropagation()}>
            <div style={{ width:32,height:4,background:"#1e3048",borderRadius:2,margin:"0 auto 18px" }}/>
            <h3 style={{ fontFamily:"'Clash Display',sans-serif",fontSize:20,fontWeight:700,color:"#f0f9ff",marginBottom:16 }}>New Habit</h3>
            <div style={{ marginBottom:14 }}>
              <label style={{ fontSize:11,color:"#475569",textTransform:"uppercase",letterSpacing:"0.08em" }}>Habit name</label>
              <input value={newTitle} onChange={e=>setNewTitle(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addHabit()} placeholder="e.g. Read 10 minutes" autoFocus style={{ width:"100%",background:"#0f1923",border:"1px solid #1e3048",borderRadius:11,padding:"12px 14px",color:"#f0f9ff",fontSize:15,outline:"none",fontFamily:"Satoshi,sans-serif",marginTop:5 }} onFocus={e=>(e.target.style.borderColor="#14b8a6")} onBlur={e=>(e.target.style.borderColor="#1e3048")}/>
            </div>
            <div style={{ display:"flex",gap:8,marginBottom:16 }}>
              {["⚡","💧","📚","🏋️","🧘","✍️","🎯","💪"].map(ic=>(
                <button key={ic} onClick={()=>setNewIcon(ic)} style={{ width:36,height:36,borderRadius:8,background:ic===newIcon?"rgba(20,184,166,0.2)":"#0f1923",border:`1px solid ${ic===newIcon?"#14b8a6":"#1e3048"}`,cursor:"pointer",fontSize:18 }}>{ic}</button>
              ))}
            </div>
            <button onClick={addHabit} disabled={!newTitle.trim()} style={{ width:"100%",background:newTitle.trim()?"linear-gradient(135deg,#14b8a6,#0d9488)":"#1e3048",border:"none",borderRadius:13,padding:"14px",color:newTitle.trim()?"#fff":"#475569",fontWeight:700,fontSize:15,cursor:newTitle.trim()?"pointer":"default",fontFamily:"Satoshi,sans-serif",transition:"all 0.2s" }}>
              Save Habit ⚡
            </button>
          </div>
        </div>
      )}

      <style>{`
        @import url('https://api.fontshare.com/v2/css?f[]=clash-display@700,600&f[]=satoshi@400,500,700&display=swap');
        @keyframes fadeUp{from{opacity:0;transform:translateY(16px);}to{opacity:1;transform:translateY(0);}}
        @keyframes slideUp{from{transform:translateY(100%);}to{transform:translateY(0);}}
        @keyframes bounceCard{0%,100%{transform:scale(1);}50%{transform:scale(1.02);}}
        @keyframes bounce{0%,100%{transform:translateY(0);}50%{transform:translateY(-4px);}}
        *{box-sizing:border-box;margin:0;padding:0;}
        input::placeholder{color:#475569;}
        ::-webkit-scrollbar{width:3px;}::-webkit-scrollbar-track{background:transparent;}::-webkit-scrollbar-thumb{background:#1e3048;border-radius:3px;}
      `}</style>
    </div>
  );
}
