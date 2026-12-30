/**
 * Comprehensive Automated Verification Suite for CloudWise Backend.
 * Tests calculations, validation edge cases, all recommendation rules,
 * elasticity 1-hour scale-up delay, SLA breaches, bonus features, and REST APIs.
 *
 * Run via: npm test
 */
const assert = require("assert");
const http = require("http");
const app = require("../server");
const { calculateRequiredInstances, calculateMonthlyCosts } = require("../services/costCalculator");
const { buildRecommendations } = require("../services/recommendationEngine");
const { runElasticitySimulation } = require("../services/elasticitySimulator");
const { calculateBreakEven } = require("../services/breakEvenAnalyzer");
const { validateWorkloadInput } = require("../services/validation");
const { TRAFFIC_TEMPLATES } = require("../config/templates");

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  PASS  ${name}`);
    passed++;
  } catch (err) {
    console.error(`  FAIL  ${name}`);
    console.error(`        ${err.message}`);
    failed++;
  }
}

async function asyncTest(name, fn) {
  try {
    await fn();
    console.log(`  PASS  ${name}`);
    passed++;
  } catch (err) {
    console.error(`  FAIL  ${name}`);
    console.error(`        ${err.message}`);
    failed++;
  }
}

function requestJson(server, method, path, body = null) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const payload = body !== null ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port: addr.port,
        path,
        method,
        headers: payload
          ? {
              "Content-Type": "application/json",
              "Content-Length": Buffer.byteLength(payload),
            }
          : {},
      },
      (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          try {
            resolve({ status: res.statusCode, json: JSON.parse(data) });
          } catch {
            resolve({ status: res.statusCode, raw: data });
          }
        });
      }
    );
    req.on("error", reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function main() {
  console.log("\n=== 1. Calculation Formula Tests ===");

  test("Minimum 1 instance even at 0 req/s", () => {
    assert.strictEqual(calculateRequiredInstances(0, 100), 1);
    assert.strictEqual(calculateRequiredInstances(0, 150), 1);
    assert.strictEqual(calculateRequiredInstances(0, 400), 1);
  });

  test("Exact 70% threshold avoids floating-point off-by-one", () => {
    assert.strictEqual(calculateRequiredInstances(70, 100), 1);
    assert.strictEqual(calculateRequiredInstances(71, 100), 2);
    assert.strictEqual(calculateRequiredInstances(140, 200), 1);
    assert.strictEqual(calculateRequiredInstances(105, 150), 1);
    assert.strictEqual(calculateRequiredInstances(106, 150), 2);
    assert.strictEqual(calculateRequiredInstances(280, 400), 1);
    assert.strictEqual(calculateRequiredInstances(281, 400), 2);
  });

  test("Flat 70 req/s workload matches exact hand-calculated monthly totals", () => {
    const input = {
      appName: "Exact Test App",
      users: 100,
      workloadType: "custom-web",
      traffic: Array(24).fill(70),
      storageGB: 50, // 50 * 2 = ₹100
      dataOutGB: 20, // 20 * 5 = ₹100
      osControlRequired: false,
      dataOnCampus: false,
      isPublicFacing: true,
      sharedBySimilarOrgs: false,
      iaasTier: "small",
    };
    const res = calculateMonthlyCosts(input);
    const byId = Object.fromEntries(res.options.map((o) => [o.id, o]));

    // Small VM: 1 inst * ₹4/hr * 720 hrs = ₹2,880 + ₹100 + ₹100 = ₹3,080
    assert.strictEqual(byId["iaas-ondemand"].computeCost, 2880);
    assert.strictEqual(byId["iaas-ondemand"].storageCost, 100);
    assert.strictEqual(byId["iaas-ondemand"].dataTransferCost, 100);
    assert.strictEqual(byId["iaas-ondemand"].totalCost, 3080);

    // Reserved Small VM: 1 inst * ₹2.4/hr * 720 hrs = ₹1,728 + ₹200 = ₹1,928
    assert.strictEqual(byId["iaas-reserved"].computeCost, 1728);
    assert.strictEqual(byId["iaas-reserved"].totalCost, 1928);

    // PaaS: 1 inst * ₹6/hr * 720 hrs = ₹4,320 + ₹200 = ₹4,520
    assert.strictEqual(byId["paas"].computeCost, 4320);
    assert.strictEqual(byId["paas"].totalCost, 4520);

    // SaaS: 100 * ₹150 = ₹15,000
    assert.strictEqual(byId["saas"].computeCost, 15000);
    assert.strictEqual(byId["saas"].totalCost, 15000);

    // On-Prem: 1 * ((240000/36) + 3000) = 9666.67 + 200 = 9866.67
    assert.strictEqual(byId["on-premise"].computeCost, 9666.67);
    assert.strictEqual(byId["on-premise"].totalCost, 9866.67);

    assert.strictEqual(res.summary.cheapestOptionId, "iaas-reserved");
  });

  test("Zero storage & zero egress allowed cleanly", () => {
    const res = validateWorkloadInput({
      appName: "Zero Addons",
      users: 10,
      workloadType: "standard-saas",
      traffic: Array(24).fill(0),
      storageGB: 0,
      dataOutGB: 0,
    });
    assert.strictEqual(res.valid, true);
    const costs = calculateMonthlyCosts(res.data);
    assert.strictEqual(costs.summary.storageCost, 0);
    assert.strictEqual(costs.summary.dataTransferCost, 0);
    assert.strictEqual(costs.summary.cheapestOptionId, "saas"); // 10*150 = 1500 < 1728 reserved
  });

  test("Bonus 2: Mixed Reserved + On-Demand never exceeds pure On-Demand or pure Reserved", () => {
    const t = TRAFFIC_TEMPLATES["food-delivery"];
    const costs = calculateMonthlyCosts({ ...t.defaults, traffic: t.traffic });
    const od = costs.options.find((o) => o.id === "iaas-ondemand").computeCost;
    const res = costs.options.find((o) => o.id === "iaas-reserved").computeCost;
    const mixed = costs.mixedPlan.selectedTier.totalCompute;
    assert.ok(mixed <= od, `Mixed (${mixed}) should be <= On-Demand (${od})`);
    assert.ok(mixed <= res, `Mixed (${mixed}) should be <= Reserved (${res})`);
  });

  test("Bonus 1: Break-even analyzer calculates valid crossing month", () => {
    // High steady traffic where cloud monthly > on-prem operating cost
    const input = {
      appName: "High Load",
      users: 1000,
      workloadType: "custom-web",
      traffic: Array(24).fill(280), // 1 on-prem server (280 eff), 4 small VMs
      storageGB: 100,
      dataOutGB: 100,
      iaasTier: "small",
    };
    const costs = calculateMonthlyCosts(input);
    const be = calculateBreakEven(costs, 48);
    // On-Demand IaaS: 4 * 4 * 720 = 11520 + 700 = 12220. On-prem op = 3000 + 700 = 3700. Savings = 8520/mo.
    // Upfront = 240000 => 240000 / 8520 = 28.17 => Month 29
    const odPoint = be.breakEvenPoints.find((p) => p.cloudId === "iaas-ondemand");
    assert.strictEqual(odPoint.breakEvenMonth, 29);
    assert.strictEqual(be.series.length, 49);
  });

  console.log("\n=== 2. Recommendation Engine Rule Tests ===");

  test("Rule S1 + D4: OS control Yes => IaaS + Public", () => {
    const rec = buildRecommendations({
      workloadType: "custom-web",
      osControlRequired: true,
      dataOnCampus: false,
      isPublicFacing: true,
      sharedBySimilarOrgs: false,
      users: 100,
    });
    assert.strictEqual(rec.serviceModel.recommended, "IaaS");
    assert.strictEqual(rec.serviceModel.ruleId, "S1");
    assert.strictEqual(rec.deploymentModel.recommended, "Public");
    assert.strictEqual(rec.deploymentModel.ruleId, "D4");
  });

  test("Rule S2 + D1: Standard SaaS + Shared orgs => SaaS + Community", () => {
    const rec = buildRecommendations({
      workloadType: "standard-saas",
      osControlRequired: false,
      dataOnCampus: false,
      isPublicFacing: true,
      sharedBySimilarOrgs: true,
      users: 200,
    });
    assert.strictEqual(rec.serviceModel.recommended, "SaaS");
    assert.strictEqual(rec.serviceModel.ruleId, "S2");
    assert.strictEqual(rec.deploymentModel.recommended, "Community");
    assert.strictEqual(rec.deploymentModel.ruleId, "D1");
  });

  test("Rule S3 + D2: Custom app + Campus data + Public-facing => PaaS + Hybrid", () => {
    const rec = buildRecommendations({
      workloadType: "campus-portal",
      osControlRequired: false,
      dataOnCampus: true,
      isPublicFacing: true,
      sharedBySimilarOrgs: false,
      users: 800,
    });
    assert.strictEqual(rec.serviceModel.recommended, "PaaS");
    assert.strictEqual(rec.serviceModel.ruleId, "S3");
    assert.strictEqual(rec.deploymentModel.recommended, "Hybrid");
    assert.strictEqual(rec.deploymentModel.ruleId, "D2");
  });

  test("Rule S3 + D3: Custom app + Campus data + Internal => PaaS + Private", () => {
    const rec = buildRecommendations({
      workloadType: "campus-portal",
      osControlRequired: false,
      dataOnCampus: true,
      isPublicFacing: false,
      sharedBySimilarOrgs: false,
      users: 500,
    });
    assert.strictEqual(rec.serviceModel.recommended, "PaaS");
    assert.strictEqual(rec.deploymentModel.recommended, "Private");
    assert.strictEqual(rec.deploymentModel.ruleId, "D3");
  });

  console.log("\n=== 3. Elasticity Simulator & Scale-Up Delay Tests ===");

  test("1-hour scale-up delay triggers SLA breach on sudden spike and recovers next hour", () => {
    const traffic = Array(24).fill(20);
    traffic[10] = 210; // Requires 3 Small VMs (eff 70 each)
    traffic[11] = 210;
    traffic[12] = 20;

    const input = {
      appName: "Spike Test",
      users: 100,
      workloadType: "custom-web",
      traffic,
      storageGB: 10,
      dataOutGB: 10,
      simulationTarget: "small",
      cyclicDelay: false,
    };
    const costs = calculateMonthlyCosts(input);
    const rec = buildRecommendations(input);
    const sim = runElasticitySimulation(input, costs, rec);

    // Hour 10: needs 3, only 1 available => SLA Breach!
    assert.strictEqual(sim.hourly[10].requiredInstances, 3);
    assert.strictEqual(sim.hourly[10].availableInstances, 1);
    assert.strictEqual(sim.hourly[10].isSlaBreach, true);
    assert.strictEqual(sim.hourly[10].requestedForNextHour, 2);

    // Hour 11: scaled up to 3 => Healthy!
    assert.strictEqual(sim.hourly[11].availableInstances, 3);
    assert.strictEqual(sim.hourly[11].isSlaBreach, false);

    // Hour 12: scales back down to 1
    assert.strictEqual(sim.hourly[12].availableInstances, 1);
    assert.strictEqual(sim.summary.slaBreachCount, 1);
    assert.ok(sim.summary.savingsMonthly > 0, "Auto-scaling must save vs fixed peak");
  });

  console.log("\n=== 4. Input Validation Edge Case Tests ===");

  test("Rejects negative traffic, wrong length, zero users, negative storage", () => {
    const v = validateWorkloadInput({
      appName: "A",
      users: 0,
      traffic: [-5, 10],
      storageGB: -2,
      dataOutGB: -1,
    });
    assert.strictEqual(v.valid, false);
    const fields = v.errors.map((e) => e.field);
    assert.ok(fields.includes("appName"));
    assert.ok(fields.includes("users"));
    assert.ok(fields.includes("traffic"));
    assert.ok(fields.includes("storageGB"));
    assert.ok(fields.includes("dataOutGB"));
  });

  console.log("\n=== 5. REST API HTTP Endpoint Tests ===");

  const server = app.listen(0);
  try {
    await asyncTest("GET /health returns ok, roll_no 2500320100075, problem 2", async () => {
      const res = await requestJson(server, "GET", "/health");
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.json.status, "ok");
      assert.strictEqual(res.json.roll_no, "2500320100075");
      assert.strictEqual(res.json.problem, 2);
      assert.strictEqual(typeof res.json.commit, "string");
      assert.ok(res.json.commit.length > 0);
    });

    await asyncTest("GET /api/config returns rate card and 4 templates", async () => {
      const res = await requestJson(server, "GET", "/api/config");
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.json.systemParameters.targetUtilisation, 0.7);
      assert.strictEqual(res.json.systemParameters.billingHoursPerMonth, 720);
      assert.strictEqual(Object.keys(res.json.trafficTemplates).length, 4);
    });

    await asyncTest("POST /api/estimate succeeds for valid College ERP payload", async () => {
      const t = TRAFFIC_TEMPLATES["college-erp"];
      const res = await requestJson(server, "POST", "/api/estimate", {
        ...t.defaults,
        traffic: t.traffic,
      });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.json.costBreakdown.options.length, 5);
      assert.strictEqual(res.json.elasticityResults.hourly.length, 24);
      assert.strictEqual(res.json.recommendations.serviceModel.recommended, "PaaS");
      assert.strictEqual(res.json.recommendations.deploymentModel.recommended, "Hybrid");
    });

    await asyncTest("POST /api/estimate returns 400 on invalid negative inputs", async () => {
      const res = await requestJson(server, "POST", "/api/estimate", {
        appName: "Bad",
        users: -3,
        traffic: Array(24).fill(-10),
        storageGB: -5,
        dataOutGB: 10,
      });
      assert.strictEqual(res.status, 400);
      assert.ok(Array.isArray(res.json.errors) && res.json.errors.length >= 3);
    });

    await asyncTest("GET /api/scenarios returns 503 honestly when MongoDB is not connected", async () => {
      const res = await requestJson(server, "GET", "/api/scenarios");
      assert.strictEqual(res.status, 503);
      assert.strictEqual(res.json.error, "Database unavailable");
    });

    await asyncTest("GET /nonexistent returns 404 JSON error", async () => {
      const res = await requestJson(server, "GET", "/nonexistent-route");
      assert.strictEqual(res.status, 404);
    });
  } finally {
    server.close();
  }

  console.log(`\nSummary: ${passed} passed, ${failed} failed.\n`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
