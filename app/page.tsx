"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { initializeApp } from "firebase/app";
import {
  getAuth, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, signOut, onAuthStateChanged,
} from "firebase/auth";
import {
  getDatabase, ref, set, get, update, push,
  onValue, off, serverTimestamp, query, orderByChild,
} from "firebase/database";

// ══════════════════════════════════════════
// 🔥 REPLACE THIS WITH YOUR FIREBASE CONFIG
// ══════════════════════════════════════════
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCknKSmU5co5D9iBIxo5Ru_b6X__3UVGIc",
  authDomain: "launchpad-app-ac2a7.firebaseapp.com",
  databaseURL: "https://launchpad-app-ac2a7-default-rtdb.firebaseio.com",
  projectId: "launchpad-app-ac2a7",
  storageBucket: "launchpad-app-ac2a7.firebasestorage.app",
  messagingSenderId: "850679098297",
  appId: "1:850679098297:web:deefae6a17e4fafd61e468",
};

const firebaseApp = initializeApp(FIREBASE_CONFIG);
const auth = getAuth(firebaseApp);
const db = getDatabase(firebaseApp);

// ══════════════════════════════════════════
// STATIC DATA
// ══════════════════════════════════════════
const ROLES = {
  Technology: [
    "Full-Stack Developer","Frontend Developer","Backend Developer",
    "Mobile Developer","AI/ML Engineer","Data Scientist",
    "DevOps Engineer","Blockchain Developer","Web Designer",
    "UI/UX Designer","QA Engineer","Security Engineer",
  ],
  Business: [
    "Marketing Strategist","Growth Hacker","Sales Lead",
    "Business Analyst","Finance Manager","CFO",
    "Product Manager","Brand Strategist","SEO Specialist",
    "Community Manager","Business Development","Investor Relations",
  ],
  Creative: [
    "Graphic Designer","Motion Designer","Video Editor",
    "Copywriter","Content Strategist","Illustrator",
    "3D Artist","Photographer","Podcast Producer",
    "Social Media Creator","UX Writer","Creative Director",
  ],
  Operations: [
    "Project Manager","Operations Coordinator","HR Manager",
    "Legal Advisor","Customer Support Lead","Logistics Manager",
    "Executive Assistant","Supply Chain Analyst","Process Optimizer",
    "Partnership Manager","Event Coordinator","Research Analyst",
  ],
};

const CATEGORIES = [
  "Technology","Business","Gaming","Social Impact",
  "Healthcare","Education","Finance","Environment",
  "Entertainment","E-commerce","SaaS","Web3",
];

const SKILLS_LIST = [
  "React","Node.js","Python","Machine Learning","UI/UX","Figma",
  "Marketing","Finance","Copywriting","Video Editing","Project Management",
  "Public Speaking","Data Analysis","Branding","SEO","Sales",
  "3D Modeling","Blockchain","Product Strategy","DevOps",
];

const CAT_EMOJI = {
  Technology:"💻",Business:"📈",Gaming:"🎮","Social Impact":"🌍",
  Healthcare:"🏥",Education:"📚",Finance:"💰",Environment:"🌱",
  Entertainment:"🎬","E-commerce":"🛒",SaaS:"☁️",Web3:"🔗",
};

const FIELD_COLOR = {
  Technology:"#2563eb",Business:"#7c3aed",Creative:"#db2777",Operations:"#059669",
};

// ══════════════════════════════════════════
// HELPERS
// ══════════════════════════════════════════
const uid = () => Math.random().toString(36).slice(2,10);
const getInitials = n => n.split(" ").map(w=>w[0]).join("").toUpperCase().slice(0,2);
const timeAgo = ts => {
  if (!ts) return "";
  const d = Math.floor((Date.now()-ts)/1000);
  if (d<60) return "just now";
  if (d<3600) return `${Math.floor(d/60)}m ago`;
  if (d<86400) return `${Math.floor(d/3600)}h ago`;
  return `${Math.floor(d/86400)}d ago`;
};

// ══════════════════════════════════════════
// FIREBASE DB HELPERS
// ══════════════════════════════════════════
const dbSet   = (path, data) => set(ref(db, path), data);
const dbUpdate= (path, data) => update(ref(db, path), data);
const dbGet   = async path  => { const s=await get(ref(db,path)); return s.exists()?s.val():null; };
const dbPush  = (path, data) => push(ref(db, path), data);

// ══════════════════════════════════════════
// SMALL UI COMPONENTS
// ══════════════════════════════════════════
function Avatar({ name, size=40 }) {
  const cols = ["#1e3a5f","#7c3aed","#db2777","#059669","#d97706","#0891b2"];
  const bg = cols[(name||"?").charCodeAt(0)%cols.length];
  return (
    <div style={{
      width:size,height:size,borderRadius:"50%",background:bg,color:"#fff",
      display:"flex",alignItems:"center",justifyContent:"center",
      fontFamily:"'Syne',sans-serif",fontWeight:700,
      fontSize:size*0.36,flexShrink:0,letterSpacing:0.5,userSelect:"none",
    }}>{getInitials(name||"?")}</div>
  );
}

function Badge({ label, color="#e5e7eb", textColor="#374151", small }) {
  return (
    <span style={{
      background:color,color:textColor,borderRadius:6,
      padding:small?"2px 8px":"4px 11px",
      fontSize:small?11:12,fontWeight:600,
      fontFamily:"'DM Sans',sans-serif",whiteSpace:"nowrap",
    }}>{label}</span>
  );
}

function Spinner() {
  return (
    <div style={{display:"flex",justifyContent:"center",alignItems:"center",padding:80}}>
      <div style={{
        width:36,height:36,borderRadius:"50%",
        border:"3px solid #e5e7eb",borderTopColor:"#1e3a5f",
        animation:"spin 0.8s linear infinite",
      }}/>
    </div>
  );
}

function Toast({ msg, onClose }) {
  useEffect(()=>{ const t=setTimeout(onClose,3500); return ()=>clearTimeout(t); },[]);
  return (
    <div style={{
      position:"fixed",bottom:28,right:28,zIndex:9999,
      background:"#111827",color:"#fff",padding:"13px 20px",borderRadius:12,
      fontFamily:"'DM Sans',sans-serif",fontSize:14,fontWeight:500,
      boxShadow:"0 8px 32px rgba(0,0,0,0.25)",animation:"slideUp 0.3s ease",
      maxWidth:320,
    }}>{msg}</div>
  );
}

function EmptyState({ icon, text }) {
  return (
    <div style={{textAlign:"center",padding:"56px 0",color:"#9ca3af"}}>
      <div style={{fontSize:40,marginBottom:10}}>{icon}</div>
      <div style={{fontSize:14}}>{text}</div>
    </div>
  );
}

const inputStyle = {
  width:"100%",padding:"11px 14px",border:"1.5px solid #e5e7eb",
  borderRadius:9,fontSize:14,color:"#111827",background:"#fff",
  fontFamily:"'DM Sans',sans-serif",transition:"border 0.15s",
};
const labelStyle = { display:"block",fontSize:13,fontWeight:600,color:"#374151",marginBottom:6 };

function FormField({ label, children }) {
  return <div><label style={labelStyle}>{label}</label>{children}</div>;
}

function AuthInput({ label, name, value, onChange, placeholder, type="text" }) {
  return (
    <FormField label={label}>
      <input name={name} value={value} onChange={onChange} placeholder={placeholder} type={type}
        style={inputStyle}
        onFocus={e=>e.target.style.borderColor="#3b82f6"}
        onBlur={e=>e.target.style.borderColor="#e5e7eb"} />
    </FormField>
  );
}

