#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const repo = "jack-h-park/jackhpark-studio";
const host = "www.jackhpark.com";
const base = `https://${host}`;
const shaPattern = /^[0-9a-f]{40}$/;
const idPattern = /^dpl_[a-zA-Z0-9]+$/;
const smokeScript = fileURLToPath(
  new URL("../smoke/deployment-api-availability.mjs", import.meta.url),
);

export function requireSuccessfulMainCI(runs, sha) {
  const run = runs.find(
    (item) =>
      item.head_sha === sha &&
      item.head_branch === "main" &&
      item.event === "push",
  );
  if (run?.status !== "completed" || run.conclusion !== "success") {
    throw new Error(`No successful main CI run for ${sha}.`);
  }
  return run.id;
}

function checkMainCI(sha) {
  const order = execFileSync(
    "gh",
    ["api", `repos/${repo}/compare/${sha}...main`, "--jq", ".status"],
    { encoding: "utf8", timeout: 30_000 },
  ).trim();
  if (order !== "ahead" && order !== "identical") {
    throw new Error("The approved SHA is not on the current main history.");
  }
  const { workflow_runs: runs } = commandJson("gh", [
    "api",
    "--method",
    "GET",
    `repos/${repo}/actions/workflows/build.yml/runs`,
    "-f",
    "branch=main",
    "-f",
    "event=push",
    "-f",
    `head_sha=${sha}`,
  ]);
  return requireSuccessfulMainCI(runs, sha);
}

function commandJson(program, args) {
  return JSON.parse(
    execFileSync(program, args, { encoding: "utf8", timeout: 30_000 }),
  );
}

function getDeployment(scope, selector) {
  const record = commandJson("vercel", [
    "api",
    `/v13/deployments/${selector}?withGitRepoInfo=true`,
    "--scope",
    scope,
    "--raw",
  ]);
  const source = record.gitSource;
  if (
    record.target !== "production" ||
    record.readyState !== "READY" ||
    record.project?.name !== "jackhpark-studio" ||
    source?.type !== "github" ||
    source.ref !== "main" ||
    `${record.meta?.githubOrg}/${record.meta?.githubRepo}` !== repo ||
    !shaPattern.test(source.sha) ||
    !idPattern.test(record.id) ||
    typeof record.projectId !== "string" ||
    (selector === host
      ? !Array.isArray(record.alias) ||
        !record.alias.some((alias) => alias === host)
      : record.id !== selector)
  ) {
    throw new Error(
      "Expected a Ready Studio production deployment from GitHub main.",
    );
  }
  return {
    deploymentId: record.id,
    sha: source.sha,
    projectId: record.projectId,
  };
}

function matchingIdentity(expected, observed) {
  return (
    expected.deploymentId === observed.deploymentId &&
    expected.projectId === observed.projectId &&
    expected.sha === observed.sha
  );
}

function readRecordedRelease(receipt) {
  if (
    receipt?.schemaVersion !== 1 ||
    receipt.productionHost !== host ||
    ![receipt.previous, receipt.candidate].every(
      (item) =>
        idPattern.test(item?.deploymentId) &&
        shaPattern.test(item?.sha) &&
        typeof item?.projectId === "string",
    ) ||
    receipt.previous.projectId !== receipt.candidate.projectId
  ) {
    throw new Error("Invalid Studio production release receipt.");
  }
  return receipt;
}

async function verify(expected, operations) {
  const assertAlias = () => {
    if (!matchingIdentity(expected, operations.deployment(host))) {
      throw new Error(
        `Production HTTPS alias does not resolve to expected deployment ${expected.deploymentId}.`,
      );
    }
  };
  assertAlias();
  await operations.smokeHttps();
  assertAlias();
  return expected;
}

export async function runRelease(args, operations) {
  const [action, first, second, third] = args;
  if (action === "verify" && args.length === 2 && idPattern.test(first)) {
    return verify(operations.deployment(first), operations);
  }

  if (
    action === "promote" &&
    args.length === 4 &&
    shaPattern.test(first) &&
    idPattern.test(second) &&
    third
  ) {
    const candidate = operations.deployment(second);
    if (candidate.sha !== first) {
      throw new Error("The deployment SHA differs from the approved SHA.");
    }
    const ciRun = operations.checkMainCI(first);
    const previous = operations.deployment(host);
    if (previous.projectId !== candidate.projectId) {
      throw new Error("The candidate belongs to a different Vercel project.");
    }
    if (matchingIdentity(candidate, previous))
      return verify(candidate, operations);

    operations.saveReceipt(third, {
      schemaVersion: 1,
      productionHost: host,
      ciRun,
      previous,
      candidate,
    });
    if (!matchingIdentity(previous, operations.deployment(host))) {
      throw new Error(
        "The current production release changed during preparation.",
      );
    }
    operations.switchDeployment("promote", candidate.deploymentId);
    return verify(candidate, operations);
  }

  if (action === "rollback" && args.length === 2 && first) {
    const receipt = readRecordedRelease(operations.readReceipt(first));
    const previous = operations.deployment(receipt.previous.deploymentId);
    if (!matchingIdentity(receipt.previous, previous)) {
      throw new Error(
        "The recorded rollback deployment is unavailable or its identity changed.",
      );
    }
    const active = operations.deployment(host);
    if (matchingIdentity(previous, active)) return verify(previous, operations);
    if (!matchingIdentity(receipt.candidate, active)) {
      throw new Error(
        "The receipt candidate is not the current production release.",
      );
    }
    operations.switchDeployment("rollback", previous.deploymentId);
    return verify(previous, operations);
  }

  throw new Error(
    "Usage: studio-production-release.mjs promote APPROVED_SHA DEPLOYMENT_ID RECEIPT | rollback RECEIPT | verify DEPLOYMENT_ID",
  );
}

function liveOperations(scope) {
  return {
    checkMainCI,
    deployment: (selector) => getDeployment(scope, selector),
    saveReceipt: (path, value) =>
      writeFileSync(path, JSON.stringify(value, null, 2) + "\n", {
        flag: "wx",
        mode: 0o600,
      }),
    readReceipt: (path) => JSON.parse(readFileSync(path, "utf8")),
    switchDeployment: (action, id) =>
      execFileSync("vercel", [action, id, "--scope", scope, "--yes"], {
        stdio: "inherit",
        timeout: 200_000,
      }),
    smokeHttps: async () => {
      for (const endpoint of ["/", "/sitemap.xml"]) {
        const response = await fetch(base + endpoint, {
          redirect: "manual",
          signal: AbortSignal.timeout(20_000),
        });
        await response.body?.cancel();
        if (response.status !== 200) {
          throw new Error(
            `Studio HTTPS check failed on ${endpoint}: HTTP ${response.status}.`,
          );
        }
      }
      execFileSync(process.execPath, [smokeScript], {
        env: { ...process.env, PROD_BASE_URL: base },
        stdio: "inherit",
        timeout: 60_000,
      });
    },
  };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    const scope = process.env.VERCEL_SCOPE;
    if (!scope)
      throw new Error("Set VERCEL_SCOPE to the authorized Studio team.");
    const result = await runRelease(
      process.argv.slice(2),
      liveOperations(scope),
    );
    console.log(`Verified ${result.deploymentId} (${result.sha}) on ${base}.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
