/**
 * Bootstrap for the workflow check.
 *
 * TypeScript path aliases (@/...) are resolved at compile time only, so this
 * hook maps them to the compiled output when Node loads the check at runtime.
 */

const path = require("path");
const Module = require("module");

const outputRoot = path.join(__dirname, "..", ".workflow-check-out");
const originalResolve = Module._resolveFilename;

Module._resolveFilename = function (request, parent, isMain, options) {
  if (typeof request === "string" && request.startsWith("@/")) {
    request = path.join(outputRoot, "src", request.slice(2));
  }
  return originalResolve.call(this, request, parent, isMain, options);
};

require(path.join(outputRoot, "scripts", "workflow-check.js"));
