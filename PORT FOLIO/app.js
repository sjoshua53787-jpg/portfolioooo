(() => {
  "use strict";

  /* ------------------------------------------------------------------------
     1. IST LIVE CLOCK, EDITION THEME SWITCHER & PRINT DOSSIER
     ------------------------------------------------------------------------ */
  const clockEl = document.getElementById("ist-clock");
  const updateClock = () => {
    if (!clockEl) return;
    const now = new Date();
    const formatted = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(now);
    clockEl.textContent = `IST ${formatted}`;
  };
  updateClock();
  setInterval(updateClock, 1000);

  const root = document.documentElement;
  const editionBtns = document.querySelectorAll("[data-set-edition]");
  const applyEdition = (edition) => {
    root.setAttribute("data-edition", edition);
    editionBtns.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.setEdition === edition);
    });
    try {
      localStorage.setItem("sj_portfolio_edition", edition);
    } catch {
      /* ignore storage errors in restricted contexts */
    }
  };

  try {
    const savedEdition = localStorage.getItem("sj_portfolio_edition");
    if (savedEdition) applyEdition(savedEdition);
  } catch {
    /* ignore */
  }

  editionBtns.forEach((btn) => {
    btn.addEventListener("click", () => applyEdition(btn.dataset.setEdition));
  });

  const printBtn = document.getElementById("print-dossier-btn");
  if (printBtn) {
    printBtn.addEventListener("click", () => window.print());
  }

  /* ------------------------------------------------------------------------
     2. LAB 01 — RESQNOW KINEMATIC CRASH & DISPATCH SIMULATOR
     ------------------------------------------------------------------------ */
  const gforceSlider = document.getElementById("gforce-slider");
  const gforceValue = document.getElementById("gforce-value");
  const resqStatus = document.getElementById("resq-status-badge");
  const resqLog = document.getElementById("resq-log");
  const nodeUser = document.getElementById("node-user");
  const nodeAmb = document.getElementById("node-amb");
  const nodeEr = document.getElementById("node-er");
  const triggerCrashBtn = document.getElementById("trigger-crash-btn");
  const resetCrashBtn = document.getElementById("reset-crash-btn");

  let dispatchTimers = [];
  let isDispatched = false;

  const clearDispatchTimers = () => {
    dispatchTimers.forEach((id) => clearTimeout(id));
    dispatchTimers = [];
  };

  const appendResqLog = (msg) => {
    if (!resqLog) return;
    const line = document.createElement("div");
    line.textContent = `> ${msg}`;
    resqLog.appendChild(line);
    resqLog.scrollTop = resqLog.scrollHeight;
  };

  const setNodeState = (node, stateText, mode = "") => {
    if (!node) return;
    node.classList.remove("is-active", "is-alert");
    if (mode) node.classList.add(mode);
    const stateEl = node.querySelector(".resq-node__state");
    if (stateEl) stateEl.textContent = stateText;
  };

  const runDispatchPipeline = (gVal) => {
    if (isDispatched) return;
    isDispatched = true;
    clearDispatchTimers();

    if (resqStatus) {
      resqStatus.textContent = "CRASH DETECTED";
      resqStatus.classList.add("lab-status--alert");
    }

    setNodeState(nodeUser, `Impact ${gVal.toFixed(1)}G logged`, "is-alert");
    appendResqLog(`[ALERT] Kinematic crash rule triggered (${gVal.toFixed(1)} G >= 3.5 G)`);
    appendResqLog("[MYSQL] Incident payload persisted to emergency_events");

    dispatchTimers.push(
      setTimeout(() => {
        setNodeState(nodeAmb, "Unit #04 En Route", "is-active");
        appendResqLog("[SOCKET.IO] Event emitted -> ambulance_operator_room");
      }, 450)
    );

    dispatchTimers.push(
      setTimeout(() => {
        setNodeState(nodeEr, "Trauma Bay Prepared", "is-active");
        appendResqLog("[SOCKET.IO] ER dashboard synced -> hospital_er_room");
        if (resqStatus) resqStatus.textContent = "COORDINATED";
      }, 950)
    );
  };

  const resetDispatch = () => {
    clearDispatchTimers();
    isDispatched = false;
    if (gforceSlider) gforceSlider.value = "1.2";
    if (gforceValue) gforceValue.textContent = "1.2 G";
    if (resqStatus) {
      resqStatus.textContent = "STANDBY";
      resqStatus.classList.remove("lab-status--alert");
    }
    setNodeState(nodeUser, "Monitoring sensors");
    setNodeState(nodeAmb, "Idle on standby");
    setNodeState(nodeEr, "Awaiting triage");
    if (resqLog) {
      resqLog.innerHTML =
        "<div>&gt; [SYSTEM] Socket.IO channels open: user, ambulance, hospital_er</div>" +
        "<div>&gt; [RULE] Kinematic crash threshold armed at 3.5 G</div>";
    }
  };

  if (gforceSlider) {
    gforceSlider.addEventListener("input", () => {
      const val = parseFloat(gforceSlider.value);
      if (gforceValue) gforceValue.textContent = `${val.toFixed(1)} G`;
      if (val >= 3.5 && !isDispatched) {
        runDispatchPipeline(val);
      } else if (val < 3.5 && isDispatched) {
        resetDispatch();
        gforceSlider.value = val.toFixed(1);
        if (gforceValue) gforceValue.textContent = `${val.toFixed(1)} G`;
      }
    });
  }

  if (triggerCrashBtn) {
    triggerCrashBtn.addEventListener("click", () => {
      if (gforceSlider) gforceSlider.value = "5.8";
      if (gforceValue) gforceValue.textContent = "5.8 G";
      isDispatched = false;
      runDispatchPipeline(5.8);
    });
  }

  if (resetCrashBtn) {
    resetCrashBtn.addEventListener("click", resetDispatch);
  }

  /* ------------------------------------------------------------------------
     3. LAB 02 — 21-POINT MEDIAPIPE HAND LANDMARK TRACKER + WEB SPEECH
     ------------------------------------------------------------------------ */
  const canvas = document.getElementById("hand-canvas");
  const ctx = canvas ? canvas.getContext("2d") : null;
  const wordOverlay = document.getElementById("sign-detected-word");
  const gestureBtns = document.querySelectorAll(".gesture-btn");
  const speakBtn = document.getElementById("speak-gesture-btn");
  const speechStatus = document.getElementById("speech-status");

  // MediaPipe 21-landmark topology connections
  const HAND_CONNECTIONS = [
    [0, 1], [1, 2], [2, 3], [3, 4],
    [0, 5], [5, 6], [6, 7], [7, 8],
    [5, 9], [9, 10], [10, 11], [11, 12],
    [9, 13], [13, 14], [14, 15], [15, 16],
    [13, 17], [17, 18], [18, 19], [19, 20],
    [0, 17],
  ];

  // Normalized (0..1) 21-point presets for recognizable sign postures
  const GESTURE_POSES = {
    HELLO: [
      [0.50, 0.85], [0.40, 0.78], [0.32, 0.68], [0.26, 0.57], [0.21, 0.48],
      [0.42, 0.56], [0.39, 0.42], [0.37, 0.30], [0.36, 0.20],
      [0.49, 0.54], [0.49, 0.37], [0.49, 0.24], [0.49, 0.14],
      [0.56, 0.56], [0.58, 0.40], [0.59, 0.28], [0.60, 0.18],
      [0.62, 0.61], [0.67, 0.49], [0.71, 0.39], [0.74, 0.30],
    ],
    YES: [
      [0.50, 0.84], [0.40, 0.76], [0.34, 0.66], [0.39, 0.57], [0.46, 0.56],
      [0.42, 0.55], [0.42, 0.48], [0.44, 0.56], [0.44, 0.63],
      [0.49, 0.53], [0.50, 0.47], [0.51, 0.56], [0.50, 0.64],
      [0.56, 0.55], [0.57, 0.49], [0.57, 0.58], [0.56, 0.65],
      [0.62, 0.60], [0.63, 0.54], [0.62, 0.61], [0.61, 0.67],
    ],
    PEACE: [
      [0.50, 0.85], [0.41, 0.76], [0.36, 0.65], [0.44, 0.58], [0.51, 0.58],
      [0.43, 0.56], [0.40, 0.40], [0.38, 0.27], [0.36, 0.16],
      [0.50, 0.54], [0.53, 0.38], [0.55, 0.25], [0.57, 0.14],
      [0.57, 0.57], [0.58, 0.51], [0.57, 0.60], [0.56, 0.66],
      [0.63, 0.61], [0.64, 0.55], [0.63, 0.63], [0.61, 0.69],
    ],
    HELP: [
      [0.50, 0.85], [0.38, 0.72], [0.31, 0.58], [0.28, 0.43], [0.27, 0.29],
      [0.44, 0.55], [0.45, 0.49], [0.46, 0.58], [0.46, 0.65],
      [0.51, 0.54], [0.52, 0.48], [0.52, 0.58], [0.51, 0.66],
      [0.57, 0.56], [0.58, 0.50], [0.58, 0.59], [0.57, 0.66],
      [0.63, 0.61], [0.64, 0.56], [0.63, 0.63], [0.62, 0.68],
    ],
    OK: [
      [0.50, 0.85], [0.40, 0.76], [0.35, 0.64], [0.38, 0.53], [0.43, 0.47],
      [0.43, 0.56], [0.40, 0.46], [0.41, 0.42], [0.44, 0.46],
      [0.50, 0.54], [0.52, 0.38], [0.53, 0.25], [0.54, 0.15],
      [0.57, 0.56], [0.61, 0.41], [0.64, 0.29], [0.66, 0.19],
      [0.63, 0.61], [0.68, 0.49], [0.72, 0.39], [0.75, 0.30],
    ],
  };

  let activeGesture = "HELLO";
  let currentPts = GESTURE_POSES.HELLO.map((p) => [...p]);
  let targetPts = GESTURE_POSES.HELLO.map((p) => [...p]);

  gestureBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeGesture = btn.dataset.gesture;
      targetPts = GESTURE_POSES[activeGesture].map((p) => [...p]);
      gestureBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      if (wordOverlay) wordOverlay.textContent = `WORD: ${activeGesture}`;
    });
  });

  if (speakBtn) {
    speakBtn.addEventListener("click", () => {
      if (!("speechSynthesis" in window)) {
        if (speechStatus) speechStatus.textContent = "Speech API unavailable in this browser";
        return;
      }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(activeGesture.toLowerCase());
      utter.rate = 0.95;
      utter.onstart = () => {
        if (speechStatus) speechStatus.textContent = `Speaking: "${activeGesture}"`;
      };
      utter.onend = () => {
        if (speechStatus) speechStatus.textContent = "Web Speech Output Ready";
      };
      window.speechSynthesis.speak(utter);
    });
  }

  const drawHandFrame = (ts) => {
    if (!ctx || !canvas) return;
    const w = canvas.width;
    const h = canvas.height;
    const t = ts * 0.0022;

    // Smoothly interpolate landmarks toward target pose
    for (let i = 0; i < 21; i++) {
      currentPts[i][0] += (targetPts[i][0] - currentPts[i][0]) * 0.14;
      currentPts[i][1] += (targetPts[i][1] - currentPts[i][1]) * 0.14;
    }

    // Background grid (OpenCV feed look)
    ctx.fillStyle = "#0d121c";
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 26) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 26) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Compute animated screen coordinates + bounding box
    let minX = w, minY = h, maxX = 0, maxY = 0;
    const screenPts = currentPts.map(([nx, ny], idx) => {
      const swayX = Math.sin(t + idx * 0.15) * 2.2;
      const swayY = Math.cos(t * 1.1 + idx * 0.12) * 2.2;
      const sx = nx * w + swayX;
      const sy = ny * h + swayY;
      minX = Math.min(minX, sx);
      minY = Math.min(minY, sy);
      maxX = Math.max(maxX, sx);
      maxY = Math.max(maxY, sy);
      return [sx, sy];
    });

    // Bounding box
    ctx.strokeStyle = "#f5e627";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.strokeRect(minX - 18, minY - 18, maxX - minX + 36, maxY - minY + 36);
    ctx.setLineDash([]);

    // Bone connections
    ctx.strokeStyle = "#28e070";
    ctx.lineWidth = 2.6;
    HAND_CONNECTIONS.forEach(([a, b]) => {
      ctx.beginPath();
      ctx.moveTo(screenPts[a][0], screenPts[a][1]);
      ctx.lineTo(screenPts[b][0], screenPts[b][1]);
      ctx.stroke();
    });

    // Landmark points
    screenPts.forEach(([sx, sy], idx) => {
      ctx.beginPath();
      ctx.arc(sx, sy, idx === 0 ? 5.5 : 4, 0, Math.PI * 2);
      ctx.fillStyle = idx % 4 === 0 && idx > 0 ? "#ff3b1d" : "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#111111";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    requestAnimationFrame(drawHandFrame);
  };

  if (ctx) {
    requestAnimationFrame(drawHandFrame);
  }

  /* ------------------------------------------------------------------------
     4. LAB 03 — AI COLLEGE ADMISSION QUERY DESK
     ------------------------------------------------------------------------ */
  const admissionOutput = document.getElementById("admission-output");
  const admissionForm = document.getElementById("admission-form");
  const admissionInput = document.getElementById("admission-input");
  const promptChips = document.querySelectorAll(".prompt-chip");

  const ADMISSION_REPLIES = {
    eligibility:
      "B.E. Artificial Intelligence & Machine Learning Eligibility: Requires 10+2 / PUC with Physics, Mathematics, and Chemistry/CS (PCMC) with qualifying board aggregate and CET/COMEDK entrance counseling.",
    documents:
      "Document Checklist: 10th & 12th/PUC marks cards, Transfer Certificate (TC), Study/Conduct Certificate, Entrance Rank Card, ID Proof, and passport photos.",
    recommend:
      "Personalized Track Match: With a PCMC background and Python skills, top recommended streams are B.E. AI & ML, Computer Science & Engineering, and Data Science — paired with ML & Cloud lab electives.",
  };

  const renderAdmissionSlip = (title, text) => {
    if (!admissionOutput) return;
    admissionOutput.innerHTML = "";
    const head = document.createElement("div");
    head.className = "admission-slip__head";
    const s1 = document.createElement("span");
    s1.textContent = title;
    const s2 = document.createElement("span");
    s2.textContent = "PYTHON LOGIC ENGINE";
    head.append(s1, s2);

    const body = document.createElement("p");
    body.className = "admission-slip__body";
    body.textContent = text;

    admissionOutput.append(head, body);
  };

  promptChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const key = chip.dataset.query;
      renderAdmissionSlip(`QUERY // ${key.toUpperCase()}`, ADMISSION_REPLIES[key]);
    });
  });

  if (admissionForm) {
    admissionForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = (admissionInput?.value || "").trim().toLowerCase();
      if (!q) return;

      let reply =
        "Recommendation Engine: Based on your query, please review stream eligibility, submit PUC/12th scores for automated branch matching, or inquire about entrance counseling dates.";
      if (q.includes("eligib") || q.includes("marks") || q.includes("percent") || q.includes("ai")) {
        reply = ADMISSION_REPLIES.eligibility;
      } else if (q.includes("doc") || q.includes("cert") || q.includes("paper")) {
        reply = ADMISSION_REPLIES.documents;
      } else if (q.includes("track") || q.includes("branch") || q.includes("python") || q.includes("pcmc")) {
        reply = ADMISSION_REPLIES.recommend;
      }

      renderAdmissionSlip("CUSTOM QUERY RESOLVED", reply);
      if (admissionInput) admissionInput.value = "";
    });
  }

  /* ------------------------------------------------------------------------
     5. SECTION 03 — FILTERABLE TECHNICAL CONCORDANCE
     ------------------------------------------------------------------------ */
  const SKILLS = [
    { name: "Python", cat: "lang", level: "CORE", use: "Primary language for AI/ML, OpenCV & backends" },
    { name: "SQL", cat: "lang", level: "CORE", use: "Relational querying & schema design" },
    { name: "C++", cat: "lang", level: "CORE", use: "Algorithms, data structures & systems foundations" },
    { name: "Java", cat: "lang", level: "FAMILIAR", use: "Object-oriented programming coursework" },
    { name: "JavaScript", cat: "lang", level: "FAMILIAR", use: "Interactive frontends & Node.js services" },

    { name: "Machine Learning", cat: "ai", level: "CORE", use: "Supervised models & predictive pipelines" },
    { name: "Deep Learning", cat: "ai", level: "CORE", use: "Neural architectures & feature learning" },
    { name: "Computer Vision", cat: "ai", level: "CORE", use: "Real-time webcam processing & frame analysis" },
    { name: "Gesture Recognition", cat: "ai", level: "CORE", use: "Hand landmark mapping to text & speech" },
    { name: "TensorFlow", cat: "ai", level: "CORE", use: "Model training & inference workflows" },
    { name: "PyTorch", cat: "ai", level: "CORE", use: "Deep learning experimentation & tensors" },
    { name: "OpenCV", cat: "ai", level: "CORE", use: "Live video capture & vision preprocessing" },
    { name: "MediaPipe", cat: "ai", level: "CORE", use: "21-point hand landmark detection" },
    { name: "NumPy & Pandas", cat: "ai", level: "CORE", use: "Vectorized arrays & tabular data wrangling" },
    { name: "Generative AI & Data Science", cat: "ai", level: "CORE", use: "Certified workflows & analytical modeling" },

    { name: "HTML & CSS", cat: "web", level: "CORE", use: "Responsive UI interfaces across web builds" },
    { name: "React", cat: "web", level: "FAMILIAR", use: "Component UIs in projects & coursework" },
    { name: "Node.js & Express", cat: "web", level: "FAMILIAR", use: "ResQNow REST & event server backend" },
    { name: "Socket.IO", cat: "web", level: "FAMILIAR", use: "Real-time multi-role emergency dispatch" },

    { name: "MySQL", cat: "data", level: "CORE", use: "Persistent storage in ResQNow platform" },
    { name: "MongoDB", cat: "data", level: "CORE", use: "Document data modeling & NoSQL storage" },
    { name: "AWS (Amazon Web Services)", cat: "data", level: "CORE", use: "Cloud tooling & AWS Generative AI foundations" },
    { name: "Git & GitHub", cat: "data", level: "CORE", use: "Team version control & collaborative builds" },
    { name: "VS Code", cat: "data", level: "CORE", use: "Primary engineering IDE & debugging" },
  ];

  const skillGrid = document.getElementById("skill-grid");
  const filterTabs = document.querySelectorAll(".filter-tab");

  const renderSkills = (filter) => {
    if (!skillGrid) return;
    const list = filter === "all" ? SKILLS : SKILLS.filter((s) => s.cat === filter);
    skillGrid.innerHTML = "";
    list.forEach((skill) => {
      const card = document.createElement("article");
      card.className = "skill-card";

      const top = document.createElement("div");
      top.className = "skill-card__top";
      const catSpan = document.createElement("span");
      catSpan.textContent = skill.cat.toUpperCase();
      const lvlSpan = document.createElement("span");
      lvlSpan.className = `skill-level ${skill.level === "FAMILIAR" ? "skill-level--familiar" : ""}`;
      lvlSpan.textContent = skill.level;
      top.append(catSpan, lvlSpan);

      const name = document.createElement("div");
      name.className = "skill-card__name";
      name.textContent = skill.name;

      const use = document.createElement("div");
      use.className = "skill-card__use";
      use.textContent = skill.use;

      card.append(top, name, use);
      skillGrid.appendChild(card);
    });
  };

  renderSkills("all");
  filterTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      filterTabs.forEach((t) => t.classList.toggle("is-active", t === tab));
      renderSkills(tab.dataset.filter);
    });
  });

  /* ------------------------------------------------------------------------
     6. COPY-TO-CLIPBOARD & WIRE DISPATCH FORM
     ------------------------------------------------------------------------ */
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const value = btn.dataset.copy;
      const original = btn.textContent;
      try {
        await navigator.clipboard.writeText(value);
        btn.textContent = "COPIED!";
      } catch {
        btn.textContent = "SELECT";
      }
      setTimeout(() => {
        btn.textContent = original;
      }, 1500);
    });
  });

  const wireForm = document.getElementById("wire-form");
  const wireFeedback = document.getElementById("wire-feedback");
  if (wireForm) {
    wireForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const sender = document.getElementById("wire-sender")?.value.trim() || "";
      const role = document.getElementById("wire-role")?.value.trim() || "";
      const msg = document.getElementById("wire-msg")?.value.trim() || "";
      const subject = encodeURIComponent(`[Portfolio Dispatch] ${role} — ${sender}`);
      const body = encodeURIComponent(`Hi Samuel,\n\n${msg}\n\nBest,\n${sender}`);
      window.location.href = `mailto:samueljoshua53787@gmail.com?subject=${subject}&body=${body}`;
      if (wireFeedback) {
        wireFeedback.textContent = "Mail dispatch prepared for samueljoshua53787@gmail.com.";
      }
    });
  }
})();
