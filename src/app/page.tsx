"use client";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  Lamp, Pill, Send, Check, Heart, Trash2,
  Mic, Sun, Moon, Volume2, Cpu, CalendarHeart, X, ShieldAlert, Play
} from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);
const BACKEND = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";

export default function Dashboard() {
  const [dark, setDark] = useState(false);
  const [ledOn, setLedOn] = useState(false);
  const [status, setStatus] = useState("READY");
  const [chats, setChats] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [meds, setMeds] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [volume, setVolume] = useState(35);
  const [wifiSsid, setWifiSsid] = useState('');
  const [wifiPass, setWifiPass] = useState('');
  const [serverIp, setServerIp] = useState('Auto');
  const [wifiMsg, setWifiMsg] = useState('');
  const [overlay, setOverlay] = useState<"none" | "arch" | "schedule" | "scenarios" | "wifi">("none");
  const chatEndRef = useRef<HTMLDivElement>(null);

  const loadAll = async () => {
    try {
      const res = await fetch(BACKEND + "/api/history", { cache: "no-store" });
      const hist = await res.json();
      if (Array.isArray(hist.chats)) setChats(hist.chats);
      if (hist.server_ip) setServerIp(hist.server_ip);
    } catch (err) {
      console.error("History fetch error:", err);
    }
    try {
      const { data: dev } = await supabase.from("device_state").select("*").eq("id", 1).single();
      if (dev) { setLedOn(dev.led_on); setStatus(dev.status); }
    } catch {}
    try {
      const res = await fetch(BACKEND + "/api/history");
      const hist = await res.json();
      if (hist.chats) setChats(hist.chats);
    } catch {}    const { data: a } = await supabase.from("alerts").select("*").eq("resolved", false).order("created_at", { ascending: false });
    if (a) setAlerts(a);
    const { data: m } = await supabase.from("meds_log").select("*").order("confirmed_at", { ascending: false }).limit(10);
    if (m) setMeds(m);
  };

  useEffect(() => {
    loadAll();
    const timer = setInterval(loadAll, 2000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chats]);

  const sendMessage = async (textOverride?: string) => {
    const msg = textOverride || input;
    if (!msg.trim()) return;
    setSending(true);
    if (!textOverride) setInput("");
    await fetch(BACKEND + "/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: msg }),
    });
    setSending(false);
    loadAll();
  };

  const saveEspWifi = async () => {
    if (!wifiSsid.trim()) return;
    setWifiMsg("Sending to ESP32...");
    const res = await fetch(BACKEND + "/api/wifi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ssid: wifiSsid, password: wifiPass }),
    });
    const data = await res.json();
    setWifiMsg(data.ok ? data.message : data.error);
  };

  const updateVolume = async (val: number) => {
    setVolume(val);
    await fetch(BACKEND + "/api/volume", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ volume: val }),
    });
  };

  const toggleLed = async () => {
    const next = !ledOn;
    setLedOn(next);
    await sendMessage(next ? "Turn on the light" : "Turn off the light");
  };

  const resolveAlert = async (id: string) => {
    await supabase.from("alerts").update({ resolved: true }).eq("id", id);
    loadAll();
  };

  const clearChats = async () => {
    await fetch(BACKEND + "/api/history", { method: "DELETE" });
    setChats([]);
  };
  const surface = dark
    ? "liquid-glass-dark"
    : "liquid-glass-light";

  return (
    <div className={"relative flex h-screen w-screen flex-col overflow-hidden transition-colors duration-300 " + (dark ? "bg-[#070B14] text-neutral-100" : "bg-[#E6ECF8] text-neutral-900")}>
      {/* Refractive Liquid Light Pools Behind Glass */}
      <div className={"animate-float-slow pointer-events-none fixed -top-24 left-16 h-[430px] w-[430px] rounded-full blur-[95px] " + (dark ? "bg-blue-600/30" : "bg-sky-400/45")} />
      <div className={"animate-float-rev pointer-events-none fixed top-1/3 right-12 h-[400px] w-[400px] rounded-full blur-[95px] " + (dark ? "bg-indigo-500/25" : "bg-indigo-300/50")} />
      <div className={"animate-float-slow pointer-events-none fixed -bottom-24 left-1/3 h-[420px] w-[420px] rounded-full blur-[100px] " + (dark ? "bg-cyan-500/20" : "bg-teal-300/40")} />
      {/* Minimal SOS Alert Modal */}
      {alerts.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6 backdrop-blur-sm">
          <div className={"animate-modal-zoom w-full max-w-md rounded-3xl border p-8 text-center shadow-2xl " + (dark ? "border-rose-500/40 bg-neutral-900 text-white" : "border-rose-200 bg-white text-neutral-900")}>
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-rose-500/15 text-rose-500">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-widest text-rose-500">Emergency Alert • Telegram Sent</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">{alerts[0].message}</h2>
            <button onClick={() => resolveAlert(alerts[0].id)} className="mt-6 w-full rounded-full bg-rose-600 py-3.5 text-sm font-semibold text-white transition hover:bg-rose-500">
              Acknowledge &amp; Resolve
            </button>
          </div>
        </div>
      )}

      {overlay === "wifi" && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-6 backdrop-blur-sm" onClick={() => setOverlay("none")}>
          <div className={"animate-modal-zoom w-full max-w-md rounded-3xl border p-7 shadow-xl " + surface} onClick={(e) => e.stopPropagation()}>
            <div className={"mb-5 flex items-center justify-between border-b pb-4 " + (dark ? "border-neutral-800" : "border-neutral-200")}>
              <div>
                <h2 className="text-xl font-semibold">ESP32 Wi-Fi &amp; Auto-IP</h2>
                <p className="text-xs opacity-60">Laptop Server IP Auto-Detected: <b>{serverIp}</b></p>
              </div>
              <button onClick={() => setOverlay("none")} className="rounded-full p-1.5 opacity-60 hover:opacity-100"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-3">
              <input value={wifiSsid} onChange={(e) => setWifiSsid(e.target.value)} placeholder="New 2.4 GHz Wi-Fi Name (SSID)" className={"w-full rounded-2xl border px-4 py-3 text-sm focus:outline-none " + (dark ? "border-neutral-700 bg-neutral-900" : "border-neutral-300 bg-white")} />
              <input type="password" value={wifiPass} onChange={(e) => setWifiPass(e.target.value)} placeholder="Wi-Fi Password" className={"w-full rounded-2xl border px-4 py-3 text-sm focus:outline-none " + (dark ? "border-neutral-700 bg-neutral-900" : "border-neutral-300 bg-white")} />
              <button onClick={saveEspWifi} className="w-full rounded-full bg-blue-600 py-3 text-sm font-semibold text-white transition hover:bg-blue-500">
                Push Wi-Fi to ESP32 &amp; Reboot
              </button>
              {wifiMsg && <p className="text-center text-xs font-medium text-blue-500">{wifiMsg}</p>}
            </div>
          </div>
        </div>
      )}

      {/* Minimal Overlays (Scenarios, Care Plan, Blueprint) */}
      {overlay !== "none" && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-6 backdrop-blur-sm" onClick={() => setOverlay("none")}>
          <div className={"animate-modal-zoom w-full max-w-xl rounded-3xl border p-7 shadow-xl " + surface} onClick={(e) => e.stopPropagation()}>
            <div className={"mb-5 flex items-center justify-between border-b pb-4 " + (dark ? "border-neutral-800" : "border-neutral-100")}>
              <h2 className="text-xl font-semibold tracking-tight">
                {overlay === "scenarios" ? "Demo Scenarios" : overlay === "arch" ? "System Architecture" : "Medication Schedule"}
              </h2>
              <button onClick={() => setOverlay("none")} className="rounded-full p-1.5 opacity-60 hover:opacity-100"><X className="h-5 w-5" /></button>
            </div>

            {overlay === "scenarios" && (
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { tag: "EN • Multi-Tool", title: "Morning Meds + Light", prompt: "Good morning! I took my morning blood pressure medicine, please turn on the light." },
                  { tag: "मराठी • Care", title: "Marathi Companion", prompt: "मला थोडं एकटं वाटतंय, माझ्याशी थोडा वेळ प्रेमळपणे बोलशील का?" },
                  { tag: "हिंदी • Room", title: "Hindi Bedtime Off", prompt: "अब मुझे नींद आ रही है, कृपया कमरे की लाइट बंद कर दो।" },
                  { tag: "SOS • Alert", title: "Dizziness Emergency", prompt: "I am feeling very dizzy and weak, please alert my family right now!" }
                ].map((sc) => (
                  <button key={sc.title} onClick={() => { sendMessage(sc.prompt); setOverlay("none"); }} className={"rounded-2xl border p-4 text-left transition hover:border-blue-500 " + (dark ? "border-neutral-800 bg-neutral-950/60" : "border-neutral-200 bg-neutral-50")}>
                    <span className="text-xs font-medium text-blue-500">{sc.tag}</span>
                    <p className="mt-1 text-base font-semibold">{sc.title}</p>
                  </button>
                ))}
              </div>
            )}

            {overlay === "arch" && (
              <div className="grid gap-4 text-sm sm:grid-cols-2">
                <div className={"space-y-2 rounded-2xl border p-4 " + (dark ? "border-neutral-800 bg-neutral-950/60" : "border-neutral-200 bg-neutral-50")}>
                  <p className="text-xs font-semibold uppercase tracking-wider opacity-50">ESP32 Hardware</p>
                  <p>OLED: <b>SDA D4 • SCL D15</b></p>
                  <p>Mic: <b>SD 32 • SCK 26 • WS 25</b></p>
                  <p>Speaker: <b>LRC 27 • BCLK 14 • DIN 33</b></p>
                  <p>Controls: <b>PTT GPIO 0 • LED GPIO 2</b></p>
                </div>
                <div className={"space-y-2 rounded-2xl border p-4 " + (dark ? "border-neutral-800 bg-neutral-950/60" : "border-neutral-200 bg-neutral-50")}>
                  <p className="text-xs font-semibold uppercase tracking-wider opacity-50">AI Pipeline</p>
                  <p>STT: <b>Groq Whisper Large v3</b></p>
                  <p>LLM: <b>Gemini 3.5 Flash-Lite</b></p>
                  <p>TTS: <b>Ava / Aarohi / Swara</b></p>
                  <p>Alerts: <b>Supabase + Telegram</b></p>
                </div>
              </div>
            )}

            {overlay === "schedule" && (
              <div className="space-y-2.5">
                {[
                  { time: "08:30 AM", name: "Morning Blood Pressure Dose", msg: "I took my morning medicine" },
                  { time: "01:30 PM", name: "Afternoon Vitamin D3", msg: "I took my afternoon vitamin medicine" },
                  { time: "08:30 PM", name: "Night Wellness Tablet", msg: "I took my night medicine" }
                ].map((m) => (
                  <div key={m.time} className={"flex items-center justify-between rounded-2xl border p-4 " + (dark ? "border-neutral-800 bg-neutral-950/60" : "border-neutral-200 bg-neutral-50")}>
                    <div><span className="text-xs font-medium opacity-50">{m.time}</span><p className="text-base font-semibold">{m.name}</p></div>
                    <button onClick={() => { sendMessage(m.msg); setOverlay("none"); }} className="rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white">Log</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Minimal Layout */}
      <div className="relative z-10 mx-auto flex h-full w-full max-w-[1440px] flex-col gap-5 px-8 py-5">
        <header className="flex shrink-0 items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={"liquid-pill flex h-10 w-10 items-center justify-center rounded-full border " + surface}>
              <Heart className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">Jinie Care</h1>
              <p className="text-xs opacity-50">AI Elderly Companion</p>
            </div>
          </div>

          <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
            <button onClick={() => setOverlay("schedule")} className="opacity-65 transition hover:opacity-100">Care Plan ({meds.length})</button>
            <button onClick={() => setOverlay("scenarios")} className="opacity-65 transition hover:opacity-100">Scenarios</button>
            <button onClick={() => setOverlay("arch")} className="opacity-65 transition hover:opacity-100">Blueprint</button><button onClick={() => setOverlay("wifi")} className="opacity-65 transition hover:opacity-100">Wi-Fi ({serverIp})</button>
          </nav>

          <div className="flex items-center gap-3">
            <button onClick={() => setDark(!dark)} className={"flex h-10 w-10 items-center justify-center rounded-full border transition " + surface} aria-label="Toggle Theme">
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <div className={"flex items-center gap-2 liquid-pill rounded-full border px-4 py-2 text-xs font-semibold " + surface}>
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>ESP32 • {status}</span>
            </div>
          </div>
        </header>
        {/* Minimal Two-Column Grid */}
        <div className="grid min-h-0 flex-1 gap-5 lg:grid-cols-12">
          <div className="flex min-h-0 flex-col gap-5 lg:col-span-5">
            {/* Voice Companion Card */}
            <div className={"flex flex-col justify-between rounded-3xl border p-6 " + surface}>
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white">
                  <Mic className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold tracking-tight">Voice Companion</h2>
                  <p className="text-sm opacity-55">Hold BOOT on device • EN / हिं / मर</p>
                </div>
              </div>
              <div className={"mt-4 flex items-center gap-3 rounded-2xl border px-4 py-2.5 " + (dark ? "border-white/10 bg-white/5" : "border-white/70 bg-white/60")}>
                <Volume2 className="h-4 w-4 shrink-0 text-blue-500" />
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={volume}
                  onChange={(e) => updateVolume(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer accent-blue-600"
                />
                <span className="w-10 text-right text-xs font-bold opacity-75">{volume}%</span>
              </div>
              <div className="mt-4 flex gap-3">
                <button onClick={() => setOverlay("schedule")} className={"flex-1 rounded-full border py-3 text-sm font-semibold transition " + (dark ? "border-neutral-700 hover:bg-neutral-800" : "border-neutral-300 hover:bg-neutral-100")}>
                  Log Medicine
                </button>
                <button onClick={() => sendMessage("I feel dizzy, help me")} className="flex-1 rounded-full bg-rose-600 py-3 text-sm font-semibold text-white transition hover:bg-rose-500">
                  SOS Alert
                </button>
              </div>
            </div>

            {/* Room Lamp Toggle Card */}
            <div onClick={toggleLed} className={"flex shrink-0 cursor-pointer items-center justify-between rounded-3xl border px-6 py-5 transition " + surface}>
              <div className="flex items-center gap-4">
                <div className={"flex h-12 w-12 items-center justify-center rounded-2xl transition " + (ledOn ? "bg-amber-500/15 text-amber-500" : "bg-neutral-500/10 opacity-50")}>
                  <Lamp className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-medium opacity-50">Room Lamp</p>
                  <h3 className="text-lg font-semibold">{ledOn ? "On" : "Off"}</h3>
                </div>
              </div>
              <span className={"rounded-full px-4 py-2 text-xs font-semibold " + (ledOn ? "bg-amber-500 text-neutral-950" : (dark ? "bg-neutral-800 text-neutral-200" : "bg-neutral-100 text-neutral-800"))}>
                {ledOn ? "Turn Off" : "Turn On"}
              </span>
            </div>

            {/* Medication Log Card */}
            <div className={"flex min-h-0 flex-1 flex-col rounded-3xl border p-6 " + surface}>
              <div className="mb-3 flex shrink-0 items-center justify-between">
                <h3 className="flex items-center gap-2 text-lg font-semibold">
                  <Pill className="h-5 w-5 opacity-60" /> Medications
                </h3>
                <span className="text-xs font-semibold opacity-50">{meds.length} logged</span>
              </div>
              <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
                {meds.length === 0 ? (
                  <p className="text-sm opacity-45">No doses logged yet today.</p>
                ) : (
                  meds.map((m) => (
                    <div key={m.id} className={"flex items-center justify-between rounded-2xl border px-4 py-3 text-sm " + (dark ? "border-neutral-800 bg-neutral-950/50" : "border-neutral-100 bg-neutral-50")}>
                      <span className="flex items-center gap-2.5 font-medium">
                        <Check className="h-4 w-4 text-emerald-500" /> {m.med_name}
                      </span>
                      <span className="text-xs opacity-45">{new Date(m.confirmed_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
          {/* Right Column: Clean Conversation Stream */}
          <div className={"flex min-h-0 flex-col rounded-3xl border p-6 lg:col-span-7 " + surface}>
            <div className={"mb-4 flex shrink-0 items-center justify-between border-b pb-4 " + (dark ? "border-neutral-800" : "border-neutral-100")}>
              <h2 className="text-lg font-semibold">Conversation</h2>
              <button onClick={clearChats} className="flex items-center gap-1.5 text-xs font-medium opacity-50 transition hover:text-rose-500 hover:opacity-100">
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            </div>

            <div className="mb-4 min-h-0 flex-1 space-y-3 overflow-y-auto pr-2">
              {chats.length === 0 && (
                <div className="flex h-full flex-col items-center justify-center text-center opacity-40">
                  <p className="text-base font-medium">No messages yet</p>
                  <p className="mt-1 text-sm">Speak into the ESP32 or type below.</p>
                </div>
              )}
              {chats.map((c) => (
                <div
                  key={c.id}
                  className={
                    "animate-msg-pop max-w-[80%] rounded-2xl px-5 py-3.5 " +
                    (c.role === "user"
                      ? "ml-auto bg-blue-600 text-white"
                      : (dark ? "bg-neutral-800 text-neutral-100" : "bg-neutral-100 text-neutral-900"))
                  }
                >
                  <p className="text-base leading-relaxed">{c.content}</p>
                  <p className={"mt-1 text-[11px] " + (c.role === "user" ? "text-blue-200" : "opacity-45")}>
                    {c.source === "esp32" ? "Voice" : "Web"} • {new Date(c.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            <div className={"flex shrink-0 items-center gap-2 rounded-full border p-1.5 pl-5 " + (dark ? "border-neutral-800 bg-neutral-950" : "border-neutral-200 bg-neutral-50")}>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                placeholder="Write a message..."
                className="w-full bg-transparent text-base focus:outline-none"
              />
              <button
                onClick={() => sendMessage()}
                disabled={sending}
                className="flex items-center gap-1.5 rounded-full bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50"
              >
                <Send className="h-4 w-4" /> Send
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}