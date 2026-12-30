(() => {
  const $ = (id) => document.getElementById(id);
  const messages = $("messages");
  const input = $("messageInput");
  const status = $("listenStatus");
  const micButton = $("micButton");
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;

  function addMessage(who, text) {
    const item = document.createElement("div");
    item.className = "message " + (who === "YOU" ? "user" : "assistant");
    const label = document.createElement("span");
    label.className = "speaker";
    label.textContent = who;
    const body = document.createElement("p");
    body.textContent = text;
    item.append(label, body);
    messages.appendChild(item);
    messages.scrollTop = messages.scrollHeight;
  }

  function speak(text) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1;
    utterance.pitch = 0.9;
    window.speechSynthesis.speak(utterance);
  }

  function localReply(text) {
    const q = text.toLowerCase();
    if (/\b(hello|hi|hey)\b/.test(q)) return "Hello. JARVIS is online. How may I assist you?";
    if (q.includes("your name")) return "I am JARVIS, your personal assistant.";
    if (q.includes("time")) return "The current time is " + new Date().toLocaleTimeString();
    if (q.includes("date") || q.includes("today")) return "Today is " + new Date().toLocaleDateString(undefined, {weekday:"long", year:"numeric", month:"long", day:"numeric"});
    if (q.includes("open youtube")) { window.open("https://www.youtube.com", "_blank", "noopener"); return "Opening YouTube in a new tab."; }
    if (q.includes("open google")) { window.open("https://www.google.com", "_blank", "noopener"); return "Opening Google in a new tab."; }
    if (q.includes("status")) return "The interface is online. Voice features depend on browser support. The AI connection is optional and must be configured on the server.";
    if (q.includes("help") || q.includes("what can you do")) return "I can chat, speak replies, listen to voice commands where supported, tell you the time and date, and open Google or YouTube. Add a server AI key to enable AI-generated answers.";
    if (q.includes("stop speaking")) { window.speechSynthesis?.cancel(); return "Voice output stopped."; }
    return null;
  }

  async function askAI(text) {
    try {
      const response = await fetch("https://jarvi-ai-backend.hmy38702.workers.dev", {
        method: "POST",
        headers: {"Content-Type":"application/json"},
        body: JSON.stringify({message:text})
      });
      const data = await response.json();
      if (response.ok && data.reply) return data.reply;
      if (response.status === 503) return null;
      return data.error || "The AI service could not answer. Please try again.";
    } catch (_) {
      return null;
    }
  }

  async function send(text) {
    const clean = (text || "").trim();
    if (!clean) return;
    addMessage("YOU", clean);
    status.textContent = "JARVIS is thinking…";
    let answer;

if (clean.toLowerCase().startsWith("remember that ")) {
  try {
    await saveMemory(clean.substring(14));
    answer = "I have saved that information in my memory.";
  } catch (error) {
    answer = "I couldn't save that memory: " + error.message;
  }
} else {
  const basic = localReply(clean);
  answer = basic || await askAI(clean) || "I cannot answer right now.";
}

  $("chatForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const text = input.value;
    input.value = "";
    send(text);
  });

  document.querySelectorAll("[data-command]").forEach((button) => {
    button.addEventListener("click", () => send(button.dataset.command));
  });

  $("clearButton").addEventListener("click", () => {
    messages.replaceChildren();
    addMessage("JARVIS", "Conversation cleared. I am ready.");
  });

  $("speechState").textContent = ("speechSynthesis" in window) ? "AVAILABLE" : "UNAVAILABLE";
  $("recognitionState").textContent = Recognition ? "AVAILABLE" : "NOT SUPPORTED";
  $("aiState").textContent = "OPTIONAL SERVER KEY";

  if (Recognition) {
    recognition = new Recognition();
    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onstart = () => { status.textContent = "Listening…"; micButton.disabled = true; };
    recognition.onresult = (event) => send(event.results[0][0].transcript);
    recognition.onerror = () => { status.textContent = "Microphone error. Check browser permission and try again."; };
    recognition.onend = () => { micButton.disabled = false; if (status.textContent === "Listening…") status.textContent = "JARVIS is standing by."; };
    micButton.addEventListener("click", () => {
      try { recognition.start(); } catch (_) { status.textContent = "Please wait a moment and try again."; }
    });
  } else {
    micButton.disabled = true;
    micButton.title = "Voice recognition is not supported by this browser.";
    micButton.addEventListener("click", () => { status.textContent = "Voice recognition is not supported in this browser. Try a supported browser."; });
  }
})();
