// keyscan --staged must judge the content git is about to commit (the index),
// not whatever happens to be in the working tree when the hook runs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";

const SCANNER = join(dirname(fileURLToPath(import.meta.url)), "..", "tools", "keyscan", "scan.mjs");

// A fresh random 64-byte array in the solana-keygen export format. It is made
// at test time and never written anywhere outside the temporary repository.
const keyJson = () => JSON.stringify([...randomBytes(64)]);

function repo() {
  const dir = mkdtempSync(join(tmpdir(), "keyscan-staged-"));
  const git = (...args) => execFileSync("git", args, { cwd: dir, stdio: "pipe" });
  git("init", "-q");
  git("config", "user.email", "test@example.invalid");
  git("config", "user.name", "keyscan test");
  return { dir, git };
}

const scan = (cwd) => spawnSync(process.execPath, [SCANNER, "--staged", "--json"], { cwd, encoding: "utf8" });

test("blocks a staged key whose working-tree copy was edited away", () => {
  const { dir, git } = repo();
  try {
    writeFileSync(join(dir, "wallet.json"), keyJson());
    git("add", "wallet.json");
    writeFileSync(join(dir, "wallet.json"), "{}\n");
    const r = scan(dir);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.equal(JSON.parse(r.stdout).highConfidence, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("blocks a staged key whose working-tree file was deleted", () => {
  const { dir, git } = repo();
  try {
    writeFileSync(join(dir, "id.json"), keyJson());
    git("add", "id.json");
    unlinkSync(join(dir, "id.json"));
    assert.equal(scan(dir).status, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("passes when only the unstaged working-tree copy holds a key", () => {
  const { dir, git } = repo();
  try {
    writeFileSync(join(dir, "wallet.json"), "{}\n");
    git("add", "wallet.json");
    writeFileSync(join(dir, "wallet.json"), keyJson());
    const r = scan(dir);
    assert.equal(r.status, 0, r.stdout + r.stderr);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("reads staged paths with spaces and from a subdirectory", () => {
  const { dir, git } = repo();
  try {
    execFileSync("mkdir", ["-p", join(dir, "keys dir", "sub")]);
    writeFileSync(join(dir, "keys dir", "my key.json"), keyJson());
    git("add", "--", "keys dir/my key.json");
    const r = scan(join(dir, "keys dir", "sub"));
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.equal(JSON.parse(r.stdout).findings[0].file, "keys dir/my key.json");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("refuses to pass silently outside a git repository", () => {
  const dir = mkdtempSync(join(tmpdir(), "keyscan-nogit-"));
  try {
    const r = scan(dir);
    assert.equal(r.status, 2, r.stdout + r.stderr);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