// ══════════════════════════════════════════
// AUTH PAGE
// ══════════════════════════════════════════
function AuthPage({ onAuth }) {
  const [mode,setMode] = useState("login");
  const [form,setForm] = useState({name:"",email:"",password:"",title:"",bio:""});
  const [err,setErr]   = useState("");
  const [loading,setLoading] = useState(false);
  const handle = e => setForm(f=>({...f,[e.target.name]:e.target.value}));

  const submit = async () => {
    setErr(""); setLoading(true);
    try {
      if (mode==="login") {
        const cred = await signInWithEmailAndPassword(auth, form.email, form.password);
        const profile = await dbGet(`users/${cred.user.uid}`);
        onAuth({ uid: cred.user.uid, ...profile });
      } else {
        if (!form.name||!form.email||!form.password) { setErr("All fields required."); setLoading(false); return; }
        const cred = await createUserWithEmailAndPassword(auth, form.email, form.password);
        const profile = {
          uid:cred.user.uid, name:form.name, email:form.email,
          title:form.title||"Member", bio:form.bio||"",
          skills:[], roles:[], createdAt: Date.now(),
        };
        await dbSet(`users/${cred.user.uid}`, profile);
        onAuth(profile);
      }
    } catch(e) {
      const map = {
        "auth/user-not-found":"No account with that email.",
        "auth/wrong-password":"Incorrect password.",
        "auth/email-already-in-use":"Email already registered.",
        "auth/weak-password":"Password must be at least 6 characters.",
        "auth/invalid-email":"Invalid email address.",
      };
      setErr(map[e.code]||e.message);
    }
    setLoading(false);
  };

  return (
    <div style={{
      minHeight:"100vh",background:"#f8f7f4",
      display:"flex",alignItems:"center",justifyContent:"center",
      fontFamily:"'DM Sans',sans-serif",padding:"20px",
    }}>
      <GlobalStyles />
      <div style={{
        display:"flex",gap:0,width:"100%",maxWidth:920,
        borderRadius:20,overflow:"hidden",
        boxShadow:"0 24px 80px rgba(0,0,0,0.12)",
      }}>
        {/* Left */}
        <div style={{
          flex:1,background:"linear-gradient(145deg,#0f172a 0%,#1e3a5f 100%)",
          padding:"52px 44px",display:"flex",flexDirection:"column",
          justifyContent:"space-between",minHeight:560,
        }}>
          <div>
            <LogoMark style={{marginBottom:44}} />
            <h2 style={{fontFamily:"'Syne',sans-serif",color:"#fff",fontSize:30,fontWeight:800,lineHeight:1.25,marginBottom:16}}>
              Where ideas find<br/>their teams.
            </h2>
            <p style={{color:"#94a3b8",fontSize:15,lineHeight:1.75}}>
              Post your startup concept, define the roles you need, and connect with talented people ready to build with you — from anywhere in the world.
            </p>
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:13}}>
            {["Real-time Firebase database — your data persists globally","Post ideas & open specific roles","Apply, get accepted, and connect directly"].map(t=>(
              <div key={t} style={{display:"flex",alignItems:"flex-start",gap:10}}>
                <div style={{width:20,height:20,borderRadius:"50%",background:"#3b82f6",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,marginTop:1}}>
                  <svg width="11" height="11" viewBox="0 0 12 10" fill="none"><path d="M1 5l3.5 3.5L11 1" stroke="#fff" strokeWidth="2" strokeLinecap="round"/></svg>
                </div>
                <span style={{color:"#cbd5e1",fontSize:13,lineHeight:1.5}}>{t}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right */}
        <div style={{flex:1,background:"#fff",padding:"52px 48px",display:"flex",flexDirection:"column",justifyContent:"center"}}>
          <div style={{display:"flex",gap:3,marginBottom:34,background:"#f3f4f6",borderRadius:10,padding:4}}>
            {[["login","Sign In"],["register","Create Account"]].map(([m,l])=>(
              <button key={m} onClick={()=>{setMode(m);setErr("");}} style={{
                flex:1,padding:"9px 0",border:"none",cursor:"pointer",borderRadius:7,
                background:mode===m?"#fff":"transparent",
                boxShadow:mode===m?"0 1px 4px rgba(0,0,0,0.10)":"none",
                fontFamily:"'DM Sans',sans-serif",fontWeight:600,fontSize:14,
                color:mode===m?"#111827":"#6b7280",transition:"all 0.2s",
              }}>{l}</button>
            ))}
          </div>

          <div style={{display:"flex",flexDirection:"column",gap:14}}>
            {mode==="register"&&<AuthInput label="Full Name" name="name" value={form.name} onChange={handle} placeholder="Jane Smith"/>}
            <AuthInput label="Email" name="email" value={form.email} onChange={handle} placeholder="you@example.com" type="email"/>
            <AuthInput label="Password" name="password" value={form.password} onChange={handle} placeholder="••••••••" type="password"/>
            {mode==="register"&&(
              <>
                <AuthInput label="Professional Title (optional)" name="title" value={form.title} onChange={handle} placeholder="e.g. Full-Stack Developer"/>
                <div style={{background:"#fefce8",border:"1px solid #fbbf24",borderRadius:8,padding:"10px 14px",fontSize:13,color:"#92400e",lineHeight:1.5}}>
                  ⚠️ Choose your password wisely — it <strong>cannot be changed</strong> later.
                </div>
              </>
            )}
            {err&&<div style={{color:"#dc2626",fontSize:13,fontWeight:500,background:"#fef2f2",border:"1px solid #fecaca",borderRadius:8,padding:"9px 13px"}}>{err}</div>}
            <button onClick={submit} disabled={loading} style={{
              marginTop:4,padding:"13px 0",background:loading?"#6b7280":"#1e3a5f",
              color:"#fff",border:"none",borderRadius:10,
              fontFamily:"'DM Sans',sans-serif",fontWeight:600,fontSize:15,cursor:loading?"not-allowed":"pointer",
              transition:"background 0.2s",
            }}>
              {loading?"Please wait…":mode==="login"?"Sign In":"Create Account"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════
// GLOBAL STYLES + LOGO
// ══════════════════════════════════════════
function GlobalStyles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=DM+Sans:ital,wght@0,400;0,500;0,600;1,400&display=swap');
      *{box-sizing:border-box;margin:0;padding:0;}
      input,textarea,select{outline:none;font-family:'DM Sans',sans-serif;}
      button{font-family:'DM Sans',sans-serif;}
      ::-webkit-scrollbar{width:5px;}::-webkit-scrollbar-thumb{background:#d1d5db;border-radius:3px;}
      @keyframes spin{to{transform:rotate(360deg);}}
      @keyframes slideUp{from{transform:translateY(16px);opacity:0;}to{transform:translateY(0);opacity:1;}}
      @keyframes fadeIn{from{opacity:0;transform:translateY(6px);}to{opacity:1;transform:translateY(0);}}
      @keyframes pulse{0%,100%{opacity:1;}50%{opacity:0.5;}}
      .card-hover{transition:all 0.2s ease!important;}
      .card-hover:hover{transform:translateY(-3px);box-shadow:0 12px 36px rgba(0,0,0,0.10)!important;}
      .btn-dark:hover{background:#1e40af!important;}
      .nav-link{transition:all 0.15s;}
      .nav-link:hover{background:#f3f4f6!important;color:#111827!important;}
      .role-chip:hover{border-color:#3b82f6!important;background:#eff6ff!important;}
    `}</style>
  );
}

function LogoMark({ style }) {
  return (
    <div style={{display:"flex",alignItems:"center",gap:9,...style}}>
      <div style={{width:32,height:32,background:"#3b82f6",borderRadius:8,display:"flex",alignItems:"center",justifyContent:"center"}}>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
      </div>
      <span style={{fontFamily:"'Syne',sans-serif",fontWeight:800,color:"#fff",fontSize:19,letterSpacing:-0.3}}>Launchpad</span>
    </div>
  );
}

// ══════════════════════════════════════════
// MAIN APP SHELL
// ══════════════════════════════════════════
export default function App() {
  const [user, setUser]       = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [page, setPage]       = useState("explore");
  const [selectedIdeaId, setSelectedIdeaId] = useState(null);
  const [viewUserId, setViewUserId]   = useState(null);
  const [toast, setToast]     = useState(null);
  const [contactBadge, setContactBadge] = useState(0);

  // Listen to auth state
  useEffect(()=>{
    const unsub = onAuthStateChanged(auth, async fbUser=>{
      if (fbUser) {
        const profile = await dbGet(`users/${fbUser.uid}`);
        if (profile) { setUser({...profile,uid:fbUser.uid}); }
      } else { setUser(null); }
      setAuthReady(true);
    });
    return ()=>unsub();
  },[]);

  // Watch for new accepted contacts
  useEffect(()=>{
    if (!user) return;
    const r = ref(db,`contacts/${user.uid}`);
    const unsub = onValue(r, snap=>{
      if (!snap.exists()) return;
      const contacts = Object.values(snap.val()||{});
      setContactBadge(contacts.length);
    });
    return ()=>off(r);
  },[user?.uid]);

  const showToast = msg => setToast(msg);

  const refreshUser = async () => {
    const profile = await dbGet(`users/${user.uid}`);
    if (profile) setUser({...profile, uid:user.uid});
  };

  const nav = (p, opts={}) => {
    setPage(p);
    if (opts.ideaId) setSelectedIdeaId(opts.ideaId);
    if (opts.userId) setViewUserId(opts.userId);
    window.scrollTo(0,0);
  };

  const logout = async () => { await signOut(auth); setUser(null); };

  if (!authReady) return (
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"#f8f7f4"}}>
      <GlobalStyles/><Spinner/>
    </div>
  );

  if (!user) return <AuthPage onAuth={u=>{setUser(u); setPage("explore");}} />;

  return (
    <div style={{minHeight:"100vh",background:"#f8f7f4",fontFamily:"'DM Sans',sans-serif"}}>
      <GlobalStyles/>

      {/* NAVBAR */}
      <nav style={{
        position:"sticky",top:0,zIndex:200,
        background:"rgba(255,255,255,0.93)",backdropFilter:"blur(14px)",
        borderBottom:"1px solid #e5e7eb",padding:"0 28px",height:60,
        display:"flex",alignItems:"center",justifyContent:"space-between",
      }}>
        <div style={{display:"flex",alignItems:"center",gap:28}}>
          <button onClick={()=>nav("explore")} style={{display:"flex",alignItems:"center",gap:9,background:"none",border:"none",cursor:"pointer"}}>
            <div style={{width:28,height:28,background:"#1e3a5f",borderRadius:7,display:"flex",alignItems:"center",justifyContent:"center"}}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
            </div>
            <span style={{fontFamily:"'Syne',sans-serif",fontWeight:800,color:"#111827",fontSize:17}}>Launchpad</span>
          </button>
          <div style={{display:"flex",gap:2}}>
            {[["explore","Explore"],["myideas","Dashboard"],["contacts","Contacts"]].map(([p,l])=>(
              <button key={p} className="nav-link" onClick={()=>nav(p)} style={{
                background:page===p?"#f3f4f6":"none",border:"none",cursor:"pointer",
                padding:"7px 13px",borderRadius:8,fontWeight:page===p?600:500,
                color:page===p?"#111827":"#6b7280",fontSize:14,
                position:"relative",
              }}>
                {l}
                {p==="contacts"&&contactBadge>0&&(
                  <span style={{
                    position:"absolute",top:3,right:4,background:"#ef4444",color:"#fff",
                    borderRadius:"50%",width:16,height:16,fontSize:10,fontWeight:700,
                    display:"flex",alignItems:"center",justifyContent:"center",
                  }}>{contactBadge}</span>
                )}
              </button>
            ))}
          </div>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <button onClick={()=>nav("post")} style={{
            background:"#1e3a5f",color:"#fff",border:"none",borderRadius:9,
            padding:"8px 16px",fontWeight:600,fontSize:13,cursor:"pointer",
            display:"flex",alignItems:"center",gap:6,
          }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5"><path d="M12 5v14M5 12h14"/></svg>
            Post Idea
          </button>
          <button onClick={()=>nav("profile")} style={{background:"none",border:"none",cursor:"pointer",display:"flex",alignItems:"center",gap:8}}>
            <Avatar name={user.name} size={34}/>
          </button>
          <button onClick={logout} title="Sign out" style={{background:"none",border:"none",cursor:"pointer",padding:"6px",borderRadius:8,color:"#9ca3af"}}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16,17 21,12 16,7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          </button>
        </div>
      </nav>

      {/* PAGE ROUTER */}
      <div style={{animation:"fadeIn 0.25s ease"}}>
        {page==="explore"   && <ExplorePage    user={user} nav={nav} showToast={showToast}/>}
        {page==="myideas"   && <DashboardPage  user={user} nav={nav} showToast={showToast} refreshUser={refreshUser}/>}
        {page==="contacts"  && <ContactsPage   user={user} nav={nav} showToast={showToast}/>}
        {page==="post"      && <PostIdeaPage   user={user} nav={nav} showToast={showToast}/>}
        {page==="profile"   && <ProfilePage    user={user} nav={nav} showToast={showToast} refreshUser={refreshUser}/>}
        {page==="idea"      && <IdeaDetailPage ideaId={selectedIdeaId} user={user} nav={nav} showToast={showToast} refreshUser={refreshUser}/>}
        {page==="userprofile"&&<UserProfilePage userId={viewUserId} currentUser={user} nav={nav} showToast={showToast}/>}
      </div>

      {toast&&<Toast msg={toast} onClose={()=>setToast(null)}/>}
    </div>
  );
}

// ══════════════════════════════════════════
// EXPLORE PAGE
// ══════════════════════════════════════════
function ExplorePage({ user, nav, showToast }) {
  const [ideas, setIdeas]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState("");
  const [cat, setCat]           = useState("All");
  const [stats, setStats]       = useState({ideas:0,roles:0,members:0});

  useEffect(()=>{
    const r = ref(db,"ideas");
    const unsub = onValue(r, snap=>{
      if (!snap.exists()) { setIdeas([]); setLoading(false); return; }
      const arr = Object.entries(snap.val()).map(([id,v])=>({id,...v}));
      arr.sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
      setIdeas(arr);
      setLoading(false);
    });
    // Stats
    get(ref(db,"users")).then(s=>setStats(prev=>({...prev,members:s.exists()?Object.keys(s.val()).length:0})));
    return ()=>off(r);
  },[]);

  useEffect(()=>{
    setStats(s=>({
      ...s,
      ideas:ideas.length,
      roles:ideas.reduce((acc,i)=>acc+(i.roles?Object.values(i.roles).filter(r=>!r.filled).length:0),0),
    }));
  },[ideas]);

  const filtered = ideas.filter(i=>{
    const mc = cat==="All"||i.category===cat;
    const mq = !search||i.title?.toLowerCase().includes(search.toLowerCase())||i.description?.toLowerCase().includes(search.toLowerCase());
    return mc&&mq;
  });

  return (
    <div style={{maxWidth:1160,margin:"0 auto",padding:"40px 24px"}}>
      {/* Hero */}
      <div style={{textAlign:"center",marginBottom:44}}>
        <h1 style={{fontFamily:"'Syne',sans-serif",fontSize:40,fontWeight:800,color:"#111827",lineHeight:1.15,marginBottom:12}}>
          Find your next<br/><span style={{color:"#1e3a5f"}}>collaboration.</span>
        </h1>
        <p style={{color:"#6b7280",fontSize:16,maxWidth:500,margin:"0 auto"}}>
          Browse ideas from builders worldwide. Apply to roles that match your skills.
        </p>
      </div>

      {/* Search row */}
      <div style={{display:"flex",gap:12,marginBottom:24,flexWrap:"wrap"}}>
        <div style={{flex:1,minWidth:240,position:"relative"}}>
          <svg style={{position:"absolute",left:13,top:"50%",transform:"translateY(-50%)"}} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
          <input value={search} onChange={e=>setSearch(e.target.value)}
            placeholder="Search ideas…"
            style={{...inputStyle,paddingLeft:38}}
            onFocus={e=>e.target.style.borderColor="#3b82f6"}
            onBlur={e=>e.target.style.borderColor="#e5e7eb"}/>
        </div>
        <select value={cat} onChange={e=>setCat(e.target.value)} style={{...inputStyle,width:"auto",minWidth:160,cursor:"pointer"}}>
          <option value="All">All Categories</option>
          {CATEGORIES.map(c=><option key={c}>{c}</option>)}
        </select>
      </div>

      {/* Stats */}
      <div style={{display:"flex",gap:14,marginBottom:32,flexWrap:"wrap"}}>
        {[{l:"Ideas Posted",v:stats.ideas},{l:"Open Roles",v:stats.roles},{l:"Members",v:stats.members}].map(s=>(
          <div key={s.l} style={{background:"#fff",border:"1px solid #e5e7eb",borderRadius:12,padding:"12px 22px",display:"flex",gap:10,alignItems:"center"}}>
            <span style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:20,color:"#1e3a5f"}}>{s.v}</span>
            <span style={{color:"#6b7280",fontSize:13}}>{s.l}</span>
          </div>
        ))}
      </div>

      {loading?<Spinner/>:filtered.length===0?<EmptyState icon="🔍" text="No ideas match your search."/>:(
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(330px,1fr))",gap:20}}>
          {filtered.map(idea=><IdeaCard key={idea.id} idea={idea} nav={nav} currentUserId={user.uid}/>)}
        </div>
      )}
    </div>
  );
}

function IdeaCard({ idea, nav, currentUserId }) {
  const [author, setAuthor] = useState(null);
  useEffect(()=>{ dbGet(`users/${idea.authorId}`).then(setAuthor); },[idea.authorId]);
  const roles = idea.roles ? Object.values(idea.roles) : [];
  const open  = roles.filter(r=>!r.filled);
  return (
    <div className="card-hover" onClick={()=>nav("idea",{ideaId:idea.id})} style={{
      background:"#fff",borderRadius:16,border:"1px solid #e5e7eb",
      padding:"22px",cursor:"pointer",boxShadow:"0 2px 8px rgba(0,0,0,0.04)",
    }}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12}}>
        <Badge label={`${CAT_EMOJI[idea.category]||"💡"} ${idea.category}`} color="#f0f9ff" textColor="#0369a1"/>
        <span style={{fontSize:11,color:"#9ca3af"}}>{timeAgo(idea.createdAt)}</span>
      </div>
      <h3 style={{fontFamily:"'Syne',sans-serif",fontSize:17,fontWeight:700,color:"#111827",marginBottom:8,lineHeight:1.3}}>{idea.title}</h3>
      <p style={{color:"#6b7280",fontSize:13,lineHeight:1.65,marginBottom:14,display:"-webkit-box",WebkitLineClamp:3,WebkitBoxOrient:"vertical",overflow:"hidden"}}>
        {idea.description}
      </p>
      <div style={{display:"flex",flexWrap:"wrap",gap:5,marginBottom:16}}>
        {roles.slice(0,3).map((r,i)=>(
          <span key={i} style={{background:r.filled?"#f0fdf4":"#eff6ff",color:r.filled?"#166534":"#1e40af",border:`1px solid ${r.filled?"#bbf7d0":"#bfdbfe"}`,borderRadius:5,padding:"3px 8px",fontSize:11,fontWeight:500}}>
            {r.filled?"✓ ":""}{r.role}
          </span>
        ))}
        {roles.length>3&&<span style={{color:"#9ca3af",fontSize:11,padding:"3px 0"}}>+{roles.length-3} more</span>}
      </div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div style={{display:"flex",alignItems:"center",gap:7}}>
          {author&&<Avatar name={author.name} size={24}/>}
          <span style={{fontSize:12,color:"#6b7280"}}>{author?.name}</span>
        </div>
        <span style={{fontSize:12,color:open.length>0?"#2563eb":"#9ca3af",fontWeight:600}}>
          {open.length>0?`${open.length} open role${open.length>1?"s":""}` :"All filled"}
        </span>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════
// IDEA DETAIL PAGE
// ══════════════════════════════════════════
function IdeaDetailPage({ ideaId, user, nav, showToast, refreshUser }) {
  const [idea, setIdea]     = useState(null);
  const [author, setAuthor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(null);

  useEffect(()=>{
    if (!ideaId) return;
    const r = ref(db,`ideas/${ideaId}`);
    const unsub = onValue(r, async snap=>{
      if (!snap.exists()) { setLoading(false); return; }
      const data = {id:ideaId,...snap.val()};
      setIdea(data);
      const a = await dbGet(`users/${data.authorId}`);
      setAuthor(a);
      setLoading(false);
    });
    return ()=>off(r);
  },[ideaId]);

  if (loading) return <Spinner/>;
  if (!idea) return <EmptyState icon="❓" text="Idea not found."/>;

  const isOwner = idea.authorId===user.uid;
  const roles   = idea.roles?Object.entries(idea.roles):[];
  const applicants = idea.applicants?Object.values(idea.applicants):[];
  const myApps  = applicants.filter(a=>a.userId===user.uid);

  const applyToRole = async (roleKey, roleName) => {
    if (applying) return;
    // Check limits
    const myTotalApps = await dbGet(`users/${user.uid}/appliedCount`)||0;
    if (myTotalApps>=10) { showToast("⚠️ Max 10 active applications reached."); return; }
    const myAppsThisIdea = myApps.length;
    if (myAppsThisIdea>=2) { showToast("⚠️ Max 2 applications per idea."); return; }
    if (myApps.find(a=>a.roleKey===roleKey)) { showToast("Already applied to this role."); return; }

    setApplying(roleKey);
    const appData = {
      userId:user.uid, roleKey, roleName,
      name:user.name, title:user.title||"",
      status:"pending", appliedAt:Date.now(),
    };
    await dbPush(`ideas/${ideaId}/applicants`, appData);
    await dbUpdate(`users/${user.uid}`, { appliedCount:(myTotalApps+1) });
    setApplying(null);
    showToast("🚀 Application submitted!");
  };

  const acceptApplicant = async (appKey, appData, roleKey) => {
    // Mark applicant accepted
    await dbUpdate(`ideas/${ideaId}/applicants/${appKey}`, {status:"accepted"});
    // Mark role filled
    await dbUpdate(`ideas/${ideaId}/roles/${roleKey}`, {filled:true, filledBy:appData.userId});
    // Add contacts both ways
    const contactEntry = { connectedAt:Date.now(), ideaId, ideaTitle:idea.title, role:appData.roleName };
    await dbSet(`contacts/${user.uid}/${appData.userId}`, {...contactEntry, userId:appData.userId, name:appData.name});
    await dbSet(`contacts/${appData.userId}/${user.uid}`, {...contactEntry, userId:user.uid, name:user.name});
    showToast(`✅ ${appData.name} accepted! You're now connected.`);
  };

  return (
    <div style={{maxWidth:860,margin:"0 auto",padding:"36px 24px"}}>
      <div style={{display:"flex",gap:10,alignItems:"center",marginBottom:24}}>
        <Badge label={`${CAT_EMOJI[idea.category]||"💡"} ${idea.category}`} color="#f0f9ff" textColor="#0369a1"/>
        <span style={{color:"#9ca3af",fontSize:13}}>{timeAgo(idea.createdAt)}</span>
      </div>
      <h1 style={{fontFamily:"'Syne',sans-serif",fontSize:32,fontWeight:800,color:"#111827",lineHeight:1.2,marginBottom:20}}>{idea.title}</h1>

      {author&&(
        <button onClick={()=>nav("userprofile",{userId:author.uid||idea.authorId})} style={{display:"flex",alignItems:"center",gap:10,background:"none",border:"none",cursor:"pointer",marginBottom:30}}>
          <Avatar name={author.name} size={42}/>
          <div style={{textAlign:"left"}}>
            <div style={{fontWeight:600,color:"#111827",fontSize:14}}>{author.name}</div>
            <div style={{color:"#6b7280",fontSize:13}}>{author.title}</div>
          </div>
        </button>
      )}

      <div style={{background:"#fff",border:"1px solid #e5e7eb",borderRadius:14,padding:"26px 30px",marginBottom:20}}>
        <h2 style={{fontFamily:"'Syne',sans-serif",fontSize:15,fontWeight:700,color:"#111827",marginBottom:10}}>About</h2>
        <p style={{color:"#374151",lineHeight:1.78,fontSize:15}}>{idea.description}</p>
      </div>

      {idea.goals&&(
        <div style={{background:"#fafaf9",border:"1px solid #e5e7eb",borderRadius:14,padding:"22px 30px",marginBottom:28}}>
          <h2 style={{fontFamily:"'Syne',sans-serif",fontSize:15,fontWeight:700,color:"#111827",marginBottom:8}}>🎯 Goals</h2>
          <p style={{color:"#374151",lineHeight:1.7,fontSize:14}}>{idea.goals}</p>
        </div>
      )}

      <h2 style={{fontFamily:"'Syne',sans-serif",fontSize:18,fontWeight:700,color:"#111827",marginBottom:14}}>
        Roles <span style={{color:"#9ca3af",fontWeight:400,fontSize:14}}>({roles.filter(([,r])=>!r.filled).length} open)</span>
      </h2>

      <div style={{display:"flex",flexDirection:"column",gap:12,marginBottom:32}}>
        {roles.map(([roleKey,r])=>{
          const roleApps = applicants.filter(a=>a.roleKey===roleKey);
          const myApp = myApps.find(a=>a.roleKey===roleKey);
          return (
            <div key={roleKey} style={{background:"#fff",border:"1px solid #e5e7eb",borderRadius:12,padding:"18px 22px"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",flexWrap:"wrap",gap:12}}>
                <div>
                  <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:5}}>
                    <span style={{fontWeight:600,color:"#111827",fontSize:15}}>{r.role}</span>
                    {r.filled&&<Badge label="Filled ✓" color="#f0fdf4" textColor="#166534" small/>}
                  </div>
                  <div style={{display:"flex",gap:8}}>
                    <Badge label={r.field} color="#f5f3ff" textColor="#7c3aed" small/>
                    <span style={{color:"#9ca3af",fontSize:12,display:"flex",alignItems:"center"}}>{roleApps.length} applicant{roleApps.length!==1?"s":""}</span>
                  </div>
                </div>
                {!isOwner&&!r.filled&&(
                  myApp
                    ? <span style={{fontSize:13,color:myApp.status==="accepted"?"#059669":"#2563eb",fontWeight:600,background:myApp.status==="accepted"?"#f0fdf4":"#eff6ff",padding:"6px 14px",borderRadius:8}}>
                        {myApp.status==="accepted"?"✓ Accepted":"✓ Applied"}
                      </span>
                    : <button className="btn-dark" onClick={()=>applyToRole(roleKey,r.role)} disabled={!!applying} style={{
                        background:"#1e3a5f",color:"#fff",border:"none",borderRadius:8,
                        padding:"8px 18px",fontSize:13,fontWeight:600,cursor:"pointer",transition:"background 0.15s",
                      }}>{applying===roleKey?"…":"Apply"}</button>
                )}
              </div>

              {/* Owner sees applicants with accept button */}
              {isOwner&&roleApps.length>0&&(
                <div style={{marginTop:12,borderTop:"1px solid #f3f4f6",paddingTop:12,display:"flex",flexDirection:"column",gap:8}}>
                  {roleApps.map((a,j)=>{
                    const appKey = Object.entries(idea.applicants||{}).find(([,v])=>v.userId===a.userId&&v.roleKey===a.roleKey)?.[0];
                    return (
                      <div key={j} style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:8}}>
                        <button onClick={()=>nav("userprofile",{userId:a.userId})} style={{display:"flex",alignItems:"center",gap:8,background:"none",border:"none",cursor:"pointer"}}>
                          <Avatar name={a.name} size={28}/>
                          <div style={{textAlign:"left"}}>
                            <div style={{fontSize:13,fontWeight:600,color:"#111827"}}>{a.name}</div>
                            {a.title&&<div style={{fontSize:11,color:"#9ca3af"}}>{a.title}</div>}
                          </div>
                        </button>
                        <div style={{display:"flex",gap:8,alignItems:"center"}}>
                          <Badge label={a.status} color={a.status==="accepted"?"#f0fdf4":"#fef9c3"} textColor={a.status==="accepted"?"#166534":"#92400e"} small/>
                          {a.status==="pending"&&!r.filled&&(
                            <button onClick={()=>acceptApplicant(appKey,a,roleKey)} style={{
                              background:"#059669",color:"#fff",border:"none",borderRadius:7,
                              padding:"6px 14px",fontSize:12,fontWeight:600,cursor:"pointer",
                            }}>Accept & Connect</button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!isOwner&&(
        <div style={{background:"#f0f9ff",border:"1px solid #bae6fd",borderRadius:10,padding:"14px 18px",fontSize:13,color:"#0369a1"}}>
          ℹ️ Limited to 2 applications per idea and 10 total. This keeps applications meaningful for creators.
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════
// CONTACTS PAGE
// ══════════════════════════════════════════
function ContactsPage({ user, nav, showToast }) {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [chatWith, setChatWith] = useState(null); // userId

  useEffect(()=>{
    const r = ref(db,`contacts/${user.uid}`);
    const unsub = onValue(r, async snap=>{
      if (!snap.exists()) { setContacts([]); setLoading(false); return; }
      const raw = Object.entries(snap.val());
      const enriched = await Promise.all(raw.map(async ([uid,c])=>{
        const profile = await dbGet(`users/${uid}`);
        return {...c, uid, profile};
      }));
      setContacts(enriched);
      setLoading(false);
    });
    return ()=>off(r);
  },[user.uid]);

  return (
    <div style={{maxWidth:900,margin:"0 auto",padding:"36px 24px"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:28}}>
        <div>
          <h1 style={{fontFamily:"'Syne',sans-serif",fontSize:26,fontWeight:800,color:"#111827"}}>Contacts</h1>
          <p style={{color:"#6b7280",fontSize:14,marginTop:4}}>People you've connected with through accepted role applications.</p>
        </div>
        <span style={{fontFamily:"'Syne',sans-serif",fontWeight:700,color:"#1e3a5f",fontSize:28}}>{contacts.length}</span>
      </div>

      {loading?<Spinner/>:contacts.length===0?<EmptyState icon="🤝" text="No contacts yet. Accept or get accepted for a role to connect with someone."/>:(
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:16}}>
          {contacts.map(c=>(
            <ContactCard key={c.uid} contact={c} user={user} nav={nav}
              onMessage={()=>setChatWith(c.uid)}/>
          ))}
        </div>
      )}

      {chatWith&&(
        <ChatModal userId={chatWith} currentUser={user}
          onClose={()=>setChatWith(null)} showToast={showToast}/>
      )}
    </div>
  );
}

function ContactCard({ contact, user, nav, onMessage }) {
  const p = contact.profile;
  if (!p) return null;
  return (
    <div className="card-hover" style={{background:"#fff",border:"1px solid #e5e7eb",borderRadius:14,padding:"20px",boxShadow:"0 2px 8px rgba(0,0,0,0.04)"}}>
      <div style={{display:"flex",gap:12,alignItems:"flex-start",marginBottom:14}}>
        <Avatar name={p.name||"?"} size={44}/>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,color:"#111827",fontSize:15,marginBottom:2}}>{p.name}</div>
          <div style={{color:"#6b7280",fontSize:13}}>{p.title||"Member"}</div>
        </div>
      </div>
      {contact.role&&(
        <div style={{marginBottom:12}}>
          <div style={{fontSize:11,color:"#9ca3af",marginBottom:4}}>Connected via</div>
          <div style={{fontSize:12,color:"#374151",fontWeight:500}}>
            <span style={{color:"#7c3aed"}}>"{contact.role}"</span> on <em>{contact.ideaTitle}</em>
          </div>
        </div>
      )}
      {p.skills?.length>0&&(
        <div style={{display:"flex",flexWrap:"wrap",gap:4,marginBottom:14}}>
          {p.skills.slice(0,3).map(s=><Badge key={s} label={s} color="#f3f4f6" textColor="#374151" small/>)}
        </div>
      )}
      <div style={{display:"flex",gap:8}}>
        <button onClick={()=>nav("userprofile",{userId:contact.uid})} style={{
          flex:1,padding:"8px 0",background:"#f3f4f6",color:"#374151",
          border:"none",borderRadius:8,fontSize:13,fontWeight:500,cursor:"pointer",
        }}>View Profile</button>
        <button onClick={onMessage} style={{
          flex:1,padding:"8px 0",background:"#1e3a5f",color:"#fff",
          border:"none",borderRadius:8,fontSize:13,fontWeight:600,cursor:"pointer",
        }}>💬 Message</button>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════
// CHAT MODAL
// ══════════════════════════════════════════
function ChatModal({ userId, currentUser, onClose, showToast }) {
  const [other, setOther]     = useState(null);
  const [msgs, setMsgs]       = useState([]);
  const [input, setInput]     = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  const chatId = [currentUser.uid, userId].sort().join("_");

  useEffect(()=>{
    dbGet(`users/${userId}`).then(setOther);
    const r = ref(db,`chats/${chatId}/messages`);
    const unsub = onValue(r, snap=>{
      if (!snap.exists()) { setMsgs([]); return; }
      const arr = Object.entries(snap.val()).map(([id,m])=>({id,...m}));
      arr.sort((a,b)=>(a.ts||0)-(b.ts||0));
      setMsgs(arr);
      setTimeout(()=>endRef.current?.scrollIntoView({behavior:"smooth"}),50);
    });
    return ()=>off(r);
  },[chatId,userId]);

  const send = async () => {
    if (!input.trim()||sending) return;
    setSending(true);
    await dbPush(`chats/${chatId}/messages`, {
      senderId:currentUser.uid,
      senderName:currentUser.name,
      text:input.trim(),
      ts:Date.now(),
    });
    setInput("");
    setSending(false);
  };

  return (
    <div style={{
      position:"fixed",inset:0,background:"rgba(0,0,0,0.45)",zIndex:500,
      display:"flex",alignItems:"flex-end",justifyContent:"center",padding:"0 0 28px",
    }} onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
      <div style={{
        background:"#fff",borderRadius:18,width:"100%",maxWidth:520,
        display:"flex",flexDirection:"column",height:"65vh",maxHeight:540,
        boxShadow:"0 24px 80px rgba(0,0,0,0.25)",overflow:"hidden",
      }}>
        {/* Header */}
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"16px 20px",borderBottom:"1px solid #e5e7eb"}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            {other&&<Avatar name={other.name} size={36}/>}
            <div>
              <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:15,color:"#111827"}}>{other?.name}</div>
              <div style={{fontSize:12,color:"#9ca3af"}}>{other?.title}</div>
            </div>
          </div>
          <button onClick={onClose} style={{background:"none",border:"none",cursor:"pointer",fontSize:20,color:"#9ca3af"}}>×</button>
        </div>

        {/* Messages */}
        <div style={{flex:1,overflowY:"auto",padding:"16px 20px",display:"flex",flexDirection:"column",gap:10}}>
          {msgs.length===0&&(
            <div style={{textAlign:"center",color:"#9ca3af",fontSize:13,margin:"auto"}}>
              Start the conversation with {other?.name}.
            </div>
          )}
          {msgs.map(m=>{
            const mine = m.senderId===currentUser.uid;
            return (
              <div key={m.id} style={{display:"flex",justifyContent:mine?"flex-end":"flex-start"}}>
                <div style={{
                  background:mine?"#1e3a5f":"#f3f4f6",
                  color:mine?"#fff":"#111827",
                  borderRadius:mine?"14px 14px 4px 14px":"14px 14px 14px 4px",
                  padding:"10px 14px",fontSize:14,maxWidth:"72%",
                  boxShadow:"0 1px 4px rgba(0,0,0,0.06)",lineHeight:1.5,
                }}>
                  <div>{m.text}</div>
                  <div style={{fontSize:10,opacity:0.6,marginTop:4,textAlign:"right"}}>{timeAgo(m.ts)}</div>
                </div>
              </div>
            );
          })}
          <div ref={endRef}/>
        </div>

        {/* Input */}
        <div style={{padding:"12px 16px",borderTop:"1px solid #e5e7eb",display:"flex",gap:10}}>
          <input value={input} onChange={e=>setInput(e.target.value)}
            onKeyDown={e=>e.key==="Enter"&&!e.shiftKey&&send()}
            placeholder="Type a message…"
            style={{flex:1,...inputStyle,padding:"10px 14px"}}
            onFocus={e=>e.target.style.borderColor="#3b82f6"}
            onBlur={e=>e.target.style.borderColor="#e5e7eb"}/>
          <button onClick={send} disabled={!input.trim()||sending} style={{
            background:input.trim()?"#1e3a5f":"#e5e7eb",
            color:input.trim()?"#fff":"#9ca3af",
            border:"none",borderRadius:9,padding:"0 18px",
            fontWeight:600,fontSize:14,cursor:input.trim()?"pointer":"default",
            transition:"all 0.15s",
          }}>Send</button>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════
// DASHBOARD (My Ideas + Applications)
// ══════════════════════════════════════════
function DashboardPage({ user, nav, showToast, refreshUser }) {
  const [myIdeas, setMyIdeas]   = useState([]);
  const [applied, setApplied]   = useState([]);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(()=>{
    // My ideas
    const r = ref(db,"ideas");
    const unsub = onValue(r, async snap=>{
      if (!snap.exists()) { setMyIdeas([]); setLoading(false); return; }
      const all = Object.entries(snap.val()).map(([id,v])=>({id,...v}));
      setMyIdeas(all.filter(i=>i.authorId===user.uid));

      // My applications across all ideas
      const apps = [];
      all.forEach(idea=>{
        if (!idea.applicants) return;
        Object.entries(idea.applicants).forEach(([appKey,a])=>{
          if (a.userId===user.uid) apps.push({...a,appKey,idea});
        });
      });
      setApplied(apps);
      setLoading(false);
    });

    // Contacts count
    const cr = ref(db,`contacts/${user.uid}`);
    const cunsub = onValue(cr, snap=>{
      setContacts(snap.exists()?Object.keys(snap.val()):[]);
    });

    return ()=>{ off(r); off(cr); };
  },[user.uid]);

  if (loading) return <Spinner/>;

  const totalApps = applied.length;
  const pending   = applied.filter(a=>a.status==="pending").length;
  const accepted  = applied.filter(a=>a.status==="accepted").length;

  return (
    <div style={{maxWidth:960,margin:"0 auto",padding:"36px 24px"}}>
      <h1 style={{fontFamily:"'Syne',sans-serif",fontSize:26,fontWeight:800,color:"#111827",marginBottom:8}}>
        Welcome back, {user.name.split(" ")[0]} 👋
      </h1>
      <p style={{color:"#6b7280",fontSize:14,marginBottom:28}}>Here's what's happening with your ideas and applications.</p>

      {/* Stats row */}
      <div style={{display:"flex",gap:14,marginBottom:36,flexWrap:"wrap"}}>
        {[
          {l:"My Ideas",v:myIdeas.length,icon:"💡",color:"#eff6ff",tc:"#1e40af"},
          {l:"Applications",v:totalApps,icon:"📋",color:"#f5f3ff",tc:"#7c3aed"},
          {l:"Pending",v:pending,icon:"⏳",color:"#fef9c3",tc:"#92400e"},
          {l:"Accepted",v:accepted,icon:"✅",color:"#f0fdf4",tc:"#166534"},
          {l:"Contacts",v:contacts.length,icon:"🤝",color:"#fff7ed",tc:"#c2410c"},
        ].map(s=>(
          <div key={s.l} style={{background:s.color,border:`1px solid ${s.color}`,borderRadius:12,padding:"14px 20px",flex:1,minWidth:120}}>
            <div style={{fontSize:22,marginBottom:4}}>{s.icon}</div>
            <div style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:22,color:s.tc}}>{s.v}</div>
            <div style={{fontSize:12,color:"#6b7280",marginTop:1}}>{s.l}</div>
          </div>
        ))}
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:24,alignItems:"start"}}>
        {/* My Ideas column */}
        <div>
          <SectionHeader title="My Ideas" count={myIdeas.length} action={{label:"+ Post New",onClick:()=>nav("post")}}/>
          {myIdeas.length===0?<EmptyState icon="💡" text="No ideas yet. Post your first one!"/>:(
            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              {myIdeas.map(idea=>{
                const apps = idea.applicants?Object.values(idea.applicants):[];
                const roles = idea.roles?Object.values(idea.roles):[];
                return (
                  <div key={idea.id} onClick={()=>nav("idea",{ideaId:idea.id})} style={{
                    background:"#fff",border:"1px solid #e5e7eb",borderRadius:12,
                    padding:"16px 18px",cursor:"pointer",transition:"all 0.18s",
                  }}
                    onMouseEnter={e=>e.currentTarget.style.boxShadow="0 4px 16px rgba(0,0,0,0.08)"}
                    onMouseLeave={e=>e.currentTarget.style.boxShadow="none"}
                  >
                    <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,color:"#111827",fontSize:14,marginBottom:5}}>{idea.title}</div>
                    <div style={{display:"flex",gap:10,alignItems:"center"}}>
                      <Badge label={idea.category} color="#f0f9ff" textColor="#0369a1" small/>
                      <span style={{color:"#9ca3af",fontSize:11}}>{apps.length} applicant{apps.length!==1?"s":""}</span>
                      <span style={{color:"#9ca3af",fontSize:11}}>{roles.filter(r=>!r.filled).length} open</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Applications column */}
        <div>
          <SectionHeader title="My Applications" count={applied.length}/>
          {applied.length===0?<EmptyState icon="📋" text="You haven't applied to any roles yet."/>:(
            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              {applied.map((a,i)=>(
                <div key={i} onClick={()=>nav("idea",{ideaId:a.idea.id})} style={{
                  background:"#fff",border:"1px solid #e5e7eb",borderRadius:12,
                  padding:"14px 18px",cursor:"pointer",transition:"all 0.18s",
                }}
                  onMouseEnter={e=>e.currentTarget.style.boxShadow="0 4px 16px rgba(0,0,0,0.08)"}
                  onMouseLeave={e=>e.currentTarget.style.boxShadow="none"}
                >
                  <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,color:"#111827",fontSize:14,marginBottom:4}}>{a.idea.title}</div>
                  <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
                    <span style={{fontSize:12,color:"#6b7280"}}>Role: <strong>{a.roleName}</strong></span>
                    <Badge
                      label={a.status==="accepted"?"✅ Accepted":"⏳ Pending"}
                      color={a.status==="accepted"?"#f0fdf4":"#fef9c3"}
                      textColor={a.status==="accepted"?"#166534":"#92400e"}
                      small/>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SectionHeader({ title, count, action }) {
  return (
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
      <div style={{display:"flex",gap:8,alignItems:"center"}}>
        <h2 style={{fontFamily:"'Syne',sans-serif",fontSize:16,fontWeight:700,color:"#111827"}}>{title}</h2>
        <span style={{background:"#f3f4f6",color:"#6b7280",borderRadius:20,padding:"2px 10px",fontSize:12,fontWeight:600}}>{count}</span>
      </div>
      {action&&(
        <button onClick={action.onClick} style={{background:"none",border:"none",cursor:"pointer",fontSize:13,fontWeight:600,color:"#2563eb"}}>{action.label}</button>
      )}
    </div>
  );
}

// ══════════════════════════════════════════
// POST IDEA PAGE
// ══════════════════════════════════════════
function PostIdeaPage({ user, nav, showToast }) {
  const [form, setForm]   = useState({title:"",description:"",category:"",goals:""});
  const [selRoles, setSelRoles] = useState([]);
  const [activeField, setActiveField] = useState("Technology");
  const [err, setErr]     = useState("");
  const [saving, setSaving] = useState(false);
  const handle = e => setForm(f=>({...f,[e.target.name]:e.target.value}));

  const toggleRole = (role,field) => {
    if (selRoles.find(r=>r.role===role)) setSelRoles(r=>r.filter(x=>x.role!==role));
    else if (selRoles.length<12) setSelRoles(r=>[...r,{role,field,filled:false}]);
  };

  const submit = async () => {
    if (!form.title||!form.description||!form.category) { setErr("Please fill in title, description, and category."); return; }
    if (selRoles.length===0) { setErr("Select at least one role."); return; }
    setSaving(true);
    const rolesObj = {};
    selRoles.forEach((r,i)=>{ rolesObj[`role_${i}`]={...r}; });
    const idea = {
      authorId:user.uid,
      title:form.title, description:form.description,
      category:form.category, goals:form.goals,
      roles:rolesObj, applicants:{},
      createdAt:Date.now(),
    };
    const newRef = await dbPush("ideas", idea);
    setSaving(false);
    showToast("✅ Idea published!");
    nav("idea",{ideaId:newRef.key});
  };

  return (
    <div style={{maxWidth:760,margin:"0 auto",padding:"36px 24px"}}>
      <h1 style={{fontFamily:"'Syne',sans-serif",fontSize:26,fontWeight:800,color:"#111827",marginBottom:6}}>Post Your Idea</h1>
      <p style={{color:"#6b7280",fontSize:14,marginBottom:32}}>Share your concept and define the collaborators you need.</p>
      <div style={{display:"flex",flexDirection:"column",gap:20}}>
        <FormField label="Idea Title *">
          <input name="title" value={form.title} onChange={handle} placeholder="e.g. AI-powered meal planning app"
            style={inputStyle} onFocus={e=>e.target.style.borderColor="#3b82f6"} onBlur={e=>e.target.style.borderColor="#e5e7eb"}/>
        </FormField>
        <FormField label="Category *">
          <select name="category" value={form.category} onChange={handle} style={{...inputStyle,cursor:"pointer"}}>
            <option value="">Select a category…</option>
            {CATEGORIES.map(c=><option key={c}>{c}</option>)}
          </select>
        </FormField>
        <FormField label="Description *">
          <textarea name="description" value={form.description} onChange={handle} rows={5}
            placeholder="Describe your idea — what problem does it solve? Who is it for?"
            style={{...inputStyle,resize:"vertical",lineHeight:1.65}}
            onFocus={e=>e.target.style.borderColor="#3b82f6"} onBlur={e=>e.target.style.borderColor="#e5e7eb"}/>
        </FormField>
        <FormField label="Goals & Milestones">
          <textarea name="goals" value={form.goals} onChange={handle} rows={3}
            placeholder="What do you want to achieve? Launch MVP in X months, raise funding…"
            style={{...inputStyle,resize:"vertical",lineHeight:1.65}}
            onFocus={e=>e.target.style.borderColor="#3b82f6"} onBlur={e=>e.target.style.borderColor="#e5e7eb"}/>
        </FormField>

        {/* Role selector */}
        <div>
          <label style={labelStyle}>Roles Needed * <span style={{color:"#9ca3af",fontWeight:400}}>({selRoles.length}/12)</span></label>
          <div style={{background:"#fff",border:"1.5px solid #e5e7eb",borderRadius:12,overflow:"hidden"}}>
            <div style={{display:"flex",borderBottom:"1px solid #e5e7eb"}}>
              {Object.keys(ROLES).map(f=>(
                <button key={f} onClick={()=>setActiveField(f)} style={{
                  flex:1,padding:"11px 4px",border:"none",cursor:"pointer",
                  background:activeField===f?"#fff":"#f9fafb",
                  fontWeight:activeField===f?600:500,
                  color:activeField===f?FIELD_COLOR[f]:"#6b7280",
                  fontSize:12,borderBottom:activeField===f?`2px solid ${FIELD_COLOR[f]}`:"2px solid transparent",
                  transition:"all 0.15s",
                }}>{f}</button>
              ))}
            </div>
            <div style={{padding:"14px",display:"flex",flexWrap:"wrap",gap:7}}>
              {ROLES[activeField].map(role=>{
                const sel=!!selRoles.find(r=>r.role===role);
                return (
                  <button key={role} className="role-chip" onClick={()=>toggleRole(role,activeField)} style={{
                    padding:"6px 12px",borderRadius:7,fontSize:12,fontWeight:500,cursor:"pointer",
                    border:sel?`1.5px solid ${FIELD_COLOR[activeField]}`:"1.5px solid #e5e7eb",
                    background:sel?`${FIELD_COLOR[activeField]}18`:"#fff",
                    color:sel?FIELD_COLOR[activeField]:"#374151",transition:"all 0.15s",
                  }}>{role}</button>
                );
              })}
            </div>
          </div>
          {selRoles.length>0&&(
            <div style={{display:"flex",flexWrap:"wrap",gap:5,marginTop:8}}>
              {selRoles.map(r=>(
                <span key={r.role} style={{background:"#eff6ff",color:"#1e40af",border:"1px solid #bfdbfe",borderRadius:6,padding:"3px 10px",fontSize:11,fontWeight:500,display:"flex",alignItems:"center",gap:5}}>
                  {r.role}
                  <button onClick={()=>toggleRole(r.role,r.field)} style={{background:"none",border:"none",cursor:"pointer",color:"#6b7280",padding:0,lineHeight:1,fontSize:14}}>×</button>
                </span>
              ))}
            </div>
          )}
        </div>

        {err&&<div style={{color:"#dc2626",fontSize:13,fontWeight:500,background:"#fef2f2",border:"1px solid #fecaca",borderRadius:8,padding:"10px 14px"}}>{err}</div>}
        <button onClick={submit} disabled={saving} style={{
          padding:"13px",background:saving?"#6b7280":"#1e3a5f",color:"#fff",border:"none",
          borderRadius:10,fontWeight:600,fontSize:15,cursor:saving?"not-allowed":"pointer",
          transition:"background 0.2s",
        }}>{saving?"Publishing…":"Publish Idea"}</button>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════
// PROFILE PAGE (own)
// ══════════════════════════════════════════
function ProfilePage({ user, nav, showToast, refreshUser }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({name:user.name,title:user.title||"",bio:user.bio||"",skills:user.skills||[]});
  const [saving, setSaving] = useState(false);
  const [myIdeas, setMyIdeas] = useState([]);

  useEffect(()=>{
    const r = ref(db,"ideas");
    const unsub = onValue(r, snap=>{
      if (!snap.exists()) { setMyIdeas([]); return; }
      const all = Object.entries(snap.val()).map(([id,v])=>({id,...v}));
      setMyIdeas(all.filter(i=>i.authorId===user.uid));
    });
    return ()=>off(r);
  },[user.uid]);

  const save = async () => {
    setSaving(true);
    await dbUpdate(`users/${user.uid}`, {name:form.name,title:form.title,bio:form.bio,skills:form.skills});
    await refreshUser();
    setSaving(false);
    setEditing(false);
    showToast("Profile updated.");
  };

  return (
    <div style={{maxWidth:800,margin:"0 auto",padding:"36px 24px"}}>
      <div style={{background:"#fff",border:"1px solid #e5e7eb",borderRadius:16,padding:"30px",marginBottom:24}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:22}}>
          <div style={{display:"flex",gap:16,alignItems:"center"}}>
            <Avatar name={user.name} size={60}/>
            <div>
              <h2 style={{fontFamily:"'Syne',sans-serif",fontSize:20,fontWeight:800,color:"#111827"}}>{user.name}</h2>
              <div style={{color:"#6b7280",fontSize:14}}>{user.title||"Member"}</div>
              <div style={{color:"#9ca3af",fontSize:12,marginTop:2}}>{user.email}</div>
            </div>
          </div>
          <button onClick={()=>setEditing(!editing)} style={{
            background:editing?"#f3f4f6":"#1e3a5f",color:editing?"#374151":"#fff",
            border:"none",borderRadius:8,padding:"8px 16px",fontSize:13,fontWeight:600,cursor:"pointer",
          }}>{editing?"Cancel":"Edit Profile"}</button>
        </div>

        {editing?(
          <div style={{display:"flex",flexDirection:"column",gap:14}}>
            <AuthInput label="Name" name="name" value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder=""/>
            <AuthInput label="Professional Title" name="title" value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))} placeholder="e.g. Full-Stack Developer"/>
            <FormField label="Bio">
              <textarea value={form.bio} onChange={e=>setForm(f=>({...f,bio:e.target.value}))} rows={3}
                style={{...inputStyle,resize:"vertical"}}
                onFocus={e=>e.target.style.borderColor="#3b82f6"} onBlur={e=>e.target.style.borderColor="#e5e7eb"}/>
            </FormField>
            <FormField label="Skills">
              <div style={{display:"flex",flexWrap:"wrap",gap:6,marginTop:2}}>
                {SKILLS_LIST.map(s=>{
                  const sel=form.skills?.includes(s);
                  return (
                    <button key={s} onClick={()=>setForm(f=>({...f,skills:sel?f.skills.filter(x=>x!==s):[...(f.skills||[]),s]}))} style={{
                      padding:"5px 11px",borderRadius:20,fontSize:12,fontWeight:500,cursor:"pointer",
                      border:sel?"1.5px solid #3b82f6":"1.5px solid #e5e7eb",
                      background:sel?"#eff6ff":"#fff",color:sel?"#1e40af":"#374151",
                    }}>{s}</button>
                  );
                })}
              </div>
            </FormField>
            <button onClick={save} disabled={saving} style={{...inputStyle,background:"#1e3a5f",color:"#fff",fontWeight:600,fontSize:14,cursor:"pointer",width:"auto",padding:"11px 24px"}}>
              {saving?"Saving…":"Save Changes"}
            </button>
          </div>
        ):(
          <div>
            {user.bio&&<p style={{color:"#374151",fontSize:14,lineHeight:1.75,marginBottom:16}}>{user.bio}</p>}
            {user.skills?.length>0&&(
              <div>
                <div style={{fontSize:11,fontWeight:600,color:"#9ca3af",marginBottom:7,textTransform:"uppercase",letterSpacing:0.5}}>Skills</div>
                <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                  {user.skills.map(s=><Badge key={s} label={s} color="#f3f4f6" textColor="#374151" small/>)}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <SectionHeader title="My Ideas" count={myIdeas.length} action={{label:"+ Post New",onClick:()=>nav("post")}}/>
      {myIdeas.length===0?<EmptyState icon="💡" text="No ideas yet."/>:(
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          {myIdeas.map(idea=>(
            <div key={idea.id} onClick={()=>nav("idea",{ideaId:idea.id})} style={{
              background:"#fff",border:"1px solid #e5e7eb",borderRadius:10,padding:"14px 18px",
              display:"flex",justifyContent:"space-between",alignItems:"center",cursor:"pointer",
              transition:"all 0.18s",
            }}
              onMouseEnter={e=>e.currentTarget.style.boxShadow="0 4px 14px rgba(0,0,0,0.07)"}
              onMouseLeave={e=>e.currentTarget.style.boxShadow="none"}
            >
              <div>
                <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,color:"#111827",fontSize:14}}>{idea.title}</div>
                <div style={{color:"#9ca3af",fontSize:12,marginTop:3}}>
                  {idea.applicants?Object.keys(idea.applicants).length:0} applicants
                </div>
              </div>
              <Badge label={idea.category} color="#f0f9ff" textColor="#0369a1" small/>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════
// USER PROFILE (public)
// ══════════════════════════════════════════
function UserProfilePage({ userId, currentUser, nav, showToast }) {
  const [profile, setProfile] = useState(null);
  const [ideas, setIdeas]     = useState([]);
  const [isContact, setIsContact] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(()=>{
    if (!userId) return;
    dbGet(`users/${userId}`).then(p=>{ setProfile(p); setLoading(false); });
    dbGet(`contacts/${currentUser.uid}/${userId}`).then(c=>setIsContact(!!c));
    const r = ref(db,"ideas");
    const unsub = onValue(r, snap=>{
      if (!snap.exists()) { setIdeas([]); return; }
      const all = Object.entries(snap.val()).map(([id,v])=>({id,...v}));
      setIdeas(all.filter(i=>i.authorId===userId));
    });
    return ()=>off(r);
  },[userId]);

  if (loading) return <Spinner/>;
  if (!profile) return <EmptyState icon="❓" text="User not found."/>;
  const isSelf = userId===currentUser.uid;

  return (
    <div style={{maxWidth:700,margin:"0 auto",padding:"36px 24px"}}>
      <div style={{background:"#fff",border:"1px solid #e5e7eb",borderRadius:16,padding:"30px",marginBottom:24}}>
        <div style={{display:"flex",gap:16,alignItems:"center",marginBottom:20}}>
          <Avatar name={profile.name} size={60}/>
          <div style={{flex:1}}>
            <h2 style={{fontFamily:"'Syne',sans-serif",fontSize:20,fontWeight:800,color:"#111827"}}>{profile.name}</h2>
            <div style={{color:"#6b7280",fontSize:14}}>{profile.title||"Member"}</div>
            {isContact&&<div style={{fontSize:12,color:"#059669",marginTop:3,fontWeight:600}}>🤝 In your contacts</div>}
          </div>
          {!isSelf&&isContact&&(
            <button onClick={()=>{ nav("contacts"); }} style={{
              background:"#1e3a5f",color:"#fff",border:"none",borderRadius:8,
              padding:"9px 16px",fontSize:13,fontWeight:600,cursor:"pointer",
            }}>💬 Message</button>
          )}
        </div>
        {profile.bio&&<p style={{color:"#374151",fontSize:14,lineHeight:1.75,marginBottom:16}}>{profile.bio}</p>}
        {profile.skills?.length>0&&(
          <div>
            <div style={{fontSize:11,fontWeight:600,color:"#9ca3af",marginBottom:7,textTransform:"uppercase",letterSpacing:0.5}}>Skills</div>
            <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
              {profile.skills.map(s=><Badge key={s} label={s} color="#f3f4f6" textColor="#374151" small/>)}
            </div>
          </div>
        )}
      </div>
      <SectionHeader title={`Ideas by ${profile.name.split(" ")[0]}`} count={ideas.length}/>
      {ideas.length===0?<EmptyState icon="💡" text="No ideas posted yet."/>:(
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          {ideas.map(idea=>(
            <div key={idea.id} onClick={()=>nav("idea",{ideaId:idea.id})} style={{
              background:"#fff",border:"1px solid #e5e7eb",borderRadius:10,padding:"14px 18px",
              display:"flex",justifyContent:"space-between",alignItems:"center",cursor:"pointer",
              transition:"all 0.18s",
            }}
              onMouseEnter={e=>e.currentTarget.style.boxShadow="0 4px 14px rgba(0,0,0,0.07)"}
              onMouseLeave={e=>e.currentTarget.style.boxShadow="none"}
            >
              <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,color:"#111827",fontSize:14}}>{idea.title}</div>
              <Badge label={idea.category} color="#f0f9ff" textColor="#0369a1" small/>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
