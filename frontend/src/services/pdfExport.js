/**
 * Bonus 3: Client-side PDF Report Exporter (zero paid APIs, powered by jsPDF + autoTable).
 * Produces a crisp Navy/Teal/Ivory styled report containing:
 *  - Project & student header
 *  - Recommended service & deployment models + reasons
 *  - Monthly cost comparison table (all 5 models)
 *  - Mixed Reserved + On-Demand bonus summary
 *  - Embedded 24-hour traffic & instance scaling chart (drawn directly on PDF canvas)
 *  - Break-even summary & billing assumptions
 */
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { formatINR } from "./format";

function drawTrafficBarCanvas(traffic, hourlySim) {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 300;
  const ctx = canvas.getContext("2d");

  // Background
  ctx.fillStyle = "#FBF8F3";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const padL = 62;
  const padR = 26;
  const padT = 36;
  const padB = 46;
  const chartW = canvas.width - padL - padR;
  const chartH = canvas.height - padT - padB;

  const maxRps = Math.max(...traffic, 10);
  const niceMax = Math.ceil(maxRps / 50) * 50;

  // Title
  ctx.fillStyle = "#0F2744";
  ctx.font = "bold 15px sans-serif";
  ctx.fillText("24-Hour Traffic Curve (req/s) & SLA Breach Highlights", padL, 22);

  // Gridlines
  ctx.strokeStyle = "#E5DDD0";
  ctx.lineWidth = 1;
  ctx.fillStyle = "#5B6C82";
  ctx.font = "11px sans-serif";
  for (let i = 0; i <= 4; i++) {
    const val = Math.round((niceMax * i) / 4);
    const y = padT + chartH - (chartH * i) / 4;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(padL + chartW, y);
    ctx.stroke();
    ctx.fillText(String(val), 14, y + 4);
  }

  // Bars
  const slotW = chartW / 24;
  const barW = slotW * 0.68;
  traffic.forEach((rps, h) => {
    const x = padL + h * slotW + (slotW - barW) / 2;
    const hPx = (rps / niceMax) * chartH;
    const y = padT + chartH - hPx;
    const isBreach = hourlySim?.[h]?.isSlaBreach;

    ctx.fillStyle = isBreach ? "#DC2626" : "#0D9488";
    ctx.fillRect(x, y, barW, Math.max(hPx, 2));

    if (h % 2 === 0) {
      ctx.fillStyle = "#0F2744";
      ctx.font = "10px sans-serif";
      ctx.fillText(String(h).padStart(2, "0"), x + 1, padT + chartH + 18);
    }
  });

  // Legend
  ctx.fillStyle = "#0D9488";
  ctx.fillRect(canvas.width - 250, 12, 12, 10);
  ctx.fillStyle = "#0F2744";
  ctx.font = "11px sans-serif";
  ctx.fillText("Traffic (Healthy)", canvas.width - 232, 21);

  ctx.fillStyle = "#DC2626";
  ctx.fillRect(canvas.width - 130, 12, 12, 10);
  ctx.fillStyle = "#0F2744";
  ctx.fillText("SLA Breach Hr", canvas.width - 112, 21);

  return canvas.toDataURL("image/png");
}

function drawCostComparisonCanvas(options) {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 240;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const padL = 150;
  const padR = 95;
  const padT = 36;
  const padB = 22;
  const chartW = canvas.width - padL - padR;
  const maxVal = Math.max(...options.map((o) => o.totalCost), 1);

  ctx.fillStyle = "#0F2744";
  ctx.font = "bold 15px sans-serif";
  ctx.fillText("Monthly Total Cost Comparison (INR / month)", 16, 22);

  const rowH = (canvas.height - padT - padB) / options.length;
  options.forEach((opt, i) => {
    const y = padT + i * rowH + 6;
    const barH = Math.max(18, rowH - 14);
    const w = (opt.totalCost / maxVal) * chartW;

    ctx.fillStyle = "#0F2744";
    ctx.font = "bold 12px sans-serif";
    ctx.fillText(opt.name, 16, y + barH * 0.68);

    ctx.fillStyle = opt.isCheapest ? "#0D9488" : "#1E3A5F";
    ctx.fillRect(padL, y, Math.max(w, 4), barH);

    ctx.fillStyle = "#0F2744";
    ctx.font = "bold 11px sans-serif";
    const label = `${formatINR(opt.totalCost)}${opt.isCheapest ? " (Cheapest)" : ""}`;
    ctx.fillText(label, padL + w + 8, y + barH * 0.68);
  });

  return canvas.toDataURL("image/png");
}

