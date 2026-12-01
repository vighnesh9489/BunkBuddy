/**
 * Bunk Buddy - Core Attendance Math & Validation Module
 *
 * Pure functions with zero DOM dependencies so the exact same logic
 * runs in the browser and in Node.js unit tests.
 */

(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) {
    module.exports = factory();
  } else {
    root.BunkBuddyCalc = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const DEFAULT_TARGET_PERCENT = 75;

  /**
   * Parses and validates raw input values for total and attended classes.
   * Rejects empty values, non-numeric strings, decimals, negatives,
   * zero total classes, and attended > total.
   *
   * @param {string|number} rawTotal
   * @param {string|number} rawAttended
   * @returns {{ valid: boolean, error: string|null, total: number|null, attended: number|null }}
   */
  function validateAttendanceInputs(rawTotal, rawAttended) {
    const totalStr = rawTotal === null || rawTotal === undefined ? "" : String(rawTotal).trim();
    const attendedStr =
      rawAttended === null || rawAttended === undefined ? "" : String(rawAttended).trim();

    if (totalStr === "" || attendedStr === "") {
      return {
        valid: false,
        error: "Enter both total classes held and classes attended.",
        total: null,
        attended: null,
      };
    }

    // Strict whole-number check to reject inputs like "10.5", "1e2", or "12abc"
    if (!/^-?\d+$/.test(totalStr) || !/^-?\d+$/.test(attendedStr)) {
      return {
        valid: false,
        error: "Please enter valid whole numbers only.",
        total: null,
        attended: null,
      };
    }

    const total = Number(totalStr);
    const attended = Number(attendedStr);

    if (!Number.isSafeInteger(total) || !Number.isSafeInteger(attended)) {
      return {
        valid: false,
        error: "Entered numbers are too large.",
        total: null,
        attended: null,
      };
    }

    if (total < 0 || attended < 0) {
      return {
        valid: false,
        error: "Class counts cannot be negative.",
        total: null,
        attended: null,
      };
    }

    if (total === 0) {
      return {
        valid: false,
        error: "Total classes held must be at least 1.",
        total: null,
        attended: null,
      };
    }

    if (attended > total) {
      return {
        valid: false,
        error: "Classes attended cannot be more than total classes held.",
        total: null,
        attended: null,
      };
    }

    return {
      valid: true,
      error: null,
      total,
      attended,
    };
  }

  /**
   * Computes attendance percentage, status relative to target (default 75%),
   * safe bunk count, and consecutive classes needed to recover.
   *
   * Math uses exact integer arithmetic for the 75% (3/4) threshold to prevent
   * floating-point rounding bugs at boundary values such as 30/40.
   *
   * @param {string|number} rawTotal
   * @param {string|number} rawAttended
   * @param {number} [targetPercent=75]
   * @returns {{
   *   valid: boolean,
   *   error: string|null,
   *   total: number|null,
   *   attended: number|null,
   *   percentage: number|null,
   *   formattedPercentage: string|null,
   *   status: 'safe'|'borderline'|'danger'|'invalid',
   *   safeToBunk: number,
   *   mustAttend: number,
   *   targetPercent: number
   * }}
   */
  function calculateAttendance(rawTotal, rawAttended, targetPercent = DEFAULT_TARGET_PERCENT) {
    const validation = validateAttendanceInputs(rawTotal, rawAttended);

    if (!validation.valid) {
      return {
        valid: false,
        error: validation.error,
        total: null,
        attended: null,
        percentage: null,
        formattedPercentage: null,
        status: "invalid",
        safeToBunk: 0,
        mustAttend: 0,
        targetPercent,
      };
    }

    const { total, attended } = validation;
    const percentage = (attended / total) * 100;
    const formattedPercentage = `${Number(percentage.toFixed(2))}%`;

    // Exact integer comparison for 75% (attended / total >= 3 / 4  <=>  4 * attended >= 3 * total)
    let safeToBunk = 0;
    let mustAttend = 0;
    let status = "safe";

    if (targetPercent === 75) {
      const diff = 4 * attended - 3 * total;

      if (diff > 0) {
        // Max b such that attended / (total + b) >= 3/4  =>  b <= (4*attended - 3*total) / 3
        safeToBunk = Math.floor(diff / 3);
        status = safeToBunk === 0 ? "borderline" : "safe";
      } else if (diff === 0) {
        safeToBunk = 0;
        status = "borderline";
      } else {
        // Min m such that (attended + m) / (total + m) >= 3/4  =>  m >= 3*total - 4*attended
        mustAttend = -diff;
        status = "danger";
      }
    } else {
      const ratio = targetPercent / 100;
      const epsilon = 1e-9;

      if (attended / total + epsilon >= ratio) {
        safeToBunk = Math.max(0, Math.floor((attended - ratio * total) / ratio + epsilon));
        status = safeToBunk === 0 ? "borderline" : "safe";
      } else {
        mustAttend = Math.max(
          1,
          Math.ceil((ratio * total - attended) / (1 - ratio) - epsilon)
        );
        status = "danger";
      }
    }

    return {
      valid: true,
      error: null,
      total,
      attended,
      percentage,
      formattedPercentage,
      status,
      safeToBunk,
      mustAttend,
      targetPercent,
    };
  }

  /**
   * Aggregates attendance across multiple subjects.
   *
   * @param {Array<{ name: string, total: number, attended: number }>} subjects
   * @param {number} [targetPercent=75]
   */
  function calculateOverallSubjects(subjects, targetPercent = DEFAULT_TARGET_PERCENT) {
    if (!Array.isArray(subjects) || subjects.length === 0) {
      return {
        subjectCount: 0,
        totalClasses: 0,
        totalAttended: 0,
        atRiskCount: 0,
        summary: null,
      };
    }

    let totalClasses = 0;
    let totalAttended = 0;
    let atRiskCount = 0;

    for (const subject of subjects) {
      const res = calculateAttendance(subject.total, subject.attended, targetPercent);
      if (res.valid) {
        totalClasses += res.total;
        totalAttended += res.attended;
        if (res.status === "danger") {
          atRiskCount += 1;
        }
      }
    }

    return {
      subjectCount: subjects.length,
      totalClasses,
      totalAttended,
      atRiskCount,
      summary: totalClasses > 0 ? calculateAttendance(totalAttended, totalClasses, targetPercent) : null,
    };
  }

  return {
    DEFAULT_TARGET_PERCENT,
    validateAttendanceInputs,
    calculateAttendance,
    calculateOverallSubjects,
  };
});
