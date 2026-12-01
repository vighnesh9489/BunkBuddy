/**
 * Bunk Buddy - DOM & Event Handling Layer
 *
 * Consumes pure calculation helpers from window.BunkBuddyCalc (js/calculator.js).
 */

(function () {
  "use strict";

  const { calculateAttendance, calculateOverallSubjects } = window.BunkBuddyCalc;

  const STORAGE_KEY = "bunk_buddy_subjects_v1";

  const SAMPLE_SUBJECTS = [
    { id: "sample-1", name: "Data Structures", total: 36, attended: 31 },
    { id: "sample-2", name: "Operating Systems", total: 40, attended: 30 },
    { id: "sample-3", name: "Database Systems", total: 32, attended: 20 },
    { id: "sample-4", name: "Computer Networks", total: 28, attended: 24 },
  ];

  // Quick Calculator DOM references
  const calcForm = document.getElementById("calculator-form");
  const totalInput = document.getElementById("total-classes");
  const attendedInput = document.getElementById("attended-classes");
  const clearCalcBtn = document.getElementById("clear-calc-btn");
  const presetButtons = document.querySelectorAll(".chip-btn[data-total]");

  const resultPanel = document.getElementById("calc-result");
  const resultBadge = document.getElementById("result-badge");
  const resultFraction = document.getElementById("result-fraction");
  const resultPercentage = document.getElementById("result-percentage");
  const resultProgressFill = document.getElementById("result-progress-fill");
  const resultHeadline = document.getElementById("result-headline");
  const resultSubtext = document.getElementById("result-subtext");
  const whatIfRow = document.getElementById("what-if-row");
  const nextAttendPct = document.getElementById("next-attend-pct");
  const nextBunkPct = document.getElementById("next-bunk-pct");

  // Multi-Subject Tracker DOM references
  const subjectForm = document.getElementById("subject-form");
  const subjectNameInput = document.getElementById("subject-name");
  const subjectTotalInput = document.getElementById("subject-total");
  const subjectAttendedInput = document.getElementById("subject-attended");
  const subjectError = document.getElementById("subject-error");
  const subjectsList = document.getElementById("subjects-list");
  const subjectsEmpty = document.getElementById("subjects-empty");
  const loadSampleBtn = document.getElementById("load-sample-btn");
  const clearSubjectsBtn = document.getElementById("clear-subjects-btn");

  const overallSummary = document.getElementById("overall-summary");
  const overallPercentage = document.getElementById("overall-percentage");
  const overallFraction = document.getElementById("overall-fraction");
  const overallRisk = document.getElementById("overall-risk");
  const overallAdvice = document.getElementById("overall-advice");

  let subjects = loadSubjects();

  function pluralizeClasses(count) {
    return count === 1 ? "class" : "classes";
  }

  /**
   * Reads an <input type="number"> safely, catching browser-level badInput
   * (e.g. typing "e" or invalid characters where input.value becomes "").
   */
  function readNumericInputValue(inputEl) {
    if (inputEl.validity && inputEl.validity.badInput) {
      return "invalid";
    }
    return inputEl.value;
  }

  function renderQuickCalculator() {
    const rawTotal = readNumericInputValue(totalInput);
    const rawAttended = readNumericInputValue(attendedInput);
    const result = calculateAttendance(rawTotal, rawAttended);

    resultPanel.classList.remove("status-safe", "status-borderline", "status-danger", "status-invalid");

    if (!result.valid) {
      resultPanel.classList.add("status-invalid");
      const totalNum = Number(rawTotal);
      const attendedNum = Number(rawAttended);
      const totalInvalid =
        rawTotal === "" ||
        rawTotal === "invalid" ||
        !/^-?\d+$/.test(String(rawTotal).trim()) ||
        totalNum <= 0;
      const attendedInvalid =
        rawAttended === "" ||
        rawAttended === "invalid" ||
        !/^-?\d+$/.test(String(rawAttended).trim()) ||
        attendedNum < 0 ||
        (result.error && result.error.includes("more than total"));

      totalInput.classList.toggle("input-invalid", totalInvalid);
      attendedInput.classList.toggle("input-invalid", attendedInvalid);

      resultBadge.textContent = "Invalid Input";
      resultFraction.textContent = "—";
      resultPercentage.textContent = "—";
      resultProgressFill.style.width = "0%";
      resultHeadline.textContent = result.error;
      resultSubtext.textContent =
        "Enter whole numbers with attended classes less than or equal to total classes.";
      whatIfRow.hidden = true;
      return;
    }

    totalInput.classList.remove("input-invalid");
    attendedInput.classList.remove("input-invalid");
    whatIfRow.hidden = false;

    resultPanel.classList.add(`status-${result.status}`);
    resultFraction.textContent = `${result.attended} / ${result.total} classes`;
    resultPercentage.textContent = result.formattedPercentage;
    resultProgressFill.style.width = `${Math.min(100, Math.max(0, result.percentage))}%`;

    if (result.status === "safe") {
      resultBadge.textContent = "Safe Zone";
      resultHeadline.innerHTML = `You can safely bunk <strong>${result.safeToBunk} ${pluralizeClasses(
        result.safeToBunk
      )}</strong>.`;
      resultSubtext.textContent = `Even after skipping ${result.safeToBunk} ${pluralizeClasses(
        result.safeToBunk
      )}, your attendance stays at or above 75%.`;
    } else if (result.status === "borderline") {
      resultBadge.textContent = result.percentage === 75 ? "Right on 75%" : "No Bunk Buffer";
      resultHeadline.innerHTML = `You can safely bunk <strong>0 classes</strong>.`;
      resultSubtext.textContent =
        result.percentage === 75
          ? "You are right on the 75% line. Skipping the next class will drop you below 75%."
          : "You are above 75%, but skipping the next class will drop you below 75%.";
    } else {
      resultBadge.textContent = "Below 75%";
      resultHeadline.innerHTML = `Attend <strong>${result.mustAttend} ${pluralizeClasses(
        result.mustAttend
      )}</strong> in a row to reach 75%.`;
      resultSubtext.textContent = `Attending ${result.mustAttend} consecutive ${pluralizeClasses(
        result.mustAttend
      )} brings you to ${result.attended + result.mustAttend} / ${
        result.total + result.mustAttend
      }.`;
    }

    const nextAttend = calculateAttendance(result.total + 1, result.attended + 1);
    const nextBunk = calculateAttendance(result.total + 1, result.attended);
    nextAttendPct.textContent = nextAttend.formattedPercentage;
    nextBunkPct.textContent = nextBunk.formattedPercentage;
  }

  function loadSubjects() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveSubjects() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(subjects));
    } catch {
      // Ignore storage quota errors in private browsing modes
    }
  }

  function formatSubjectAdvice(result) {
    if (result.status === "safe") {
      return `Safe to bunk ${result.safeToBunk} ${pluralizeClasses(result.safeToBunk)}`;
    }
    if (result.status === "borderline") {
      return "0 classes to bunk — don't miss the next one";
    }
    return `Attend ${result.mustAttend} ${pluralizeClasses(result.mustAttend)} in a row for 75%`;
  }

  function renderSubjects() {
    subjectsList.innerHTML = "";
    const hasSubjects = subjects.length > 0;
    subjectsEmpty.hidden = hasSubjects;
    overallSummary.hidden = !hasSubjects;

    if (!hasSubjects) {
      return;
    }

    const overall = calculateOverallSubjects(subjects);
    if (overall.summary) {
      overallPercentage.textContent = overall.summary.formattedPercentage;
      overallFraction.textContent = `${overall.totalAttended} / ${overall.totalClasses}`;
      overallRisk.textContent = String(overall.atRiskCount);
      overallAdvice.textContent = formatSubjectAdvice(overall.summary);
    }

    const fragment = document.createDocumentFragment();

    for (const subject of subjects) {
      const result = calculateAttendance(subject.total, subject.attended);
      if (!result.valid) continue;

      const card = document.createElement("article");
      card.className = `subject-item status-${result.status}`;
      card.dataset.id = subject.id;

      const top = document.createElement("div");
      top.className = "subject-item-top";

      const info = document.createElement("div");
      const title = document.createElement("h3");
      title.className = "subject-title";
      title.textContent = subject.name;

      const meta = document.createElement("p");
      meta.className = "subject-meta";
      meta.textContent = `${result.attended} / ${result.total} classes`;

      info.append(title, meta);

      const right = document.createElement("div");
      right.className = "subject-right";

      const pct = document.createElement("span");
      pct.className = "subject-pct";
      pct.textContent = result.formattedPercentage;

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "icon-delete";
      deleteBtn.dataset.action = "delete";
      deleteBtn.setAttribute("aria-label", `Remove ${subject.name}`);
      deleteBtn.title = "Remove subject";
      deleteBtn.textContent = "✕";

      right.append(pct, deleteBtn);
      top.append(info, right);

      const track = document.createElement("div");
      track.className = "mini-track";
      track.setAttribute("aria-hidden", "true");

      const fill = document.createElement("div");
      fill.className = "mini-fill";
      fill.style.width = `${Math.min(100, Math.max(0, result.percentage))}%`;

      const marker = document.createElement("div");
      marker.className = "mini-marker";

      track.append(fill, marker);

      const advice = document.createElement("p");
      advice.className = "subject-advice";
      advice.textContent = formatSubjectAdvice(result);

      const controls = document.createElement("div");
      controls.className = "subject-controls";

      const attendBtn = document.createElement("button");
      attendBtn.type = "button";
      attendBtn.className = "tap-btn tap-btn-attend";
      attendBtn.dataset.action = "attend";
      attendBtn.textContent = "+1 Attended";

      const missBtn = document.createElement("button");
      missBtn.type = "button";
      missBtn.className = "tap-btn tap-btn-miss";
      missBtn.dataset.action = "miss";
      missBtn.textContent = "+1 Missed";

      controls.append(attendBtn, missBtn);
      card.append(top, track, advice, controls);
      fragment.appendChild(card);
    }

    subjectsList.appendChild(fragment);
  }

  function showSubjectError(message) {
    if (!message) {
      subjectError.hidden = true;
      subjectError.textContent = "";
      return;
    }
    subjectError.hidden = false;
    subjectError.textContent = message;
  }

  // Event Listeners: Quick Calculator
  calcForm.addEventListener("submit", function (event) {
    event.preventDefault();
    renderQuickCalculator();
  });

  totalInput.addEventListener("input", renderQuickCalculator);
  attendedInput.addEventListener("input", renderQuickCalculator);

  for (const btn of presetButtons) {
    btn.addEventListener("click", function () {
      totalInput.value = btn.dataset.total;
      attendedInput.value = btn.dataset.attended;
      renderQuickCalculator();
    });
  }

  clearCalcBtn.addEventListener("click", function () {
    totalInput.value = "";
    attendedInput.value = "";
    renderQuickCalculator();
    totalInput.focus();
  });

  // Event Listeners: Subject Tracker
  subjectForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const name = subjectNameInput.value.trim();
    if (!name) {
      showSubjectError("Please enter a subject name.");
      subjectNameInput.focus();
      return;
    }

    const rawTotal = readNumericInputValue(subjectTotalInput);
    const rawAttended = readNumericInputValue(subjectAttendedInput);
    const check = calculateAttendance(rawTotal, rawAttended);

    if (!check.valid) {
      showSubjectError(check.error);
      return;
    }

    showSubjectError("");
    subjects.unshift({
      id: `subj-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      total: check.total,
      attended: check.attended,
    });

    saveSubjects();
    renderSubjects();

    subjectNameInput.value = "";
    subjectTotalInput.value = "";
    subjectAttendedInput.value = "";
    subjectNameInput.focus();
  });

  subjectsList.addEventListener("click", function (event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const card = button.closest(".subject-item");
    if (!card) return;

    const id = card.dataset.id;
    const action = button.dataset.action;

    if (action === "delete") {
      subjects = subjects.filter((s) => s.id !== id);
    } else if (action === "attend") {
      subjects = subjects.map((s) =>
        s.id === id ? { ...s, total: s.total + 1, attended: s.attended + 1 } : s
      );
    } else if (action === "miss") {
      subjects = subjects.map((s) => (s.id === id ? { ...s, total: s.total + 1 } : s));
    }

    saveSubjects();
    renderSubjects();
  });

  loadSampleBtn.addEventListener("click", function () {
    showSubjectError("");
    subjects = SAMPLE_SUBJECTS.map((s) => ({ ...s }));
    saveSubjects();
    renderSubjects();
  });

  clearSubjectsBtn.addEventListener("click", function () {
    showSubjectError("");
    subjects = [];
    saveSubjects();
    renderSubjects();
  });

  // Initial render
  renderQuickCalculator();
  renderSubjects();
})();
