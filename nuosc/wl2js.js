// wl2js.js: compile Wolfram ExpressionJSON trees into JavaScript functions.
//
// Wolfram side:  ImportString[ExportString[expr, "ExpressionJSON"], "RawJSON"]
//   a x^2 + Sin[x]  ->  ["Plus", ["Times", "a", ["Power", "x", 2]], ["Sin", "x"]]
// A node is [head, args...]; strings are symbols, numbers are literals.
// Unknown heads throw, so a new construct fails loudly: add it to OPS.
(function () {
  "use strict";
  var OPS = {Sin: "Math.sin", Cos: "Math.cos", Tan: "Math.tan", Exp: "Math.exp",
    Log: "Math.log", Sqrt: "Math.sqrt", Abs: "Math.abs", ArcTan: "Math.atan"};
  var CONST = {Pi: "Math.PI", E: "Math.E"};

  function toJS(t) {
    if (typeof t === "number") return "(" + t + ")";
    if (typeof t === "string") {
      var n = t.replace(/^Global`/, "");
      if (CONST[n]) return CONST[n];
      if (!/^[A-Za-z]\w*$/.test(n)) throw new Error("bad symbol " + t);
      return n;
    }
    var h = t[0], s = t.slice(1).map(toJS);
    if (h === "Plus") return "(" + s.join("+") + ")";
    if (h === "Times") return "(" + s.join("*") + ")";
    if (h === "Power") return "Math.pow(" + s[0] + "," + s[1] + ")";
    if (h === "Rational") return "(" + s[0] + "/" + s[1] + ")";
    if (OPS[h]) return OPS[h] + "(" + s.join(",") + ")";
    throw new Error("unknown head " + h);
  }

  // deriv = {vars: ["a", ...], P: {name: tree, ...}}
  // Returns call(name, {a: value, ...}); each tree is compiled once.
  function compile(deriv) {
    var f = {};
    Object.keys(deriv.P).forEach(function (k) {
      f[k] = new Function(deriv.vars.join(","), "return " + toJS(deriv.P[k]) + ";");
    });
    return function (k, v) {
      return f[k].apply(null, deriv.vars.map(function (n) { return v[n]; }));
    };
  }

  window.wl2js = {toJS: toJS, compile: compile};
})();
