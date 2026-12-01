(function (root) {
  "use strict";

  const isNode = typeof require === "function" && typeof module !== "undefined";
  const calc = isNode ? require("../js/calculator.js") : root.BunkBuddyCalc;
  const { calculateAttendance, calculateOverallSubjects } = calc;

  function assertEqual(actual, expected, message) {
    if (actual !== expected) {
      throw new Error(`${message || "Assertion failed"}: expected ${expected}, got ${actual}`);
    }
  }

  function assertMatch(actual, regex, message) {
    if (!regex.test(String(actual))) {
      throw new Error(`${message || "Match failed"}: "${actual}" did not match ${regex}`);
    }
  }

  const tests = [];
  function test(name, fn) {
    tests.push({ name, fn });
  }

  test("30 of 40 = 75% with 0 classes to bunk", () => {
    const res = calculateAttendance(40, 30);
    assertEqual(res.valid, true, "valid");
    assertEqual(res.percentage, 75, "percentage");
    assertEqual(res.formattedPercentage, "75%", "formattedPercentage");
    assertEqual(res.status, "borderline", "status");
    assertEqual(res.safeToBunk, 0, "safeToBunk");
    assertEqual(res.mustAttend, 0, "mustAttend");
  });

  test("20 of 40 = 50% with 40 classes in a row to recover", () => {
    const res = calculateAttendance(40, 20);
    assertEqual(res.valid, true, "valid");
    assertEqual(res.percentage, 50, "percentage");
    assertEqual(res.formattedPercentage, "50%", "formattedPercentage");
    assertEqual(res.status, "danger", "status");
    assertEqual(res.safeToBunk, 0, "safeToBunk");
    assertEqual(res.mustAttend, 40, "mustAttend");
  });

  test("36 of 40 = 90% allows 8 safe bunks (36/48 = 75%)", () => {
    const res = calculateAttendance(40, 36);
    assertEqual(res.valid, true, "valid");
    assertEqual(res.percentage, 90, "percentage");
    assertEqual(res.status, "safe", "status");
    assertEqual(res.safeToBunk, 8, "safeToBunk");
    assertEqual(res.mustAttend, 0, "mustAttend");
  });

  test("16 of 21 = 76.19% has 0 safe bunks because 16/22 < 75%", () => {
    const res = calculateAttendance(21, 16);
    assertEqual(res.valid, true, "valid");
    assertEqual(res.formattedPercentage, "76.19%", "formattedPercentage");
    assertEqual(res.status, "borderline", "status");
    assertEqual(res.safeToBunk, 0, "safeToBunk");
    assertEqual(res.mustAttend, 0, "mustAttend");
  });

  test("29 of 40 = 72.5% requires 4 classes in a row (33/44 = 75%)", () => {
    const res = calculateAttendance(40, 29);
    assertEqual(res.valid, true, "valid");
    assertEqual(res.formattedPercentage, "72.5%", "formattedPercentage");
    assertEqual(res.status, "danger", "status");
    assertEqual(res.mustAttend, 4, "mustAttend");
  });

  test("0 of 10 = 0% requires 30 classes in a row (30/40 = 75%)", () => {
    const res = calculateAttendance(10, 0);
    assertEqual(res.valid, true, "valid");
    assertEqual(res.percentage, 0, "percentage");
    assertEqual(res.status, "danger", "status");
    assertEqual(res.mustAttend, 30, "mustAttend");
  });

  test("40 of 40 = 100% allows 13 safe bunks (40/53 = 75.47%)", () => {
    const res = calculateAttendance(40, 40);
    assertEqual(res.valid, true, "valid");
    assertEqual(res.percentage, 100, "percentage");
    assertEqual(res.status, "safe", "status");
    assertEqual(res.safeToBunk, 13, "safeToBunk");
  });

  test("Rejects attended > total", () => {
    const res = calculateAttendance(30, 31);
    assertEqual(res.valid, false, "valid");
    assertEqual(res.status, "invalid", "status");
    assertMatch(res.error, /cannot be more than total/i, "error");
  });

  test("Rejects negative inputs", () => {
    assertEqual(calculateAttendance(-5, 2).valid, false, "negative total");
    assertEqual(calculateAttendance(10, -1).valid, false, "negative attended");
  });

  test("Rejects empty, zero total, and non-integer inputs", () => {
    assertEqual(calculateAttendance("", "10").valid, false, "empty total");
    assertEqual(calculateAttendance("10", "").valid, false, "empty attended");
    assertEqual(calculateAttendance(null, 5).valid, false, "null total");
    assertEqual(calculateAttendance(0, 0).valid, false, "zero total");
    assertEqual(calculateAttendance("10.5", "8").valid, false, "decimal total");
    assertEqual(calculateAttendance("abc", "10").valid, false, "non-numeric total");
  });

  test("Aggregates multiple subjects accurately", () => {
    const overall = calculateOverallSubjects([
      { name: "DSA", total: 40, attended: 30 },
      { name: "DBMS", total: 40, attended: 20 },
    ]);
    assertEqual(overall.subjectCount, 2, "subjectCount");
    assertEqual(overall.totalClasses, 80, "totalClasses");
    assertEqual(overall.totalAttended, 50, "totalAttended");
    assertEqual(overall.atRiskCount, 1, "atRiskCount");
    assertEqual(overall.summary.formattedPercentage, "62.5%", "overall pct");
    assertEqual(overall.summary.mustAttend, 40, "overall mustAttend");
  });

  function runAllTests() {
    const results = [];
    for (const t of tests) {
      try {
        t.fn();
        results.push({ name: t.name, passed: true, error: null });
      } catch (err) {
        results.push({ name: t.name, passed: false, error: err.message });
      }
    }
    return results;
  }

  if (isNode) {
    const results = runAllTests();
    let passed = 0;
    for (const r of results) {
      if (r.passed) {
        passed += 1;
        console.log(`PASS: ${r.name}`);
      } else {
        console.error(`FAIL: ${r.name} -> ${r.error}`);
        process.exitCode = 1;
      }
    }
    console.log(`\n${passed}/${results.length} tests passed.`);
  } else {
    root.BunkBuddyTests = { runAllTests };
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
