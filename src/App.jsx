import { useState, useEffect, useRef, useCallback } from "react";

const STORAGE_KEY = "ds_chat_app";
const DEFAULT_SETTINGS = { apiKey: "", bubbleStyle: "default", model: "deepseek-chat" };

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function newChat() {
  return { id: generateId(), name: "新对话", systemPrompt: "", memory: "", messages: [], createdAt: Date.now() };
}

function loadData() {
  try { const r = localStorage.getItem(STORAGE_KEY); return r ? JSON.parse(r) : null; } catch { return null; }
}
function saveData(d) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(d)); } catch {}
}

function groupByTime(chats) {
  const now = Date.now();
  const day = 86400000;
  const groups = { "今天": [], "昨天": [], "7天内": [], "30天内": [], "更早": {} };
  chats.forEach(c => {
    const diff = now - c.createdAt;
    if (diff < day) groups["今天"].push(c);
    else if (diff < 2 * day) groups["昨天"].push(c);
    else if (diff < 7 * day) groups["7天内"].push(c);
    else if (diff < 30 * day) groups["30天内"].push(c);
    else {
      const d = new Date(c.createdAt);
      const label = `${d.getFullYear()} 年 ${d.getMonth() + 1} 月`;
      if (!groups["更早"][label]) groups["更早"][label] = [];
      groups["更早"][label].push(c);
    }
  });
  const result = [];
  ["今天", "昨天", "7天内", "30天内"].forEach(k => {
    if (groups[k].length > 0) result.push({ label: k, chats: groups[k] });
  });
  Object.entries(groups["更早"]).sort((a, b) => b[0].localeCompare(a[0])).forEach(([label, chats]) => {
    result.push({ label, chats });
  });
  return result;
}

// Icons
const MenuIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>;
const PlusIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>;
const SendIcon = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>;
const CloseIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;
const CopyIcon = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>;
const ThumbUpIcon = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14 9V5a3 3 0 00-3-3l-4 9v11h11.28a2 2 0 002-1.7l1.38-9a2 2 0 00-2-2.3H14z"/><path d="M7 22H4a2 2 0 01-2-2v-7a2 2 0 012-2h3"/></svg>;
const ThumbDownIcon = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M10 15v4a3 3 0 003 3l4-9V2H5.72a2 2 0 00-2 1.7l-1.38 9a2 2 0 002 2.3H10z"/><path d="M17 2h2.67A2.31 2.31 0 0122 4v7a2.31 2.31 0 01-2.33 2H17"/></svg>;
const RefreshIcon = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 11-2.12-9.36L23 10"/></svg>;
const ShareIcon = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>;
const SettingsIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>;
const TrashIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>;
const ExportIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>;
const BrainIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/><path d="M12 6v6l4 2"/></svg>;
const SearchWebIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/></svg>;

