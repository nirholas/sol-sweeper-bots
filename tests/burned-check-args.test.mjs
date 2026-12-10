import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";

const CHECK = fileURLToPath(new URL("../tools/burned-check/check.mjs", import.meta.url));
const ADDRESS = "11111111111111111111111111111111";

// A local JSON-RPC endpoint that answers like an address with no history.
function startRpc() {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      let body = "";
      req.on("data", (c) => (body += c));
      req.on("end", () => {
        const { method, id } = JSON.parse(body);
        const result = method === "getBalance" ? { value: 0 } : [];
        res.setHeader("content-type", "application/json");
        res.end(JSON.stringify({ jsonrpc: "2.0", id, result }));
      });
    });
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

function run(args) {
  return new Promise((resolve) => {
    execFile(process.execPath, [CHECK, ...args], (error, stdout, stderr) => {
      resolve({ code: error ? error.code : 0, stdout, stderr });
    });
  });
}

test("the address is found when flags with values come before it", async () => {
  const server = await startRpc();
  try {
    const rpc = `http://127.0.0.1:${server.address().port}`;
    const r = await run(["--rpc", rpc, "--limit", "5", "--json", ADDRESS]);
    assert.equal(r.code, 0, r.stderr);
    const report = JSON.parse(r.stdout);
    assert.equal(report.address, ADDRESS);
    assert.equal(report.verdict, "NO ACTIVITY");
  } finally {
    server.close();
  }
});

test("the address is found when it comes first", async () => {
  const server = await startRpc();
  try {
    const rpc = `http://127.0.0.1:${server.address().port}`;
    const r = await run([ADDRESS, "--rpc", rpc, "--json"]);
    assert.equal(r.code, 0, r.stderr);
    assert.equal(JSON.parse(r.stdout).address, ADDRESS);
  } finally {
    server.close();
  }
});

test("a non-numeric --limit is rejected with a clear message", async () => {
  const r = await run([ADDRESS, "--limit", "abc"]);
  assert.equal(r.code, 2);
  assert.match(r.stderr, /--limit/);
});