export function exportEstimatePdf(estimate) {
  if (!estimate) return;
  const { input, recommendations, costBreakdown, elasticityResults, breakEvenAnalysis } = estimate;

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const navy = [15, 39, 68];
  const teal = [13, 148, 136];
  const ivory = [251, 248, 243];

  // Header Banner
  doc.setFillColor(...navy);
  doc.rect(0, 0, pageW, 86, "F");
  doc.setFillColor(...teal);
  doc.rect(0, 86, pageW, 4, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("CloudWise – Cost & Architecture Report", 36, 38);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(210, 224, 240);
  doc.text(
    "ABES Cloud Cost Advisor | Subject: 25VA302 | Problem 2 | Aditi Tiwari (2500320100075)",
    36,
    58
  );
  doc.text(
    `Generated: ${new Date().toLocaleString("en-IN")} | Application: ${input?.appName || "Workload"}`,
    36,
    74
  );

  let y = 114;

  // Workload summary pills
  doc.setFillColor(...ivory);
  doc.setDrawColor(230, 222, 208);
  doc.roundedRect(36, y, pageW - 72, 56, 8, 8, "FD");

  doc.setTextColor(...navy);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  const metaItems = [
    ["USERS", String(input?.users ?? 0)],
    ["PEAK / AVG RPS", `${costBreakdown.summary.peakRps} / ${costBreakdown.summary.avgRps}`],
    ["STORAGE / EGRESS", `${input?.storageGB ?? 0} GB / ${input?.dataOutGB ?? 0} GB`],
    ["SERVICE MODEL", recommendations.serviceModel.recommended],
    ["DEPLOYMENT", recommendations.deploymentModel.recommended],
  ];
  const colW = (pageW - 96) / metaItems.length;
  metaItems.forEach(([k, v], i) => {
    const x = 48 + i * colW;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(90, 108, 130);
    doc.text(k, x, y + 21);
    doc.setFontSize(11);
    doc.setTextColor(...navy);
    doc.text(v, x, y + 40);
  });

  y += 76;

  // Recommendation Details
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...navy);
  doc.text("1. Architecture Recommendations", 36, y);
  y += 8;

  autoTable(doc, {
    startY: y,
    margin: { left: 36, right: 36 },
    head: [["Dimension", "Recommended", "Rule", "Primary Rationale"]],
    body: [
      [
        "Service Model",
        recommendations.serviceModel.recommended,
        recommendations.serviceModel.ruleId,
        recommendations.serviceModel.summary,
      ],
      [
        "Deployment Model",
        recommendations.deploymentModel.recommended,
        recommendations.deploymentModel.ruleId,
        recommendations.deploymentModel.summary,
      ],
    ],
    headStyles: { fillColor: navy, textColor: [255, 255, 255], fontSize: 9 },
    bodyStyles: { fontSize: 8.5, textColor: navy, cellPadding: 6 },
    alternateRowStyles: { fillColor: ivory },
    columnStyles: { 0: { cellWidth: 92 }, 1: { cellWidth: 80, fontStyle: "bold" }, 2: { cellWidth: 42 } },
  });

  y = doc.lastAutoTable.finalY + 20;

  // Cost Comparison Table
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...navy);
  doc.text("2. Monthly Cost Comparison (ABES Cloud Rate Card)", 36, y);
  y += 8;

  autoTable(doc, {
    startY: y,
    margin: { left: 36, right: 36 },
    head: [["Option", "Compute", "Storage", "Data Transfer", "Total / Month", "Diff vs Best"]],
    body: costBreakdown.options.map((opt) => [
      `${opt.name}${opt.isCheapest ? " ★" : ""}`,
      formatINR(opt.computeCost),
      opt.addonsIncludedInBase ? "Included" : formatINR(opt.storageCost),
      opt.addonsIncludedInBase ? "Included" : formatINR(opt.dataTransferCost),
      formatINR(opt.totalCost),
      opt.isCheapest ? "Cheapest" : `+${formatINR(opt.differenceFromCheapest)}`,
    ]),
    headStyles: { fillColor: navy, textColor: [255, 255, 255], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: navy, cellPadding: 5.5 },
    alternateRowStyles: { fillColor: ivory },
  });

  y = doc.lastAutoTable.finalY + 14;

  // Embedded cost bar chart
  const costImg = drawCostComparisonCanvas(costBreakdown.options);
  doc.addImage(costImg, "PNG", 36, y, pageW - 72, 130);
  y += 146;

  // Elasticity Summary
  if (y > 680) {
    doc.addPage();
    y = 40;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...navy);
  doc.text("3. Elasticity Simulator & Savings (1-Hour Scale-Up Delay)", 36, y);
  y += 8;

  const simSum = elasticityResults.summary;
  autoTable(doc, {
    startY: y,
    margin: { left: 36, right: 36 },
    head: [["Metric", "Value", "Metric", "Value"]],
    body: [
      ["Simulated Target", elasticityResults.config.label, "Peak Instances", String(simSum.peakInstances)],
      ["Auto-Scale / Month", formatINR(simSum.autoScaleMonthlyCost), "Fixed Peak / Month", formatINR(simSum.fixedPeakMonthlyCost)],
      ["Elasticity Savings", `${formatINR(simSum.savingsMonthly)} (${simSum.savingsPct}%)`, "SLA Breach Hours", `${simSum.slaBreachCount} hour(s)`],
      ["Fixed Waste %", `${simSum.fixedWastePct}%`, "Auto-Scale Waste %", `${simSum.autoScaleWastePct}%`],
    ],
    headStyles: { fillColor: teal, textColor: [255, 255, 255], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: navy, cellPadding: 5.5 },
    alternateRowStyles: { fillColor: ivory },
  });

  y = doc.lastAutoTable.finalY + 14;

  // Traffic Curve Image
  if (y > 590) {
    doc.addPage();
    y = 40;
  }
  const trafficImg = drawTrafficBarCanvas(input.traffic, elasticityResults.hourly);
  doc.addImage(trafficImg, "PNG", 36, y, pageW - 72, 160);
  y += 178;

  // Bonus: Mixed Reserved + On-Demand + Break-even
  if (y > 640) {
    doc.addPage();
    y = 40;
  }
  const mixed = costBreakdown.mixedPlan?.selectedTier;
  const bestBE = breakEvenAnalysis?.breakEvenPoints?.find((p) => p.cloudId === "iaas-ondemand");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...navy);
  doc.text("4. Optimization Bonuses (Mixed Plan & Break-Even)", 36, y);
  y += 14;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(40, 56, 78);
  if (mixed) {
    doc.text(
      `• Mixed Plan (${mixed.tierName}): ${mixed.reservedInstances} reserved base + on-demand peak = ${formatINR(mixed.totalWithAddons)}/mo total (compute: ${formatINR(mixed.totalCompute)}/mo).`,
      40,
      y,
      { maxWidth: pageW - 80 }
    );
    y += 22;
  }
  if (bestBE) {
    doc.text(`• Break-Even vs On-Demand IaaS: ${bestBE.explanation}`, 40, y, {
      maxWidth: pageW - 80,
    });
    y += 24;
  }

  // Footer on every page
  const totalPages = doc.internal.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFontSize(8);
    doc.setTextColor(120, 130, 145);
    doc.text(
      `CloudWise – Fictional ABES Cloud Rate Card | Aditi Tiwari (2500320100075) | Page ${p} of ${totalPages}`,
      pageW / 2,
      doc.internal.pageSize.getHeight() - 20,
      { align: "center" }
    );
  }

  const safeName = (input?.appName || "cloudwise-report")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  doc.save(`cloudwise-${safeName || "report"}.pdf`);
}