export default function App() {
  const stored = loadData();
  const [settings, setSettings] = useState(stored?.settings || DEFAULT_SETTINGS);
  const [chats, setChats] = useState(stored?.chats || [newChat()]);
  const [activeChatId, setActiveChatId] = useState(stored?.activeChatId || (stored?.chats?.[0]?.id || chats[0].id));
  const [showSidebar, setShowSidebar] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showChatSettings, setShowChatSettings] = useState(false);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [useReasoner, setUseReasoner] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const messagesEndRef = useRef(null);
  const abortRef = useRef(null);

  const activeChat = chats.find(c => c.id === activeChatId) || chats[0];

  useEffect(() => { saveData({ settings, chats, activeChatId }); }, [settings, chats, activeChatId]);
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [activeChat?.messages]);

  const autoNameChat = useCallback(async (chatId, userMsg, assistantMsg) => {
    if (!settings.apiKey) return;
    try {
      const res = await fetch("https://api.deepseek.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${settings.apiKey}` },
        body: JSON.stringify({ model: "deepseek-chat", max_tokens: 30, messages: [
          { role: "system", content: "根据以下对话，给对话起一个简短标题（4-8个字），只输出标题文本。" },
          { role: "user", content: `用户: ${userMsg.slice(0, 200)}\n助手: ${assistantMsg.slice(0, 200)}` },
        ] }),
      });
      const data = await res.json();
      const name = data.choices?.[0]?.message?.content?.trim();
      if (name) setChats(prev => prev.map(c => c.id === chatId && c.name === "新对话" ? { ...c, name } : c));
    } catch {}
  }, [settings.apiKey]);

  const summarizeMemory = useCallback(async (chatId) => {
    const chat = chats.find(c => c.id === chatId);
    if (!chat || !settings.apiKey || chat.messages.length < 6) return;
    const recent = chat.messages.slice(-20).map(m => `${m.role === "user" ? "用户" : "助手"}: ${m.content}`).join("\n");
    try {
      const res = await fetch("https://api.deepseek.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${settings.apiKey}` },
        body: JSON.stringify({ model: "deepseek-chat", max_tokens: 500, messages: [
          { role: "system", content: "你是记忆总结助手。提取对话中的关键信息生成简洁记忆摘要，包括用户的重要事实、偏好、约定。已有记忆请保留并更新。每条一行。" },
          { role: "user", content: `已有记忆:\n${chat.memory || "（无）"}\n\n最近对话:\n${recent}` },
        ] }),
      });
      const data = await res.json();
      const mem = data.choices?.[0]?.message?.content?.trim();
      if (mem) setChats(prev => prev.map(c => c.id === chatId ? { ...c, memory: mem } : c));
    } catch {}
  }, [chats, settings.apiKey]);

  const sendMessage = async () => {
    if (!input.trim() || isStreaming) return;
    if (!settings.apiKey) { setShowSettings(true); return; }

    const userMsg = { role: "user", content: input.trim(), ts: Date.now() };
    const userText = input.trim();
    const model = useReasoner ? "deepseek-reasoner" : (settings.model || "deepseek-chat");
    setInput("");

    const updatedMessages = [...activeChat.messages, userMsg];
    setChats(prev => prev.map(c => c.id === activeChatId ? { ...c, messages: updatedMessages } : c));
    setIsStreaming(true);

    const systemParts = [];
    if (activeChat.systemPrompt) systemParts.push(activeChat.systemPrompt);
    if (activeChat.memory) systemParts.push(`【记忆】\n${activeChat.memory}`);
    const systemMsg = systemParts.length > 0 ? [{ role: "system", content: systemParts.join("\n\n") }] : [];
    const history = updatedMessages.map(m => ({ role: m.role, content: m.content }));

    const abortController = new AbortController();
    abortRef.current = abortController;

    let assistantContent = "";
    const assistantMsg = { role: "assistant", content: "", ts: Date.now() };
    setChats(prev => prev.map(c => c.id === activeChatId ? { ...c, messages: [...updatedMessages, assistantMsg] } : c));

    try {
      const res = await fetch("https://api.deepseek.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${settings.apiKey}` },
        body: JSON.stringify({ model, stream: true, messages: [...systemMsg, ...history] }),
        signal: abortController.signal,
      });

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          if (!line.startsWith("data: ") || line === "data: [DONE]") continue;
          try {
            const json = JSON.parse(line.slice(6));
            const delta = json.choices?.[0]?.delta?.content;
            if (delta) {
              assistantContent += delta;
              const content = assistantContent;
              setChats(prev => prev.map(c => {
                if (c.id !== activeChatId) return c;
                const msgs = [...c.messages];
                msgs[msgs.length - 1] = { ...msgs[msgs.length - 1], content };
                return { ...c, messages: msgs };
              }));
            }
          } catch {}
        }
      }

      if (activeChat.messages.length === 0 && assistantContent) autoNameChat(activeChatId, userText, assistantContent);
      const total = updatedMessages.length + 1;
      if (total > 0 && total % 10 === 0) summarizeMemory(activeChatId);
    } catch (e) {
      if (e.name !== "AbortError") {
        const errContent = `⚠️ 请求失败: ${e.message}`;
        setChats(prev => prev.map(c => {
          if (c.id !== activeChatId) return c;
          const msgs = [...c.messages];
          msgs[msgs.length - 1] = { ...msgs[msgs.length - 1], content: errContent };
          return { ...c, messages: msgs };
        }));
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  const regenerate = async (msgIndex) => {
    if (isStreaming || !settings.apiKey) return;
    const msgsUpTo = activeChat.messages.slice(0, msgIndex);
    const lastUser = [...msgsUpTo].reverse().find(m => m.role === "user");
    if (!lastUser) return;

    setChats(prev => prev.map(c => c.id === activeChatId ? { ...c, messages: [...msgsUpTo, { role: "assistant", content: "", ts: Date.now() }] } : c));
    setIsStreaming(true);

    const systemParts = [];
    if (activeChat.systemPrompt) systemParts.push(activeChat.systemPrompt);
    if (activeChat.memory) systemParts.push(`【记忆】\n${activeChat.memory}`);
    const systemMsg = systemParts.length > 0 ? [{ role: "system", content: systemParts.join("\n\n") }] : [];
    const history = msgsUpTo.map(m => ({ role: m.role, content: m.content }));

    const abortController = new AbortController();
    abortRef.current = abortController;
    let assistantContent = "";

    try {
      const model = useReasoner ? "deepseek-reasoner" : (settings.model || "deepseek-chat");
      const res = await fetch("https://api.deepseek.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${settings.apiKey}` },
        body: JSON.stringify({ model, stream: true, messages: [...systemMsg, ...history] }),
        signal: abortController.signal,
      });
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          if (!line.startsWith("data: ") || line === "data: [DONE]") continue;
          try {
            const json = JSON.parse(line.slice(6));
            const delta = json.choices?.[0]?.delta?.content;
            if (delta) {
              assistantContent += delta;
              const content = assistantContent;
              setChats(prev => prev.map(c => {
                if (c.id !== activeChatId) return c;
                const msgs = [...c.messages];
                msgs[msgs.length - 1] = { ...msgs[msgs.length - 1], content };
                return { ...c, messages: msgs };
              }));
            }
          } catch {}
        }
      }
    } catch (e) {
      if (e.name !== "AbortError") {
        setChats(prev => prev.map(c => {
          if (c.id !== activeChatId) return c;
          const msgs = [...c.messages];
          msgs[msgs.length - 1] = { ...msgs[msgs.length - 1], content: `⚠️ 请求失败: ${e.message}` };
          return { ...c, messages: msgs };
        }));
      }
    } finally { setIsStreaming(false); abortRef.current = null; }
  };

  const stopStreaming = () => { abortRef.current?.abort(); };
  const createChat = () => { const c = newChat(); setChats(prev => [c, ...prev]); setActiveChatId(c.id); setShowSidebar(false); };
  const deleteChat = (id) => {
    if (chats.length === 1) { const c = newChat(); setChats([c]); setActiveChatId(c.id); }
    else { const r = chats.filter(c => c.id !== id); setChats(r); if (activeChatId === id) setActiveChatId(r[0].id); }
  };
  const exportChat = (chat) => {
    const d = JSON.stringify({ name: chat.name, systemPrompt: chat.systemPrompt, memory: chat.memory, messages: chat.messages, exportedAt: new Date().toISOString() }, null, 2);
    const b = new Blob([d], { type: "application/json" }); const u = URL.createObjectURL(b);
    const a = document.createElement("a"); a.href = u; a.download = `${chat.name}_${new Date().toLocaleDateString("zh-CN")}.json`; a.click(); URL.revokeObjectURL(u);
  };
  const exportAllChats = () => {
    const d = JSON.stringify({ chats, exportedAt: new Date().toISOString() }, null, 2);
    const b = new Blob([d], { type: "application/json" }); const u = URL.createObjectURL(b);
    const a = document.createElement("a"); a.href = u; a.download = `全部对话_${new Date().toLocaleDateString("zh-CN")}.json`; a.click(); URL.revokeObjectURL(u);
  };
  const copyText = (text, idx) => {
    navigator.clipboard.writeText(text).then(() => { setCopiedIdx(idx); setTimeout(() => setCopiedIdx(null), 1500); }).catch(() => {});
  };

  const isWechat = settings.bubbleStyle === "wechat";
  const accent = "#4b7bec";

  return (
    <div style={{ height: "100vh", width: "100vw", display: "flex", flexDirection: "column", background: isWechat ? "#ededed" : "#ffffff", fontFamily: '-apple-system, "PingFang SC", "Helvetica Neue", Arial, sans-serif', color: "#1a1a1a", overflow: "hidden" }}>

      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", background: isWechat ? "#ededed" : "#fff", borderBottom: "1px solid #f0f0f0", flexShrink: 0, zIndex: 10 }}>
        <button onClick={() => setShowSidebar(true)} style={{ background: "none", border: "none", cursor: "pointer", color: "#333", padding: 4 }}><MenuIcon /></button>
        <div style={{ flex: 1, textAlign: "center", overflow: "hidden" }}>
          <div style={{ fontSize: 16, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{activeChat.name}</div>
          {activeChat.systemPrompt && <div style={{ fontSize: 11, color: "#999", marginTop: 1 }}>已设定角色</div>}
        </div>
        <button onClick={() => setShowChatSettings(true)} style={{ background: "none", border: "none", cursor: "pointer", color: "#333", padding: 4 }}><SettingsIcon /></button>
      </div>

      {/* Messages Area */}
      <div style={{ flex: 1, overflowY: "auto", padding: "16px", WebkitOverflowScrolling: "touch" }}>
        {activeChat.messages.length === 0 && (
          <div style={{ textAlign: "center", color: "#bbb", marginTop: 80, fontSize: 14, lineHeight: 2 }}>
            <div style={{ fontSize: 36, marginBottom: 16 }}>🤖</div>
            <div style={{ fontWeight: 500, color: "#666", fontSize: 16 }}>你好，有什么可以帮你的吗？</div>
            <div style={{ fontSize: 13, marginTop: 4 }}>无论是闲聊、解答问题还是需要建议，我都在这儿呢。</div>
          </div>
        )}

        {activeChat.messages.map((msg, i) => {
          if (msg.role === "user") {
            // User message
            if (isWechat) {
              return (
                <div key={i} style={{ display: "flex", justifyContent: "flex-end", marginBottom: 16, alignItems: "flex-start" }}>
                  <div style={{ maxWidth: "70%", padding: "10px 14px", borderRadius: "12px 4px 12px 12px", background: "#95ec69", color: "#1a1a1a", fontSize: 15, lineHeight: 1.6, wordBreak: "break-word", whiteSpace: "pre-wrap" }}>{msg.content}</div>
                  <div style={{ width: 36, height: 36, borderRadius: 4, background: "#4a90d9", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 13, fontWeight: 700, marginLeft: 8, flexShrink: 0 }}>我</div>
                </div>
              );
            }
            return (
              <div key={i} style={{ display: "flex", justifyContent: "flex-end", marginBottom: 16 }}>
                <div style={{ maxWidth: "80%", padding: "10px 16px", borderRadius: 18, background: accent, color: "#fff", fontSize: 15, lineHeight: 1.6, wordBreak: "break-word", whiteSpace: "pre-wrap" }}>{msg.content}</div>
              </div>
            );
          }

          // Assistant message
          if (isWechat) {
            return (
              <div key={i} style={{ display: "flex", justifyContent: "flex-start", marginBottom: 16, alignItems: "flex-start" }}>
                <div style={{ width: 36, height: 36, borderRadius: 4, background: "#07c160", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 11, fontWeight: 700, marginRight: 8, flexShrink: 0 }}>AI</div>
                <div style={{ maxWidth: "70%", padding: "10px 14px", borderRadius: "4px 12px 12px 12px", background: "#fff", color: "#1a1a1a", fontSize: 15, lineHeight: 1.6, wordBreak: "break-word", whiteSpace: "pre-wrap" }}>
                  {msg.content || (isStreaming && i === activeChat.messages.length - 1 ? <span style={{ color: "#999" }}>思考中...</span> : "")}
                </div>
              </div>
            );
          }

          // Default DeepSeek style: no bubble for AI
          return (
            <div key={i} style={{ marginBottom: 20, paddingRight: 40 }}>
              <div style={{ fontSize: 15, lineHeight: 1.8, color: "#1a1a1a", wordBreak: "break-word", whiteSpace: "pre-wrap" }}>
                {msg.content || (isStreaming && i === activeChat.messages.length - 1 ? <span style={{ color: "#999" }}>思考中...</span> : "")}
              </div>
              {/* Action buttons under AI message */}
              {msg.content && !(isStreaming && i === activeChat.messages.length - 1) && (
                <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                  {[
                    { icon: <CopyIcon />, label: copiedIdx === i ? "已复制" : "复制", action: () => copyText(msg.content, i) },
                    { icon: <ThumbUpIcon />, label: "", action: () => {} },
                    { icon: <ThumbDownIcon />, label: "", action: () => {} },
                    { icon: <ShareIcon />, label: "", action: () => exportChat(activeChat) },
                    { icon: <RefreshIcon />, label: "", action: () => regenerate(i) },
                  ].map((btn, bi) => (
                    <button key={bi} onClick={btn.action} style={{ background: "none", border: "none", cursor: "pointer", color: "#999", padding: "4px 6px", display: "flex", alignItems: "center", gap: 3, fontSize: 12, borderRadius: 4 }}>
                      {btn.icon}{btn.label && <span>{btn.label}</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div style={{ padding: "8px 12px 20px", background: isWechat ? "#f6f6f6" : "#fff", borderTop: "1px solid #f0f0f0", flexShrink: 0 }}>
        {/* Feature toggles */}
        {!isWechat && (
          <div style={{ display: "flex", gap: 8, marginBottom: 8, paddingLeft: 2 }}>
            <button
              onClick={() => setUseReasoner(r => !r)}
              style={{
                display: "flex", alignItems: "center", gap: 5, padding: "5px 12px", borderRadius: 16, fontSize: 13, cursor: "pointer", border: "none",
                background: useReasoner ? "#eef3ff" : "#f5f5f5", color: useReasoner ? accent : "#666", fontWeight: useReasoner ? 600 : 400,
                transition: "all 0.2s",
              }}
            ><BrainIcon /> 深度思考</button>
          </div>
        )}
        <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); sendMessage(); } }}
            placeholder="发消息..."
            rows={1}
            style={{
              flex: 1, padding: "10px 14px", borderRadius: isWechat ? 6 : 20, border: "1px solid #e8e8e8",
              background: "#fff", fontSize: 15, resize: "none", outline: "none", fontFamily: "inherit",
              maxHeight: 120, lineHeight: 1.5,
            }}
            onInput={e => { e.target.style.height = "auto"; e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px"; }}
          />
          {isStreaming ? (
            <button onClick={stopStreaming} style={{ width: 40, height: 40, borderRadius: isWechat ? 6 : 20, background: "#ff4444", border: "none", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>
            </button>
          ) : (
            <button onClick={sendMessage} disabled={!input.trim()} style={{ width: 40, height: 40, borderRadius: isWechat ? 6 : 20, background: input.trim() ? accent : "#e8e8e8", border: "none", color: "#fff", cursor: input.trim() ? "pointer" : "default", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "background 0.2s" }}>
              <SendIcon />
            </button>
          )}
        </div>
      </div>

      {/* Sidebar */}
      {showSidebar && (
        <div style={{ position: "fixed", inset: 0, zIndex: 100, display: "flex" }}>
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.3)" }} onClick={() => setShowSidebar(false)} />
          <div style={{ position: "relative", width: "80%", maxWidth: 320, background: "#fff", height: "100%", display: "flex", flexDirection: "column", boxShadow: "2px 0 16px rgba(0,0,0,0.08)" }}>
            {/* Search */}
            <div style={{ padding: "16px 12px 8px" }}>
              <div style={{ background: "#f5f5f5", borderRadius: 10, padding: "8px 12px", display: "flex", alignItems: "center", gap: 8, color: "#999", fontSize: 14 }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                搜索对话内容...
              </div>
            </div>

            {/* Chat list grouped by time */}
            <div style={{ flex: 1, overflowY: "auto", padding: "0 8px" }}>
              {groupByTime(chats).map(group => (
                <div key={group.label}>
                  <div style={{ fontSize: 12, color: accent, fontWeight: 600, padding: "12px 8px 4px" }}>{group.label}</div>
                  {group.chats.map(c => (
                    <div key={c.id} onClick={() => { setActiveChatId(c.id); setShowSidebar(false); }}
                      style={{
                        padding: "11px 10px", borderRadius: 10, cursor: "pointer", marginBottom: 2,
                        background: c.id === activeChatId ? "#eef3ff" : "transparent",
                        display: "flex", justifyContent: "space-between", alignItems: "center",
                      }}>
                      <span style={{ fontSize: 14, fontWeight: c.id === activeChatId ? 600 : 400, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1, color: c.id === activeChatId ? accent : "#333" }}>{c.name}</span>
                      <div style={{ display: "flex", gap: 2, flexShrink: 0 }} onClick={e => e.stopPropagation()}>
                        <button onClick={() => exportChat(c)} style={{ background: "none", border: "none", cursor: "pointer", color: "#ccc", padding: 4 }}><ExportIcon /></button>
                        <button onClick={() => deleteChat(c.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "#faa", padding: 4 }}><TrashIcon /></button>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            {/* Sidebar footer */}
            <div style={{ padding: 12, borderTop: "1px solid #f0f0f0", display: "flex", flexDirection: "column", gap: 6 }}>
              <button onClick={createChat} style={{ width: "100%", padding: "10px", borderRadius: 10, border: "none", background: accent, color: "#fff", cursor: "pointer", fontSize: 14, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}><PlusIcon /> 新建对话</button>
              <div style={{ display: "flex", gap: 6 }}>
                <button onClick={exportAllChats} style={{ flex: 1, padding: "8px", borderRadius: 8, border: "1px solid #e8e8e8", background: "#fff", cursor: "pointer", fontSize: 12, display: "flex", alignItems: "center", justifyContent: "center", gap: 4 }}><ExportIcon /> 导出全部</button>
                <button onClick={() => { setShowSidebar(false); setShowSettings(true); }} style={{ flex: 1, padding: "8px", borderRadius: 8, border: "1px solid #e8e8e8", background: "#fff", cursor: "pointer", fontSize: 12, display: "flex", alignItems: "center", justifyContent: "center", gap: 4 }}><SettingsIcon /> 设置</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Global Settings */}
      {showSettings && (
        <div style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.4)" }} onClick={() => setShowSettings(false)} />
          <div style={{ position: "relative", background: "#fff", borderRadius: "20px 20px 0 0", padding: "20px 20px 32px", width: "100%", maxWidth: 500, maxHeight: "80vh", overflowY: "auto" }}>
            <div style={{ width: 36, height: 4, borderRadius: 2, background: "#ddd", margin: "0 auto 16px" }} />
            <h3 style={{ margin: "0 0 20px", fontSize: 18, fontWeight: 700 }}>设置</h3>

            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#888", marginBottom: 6 }}>API Key</div>
              <input type="password" value={settings.apiKey} onChange={e => setSettings(s => ({ ...s, apiKey: e.target.value }))} placeholder="sk-..."
                style={{ width: "100%", padding: "12px", borderRadius: 10, border: "1px solid #e8e8e8", fontSize: 14, boxSizing: "border-box", background: "#f9f9f9" }} />
            </div>

            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#888", marginBottom: 6 }}>默认模型</div>
              <select value={settings.model} onChange={e => setSettings(s => ({ ...s, model: e.target.value }))}
                style={{ width: "100%", padding: "12px", borderRadius: 10, border: "1px solid #e8e8e8", fontSize: 14, boxSizing: "border-box", background: "#f9f9f9" }}>
                <option value="deepseek-chat">deepseek-chat（快速模式）</option>
                <option value="deepseek-reasoner">deepseek-reasoner（深度思考）</option>
              </select>
            </div>

            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#888", marginBottom: 8 }}>聊天风格</div>
              <div style={{ display: "flex", gap: 8 }}>
                {[["default", "DeepSeek 原版"], ["wechat", "微信风格"]].map(([v, l]) => (
                  <button key={v} onClick={() => setSettings(s => ({ ...s, bubbleStyle: v }))}
                    style={{
                      flex: 1, padding: "12px", borderRadius: 12, cursor: "pointer", fontSize: 14, fontWeight: 500,
                      border: `2px solid ${settings.bubbleStyle === v ? accent : "#e8e8e8"}`,
                      background: settings.bubbleStyle === v ? "#eef3ff" : "#fff",
                      color: settings.bubbleStyle === v ? accent : "#666",
                    }}>{l}</button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Chat Settings */}
      {showChatSettings && (
        <div style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.4)" }} onClick={() => setShowChatSettings(false)} />
          <div style={{ position: "relative", background: "#fff", borderRadius: "20px 20px 0 0", padding: "20px 20px 32px", width: "100%", maxWidth: 500, maxHeight: "85vh", overflowY: "auto" }}>
            <div style={{ width: 36, height: 4, borderRadius: 2, background: "#ddd", margin: "0 auto 16px" }} />
            <h3 style={{ margin: "0 0 20px", fontSize: 18, fontWeight: 700 }}>对话设定</h3>

            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#888", marginBottom: 6 }}>对话名称</div>
              <input value={activeChat.name} onChange={e => setChats(prev => prev.map(c => c.id === activeChatId ? { ...c, name: e.target.value } : c))}
                style={{ width: "100%", padding: "12px", borderRadius: 10, border: "1px solid #e8e8e8", fontSize: 14, boxSizing: "border-box", background: "#f9f9f9" }} />
            </div>

            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#888", marginBottom: 6 }}>角色设定 / System Prompt</div>
              <textarea value={activeChat.systemPrompt} onChange={e => setChats(prev => prev.map(c => c.id === activeChatId ? { ...c, systemPrompt: e.target.value } : c))}
                placeholder={"在这里写角色人设，AI会始终按照设定回复。\n\n例如：你是一个温柔的猫娘，名字叫小雪..."} rows={5}
                style={{ width: "100%", padding: "12px", borderRadius: 10, border: "1px solid #e8e8e8", fontSize: 14, boxSizing: "border-box", resize: "vertical", fontFamily: "inherit", lineHeight: 1.6, background: "#f9f9f9" }} />
            </div>

            <div style={{ marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "#888", marginBottom: 6 }}>
                🧠 记忆 <span style={{ fontWeight: 400, fontSize: 11 }}>每10轮自动总结 · 可手动编辑</span>
              </div>
              <textarea value={activeChat.memory} onChange={e => setChats(prev => prev.map(c => c.id === activeChatId ? { ...c, memory: e.target.value } : c))}
                placeholder="AI会在这里积累关键信息，你也可以手动编辑。" rows={4}
                style={{ width: "100%", padding: "12px", borderRadius: 10, border: "1px solid #e8e8e8", fontSize: 14, boxSizing: "border-box", resize: "vertical", fontFamily: "inherit", lineHeight: 1.6, background: "#f9f9f9" }} />
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <button onClick={() => summarizeMemory(activeChatId)} disabled={activeChat.messages.length < 6}
                  style={{ flex: 1, padding: "10px", borderRadius: 10, cursor: activeChat.messages.length < 6 ? "default" : "pointer", fontSize: 13, border: "1px solid #e8e8e8", background: "#fff", opacity: activeChat.messages.length < 6 ? 0.4 : 1 }}>🧠 立即总结</button>
                <button onClick={() => setChats(prev => prev.map(c => c.id === activeChatId ? { ...c, memory: "" } : c))}
                  style={{ padding: "10px 18px", borderRadius: 10, cursor: "pointer", fontSize: 13, border: "1px solid #ffcccc", background: "#fff5f5", color: "#cc0000" }}>清空</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
