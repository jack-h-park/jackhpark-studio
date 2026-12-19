import assert from "node:assert/strict";
import { test } from "node:test";

import {
  requireSuccessfulMainCI,
  runRelease,
} from "../scripts/ops/studio-production-release.mjs";

const sha = "a".repeat(40);
const priorSha = "b".repeat(40);
const next = "dpl_candidate";
const prior = "dpl_previous";
const prodHost = "www.jackhpark.com";
const id = "prj_studio";

function fixture() {
  const previous = { deploymentId: prior, sha: priorSha, projectId: id };
  let active = previous;
  let receipt: object | undefined;
  const events: string[] = [];
  const candidate = { deploymentId: next, sha, projectId: id };
  const operations = {
    checkMainCI: (commit: string) => {
      events.push("ci:" + commit);
      return 42;
    },
    deployment: (deploymentId: string) =>
      deploymentId === prodHost
        ? active
        : deploymentId === next
          ? candidate
          : previous,
    saveReceipt: (_filename: string, value: object) => {
      events.push("receipt");
      receipt = value;
    },
    readReceipt: () => receipt,
    switchDeployment: (action: string, deploymentId: string) => {
      events.push(action + ":" + deploymentId);
      active = deploymentId === next ? candidate : previous;
    },
    smokeHttps: async () => {
      events.push("https:" + active.deploymentId);
    },
  };
  return { operations, events, getReceipt: () => receipt };
}

void test("promotion gates on the requested SHA and records the previous deployment before switching", async () => {
  const sample = fixture();
  await runRelease(["promote", sha, next, "receipt.json"], sample.operations);
  assert.deepEqual(sample.events, [
    "ci:" + sha,
    "receipt",
    "promote:" + next,
    "https:" + next,
  ]);
  assert.deepEqual(sample.getReceipt(), {
    schemaVersion: 1,
    productionHost: prodHost,
    ciRun: 42,
    previous: { deploymentId: prior, sha: priorSha, projectId: id },
    candidate: { deploymentId: next, sha, projectId: id },
  });
  await runRelease(["rollback", "receipt.json"], sample.operations);
  assert.deepEqual(sample.events.slice(-2), [
    "rollback:" + prior,
    "https:" + prior,
  ]);
});

void test("CI failure and deployment SHA mismatch cannot write a receipt or change production", async () => {
  const sample = fixture();
  sample.operations.checkMainCI = () => {
    throw new Error("CI pending");
  };
  await assert.rejects(
    runRelease(["promote", sha, next, "receipt.json"], sample.operations),
    /CI pending/,
  );
  assert.deepEqual(sample.events, []);
  await assert.rejects(
    runRelease(
      ["promote", priorSha, next, "receipt.json"],
      fixture().operations,
    ),
    /SHA/,
  );
});

void test("receipt failure prevents promotion", async () => {
  const sample = fixture();
  sample.operations.saveReceipt = () => {
    throw new Error("receipt unavailable");
  };
  await assert.rejects(
    runRelease(["promote", sha, next, "receipt.json"], sample.operations),
    /receipt unavailable/,
  );
  assert.deepEqual(sample.events, ["ci:" + sha]);
});

void test("a stale receipt cannot roll back an unrelated active release", async () => {
  const sample = fixture();
  await runRelease(["promote", sha, next, "receipt.json"], sample.operations);
  const read = sample.operations.deployment;
  sample.operations.deployment = (value) =>
    value === prodHost
      ? { deploymentId: "dpl_unrelated", sha: priorSha, projectId: id }
      : read(value);
  await assert.rejects(
    runRelease(["rollback", "receipt.json"], sample.operations),
    /current production/,
  );
  assert.equal(sample.events.includes("rollback:" + prior), false);
});

void test("verification fails if the production alias changes during HTTPS checks", async () => {
  const sample = fixture();
  const read = sample.operations.deployment;
  sample.operations.smokeHttps = async () => {
    sample.operations.deployment = (value) =>
      value === prodHost
        ? { deploymentId: "dpl_unrelated", sha: priorSha, projectId: id }
        : read(value);
  };
  await assert.rejects(
    runRelease(["promote", sha, next, "receipt.json"], sample.operations),
    /expected deployment/,
  );
  assert.ok(sample.getReceipt());
});

void test("only the latest result for the exact main push can satisfy the CI gate", () => {
  const success = {
    head_sha: sha,
    head_branch: "main",
    event: "push",
    status: "completed",
    conclusion: "success",
    id: 42,
  };
  assert.equal(requireSuccessfulMainCI([success], sha), 42);
  for (const other of [
    { head_sha: priorSha },
    { head_branch: "feature" },
    { event: "pull_request" },
    { status: "in_progress" },
    { conclusion: "failure" },
  ]) {
    assert.throws(
      () => requireSuccessfulMainCI([{ ...success, ...other }], sha),
      /No successful main CI/,
    );
  }
  assert.throws(
    () =>
      requireSuccessfulMainCI(
        [{ ...success, conclusion: "failure" }, success],
        sha,
      ),
    /No successful main CI/,
  );
});
