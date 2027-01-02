/*==========================================================
SYNC LIVE SUPABASE DATA -> GITHUB REPO
Updates:
  1. js/default-data.js (mirrors public.portfolio_content)
  2. assets/certificate-images/* (downloads uploaded cert/exp/ach images)
  3. assets/certificates/*       (downloads uploaded cert/exp/ach PDFs)
  4. assets/icons/*              (downloads uploaded custom icon/logo assets)
  5. assets/resume/Vivek_Sai_Katuri_Resume.pdf (if uploaded to Storage)

Runs cleanly in Node 18/20+ with zero external npm packages.
Usage:
  node scripts/sync-from-supabase.mjs
==========================================================*/

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const CONFIG_PATH = path.join(ROOT, "js", "supabase-config.js");
const DEFAULT_DATA_PATH = path.join(ROOT, "js", "default-data.js");
const CERT_IMG_DIR = path.join(ROOT, "assets", "certificate-images");
const CERT_PDF_DIR = path.join(ROOT, "assets", "certificates");
const ICON_DIR = path.join(ROOT, "assets", "icons");
const RESUME_PATH = path.join(ROOT, "assets", "resume", "Vivek_Sai_Katuri_Resume.pdf");

function readConfigFromFile() {
    if (!fs.existsSync(CONFIG_PATH)) return {};
    const txt = fs.readFileSync(CONFIG_PATH, "utf8");
    const url = (txt.match(/url:\s*"([^"]+)"/) || [])[1] || "";
    const key = (txt.match(/publishableKey:\s*"([^"]+)"/) || [])[1] || "";
    const bucket = (txt.match(/storageBucket:\s*"([^"]+)"/) || [])[1] || "portfolio-assets";
    const table = (txt.match(/contentTable:\s*"([^"]+)"/) || [])[1] || "portfolio_content";
    return { url, key, bucket, table };
}

function safeFilename(rawName, fallbackExt = "") {
    const decoded = decodeURIComponent(rawName || "file");
    const clean = decoded
        .replace(/^\d{12,14}-/, "") // strip timestamp prefix added on upload
        .replace(/[^a-zA-Z0-9._-]+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");
    if (!clean) return `file${fallbackExt}`;
    return clean;
}

async function downloadFileIfRemote(url, targetPath, supabaseOrigin) {
    if (!url || typeof url !== "string") return false;
    if (!/^https?:\/\//i.test(url)) return false;
    if (supabaseOrigin && !url.startsWith(supabaseOrigin)) return false;

    const res = await fetch(url);
    if (!res.ok) {
        console.warn(`  ! Skip download (${res.status}): ${url}`);
        return false;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });

    if (fs.existsSync(targetPath)) {
        const existing = fs.readFileSync(targetPath);
        if (existing.equals(buf)) return false; // unchanged
    }
    fs.writeFileSync(targetPath, buf);
    console.log(`  ✓ Synced file: ${path.relative(ROOT, targetPath)}`);
    return true;
}

async function main() {
    const fileCfg = readConfigFromFile();
    const SUPABASE_URL = (process.env.SUPABASE_URL || fileCfg.url || "").replace(/\/+$/, "");
    const SUPABASE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || fileCfg.key || "";
    const TABLE = process.env.SUPABASE_TABLE || fileCfg.table || "portfolio_content";

    if (!SUPABASE_URL || !SUPABASE_KEY) {
        throw new Error("Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY.");
    }

    const endpoint = `${SUPABASE_URL}/rest/v1/${TABLE}?select=section,data`;
    const res = await fetch(endpoint, {
        headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`
        }
    });

    if (!res.ok) {
        throw new Error(`Supabase REST returned ${res.status}: ${await res.text()}`);
    }

    const rows = await res.json();
    if (!Array.isArray(rows) || rows.length === 0) {
        console.log("Supabase portfolio_content is empty — nothing to sync.");
        return;
    }

    const ORDER = [
        "site",
        "home",
        "about",
        "experience",
        "skills",
        "projects",
        "education",
        "achievements",
        "certifications",
        "contact"
    ];

    const map = {};
    for (const row of rows) {
        if (row && row.section) map[row.section] = row.data;
    }

    const ordered = {};
    for (const key of ORDER) {
        if (map[key] !== undefined) ordered[key] = map[key];
    }
    for (const key of Object.keys(map)) {
        if (ordered[key] === undefined) ordered[key] = map[key];
    }

    // 1. Download Supabase-hosted certificate images, PDFs, custom icons, and resume as repo backups
    let filesDownloaded = 0;

    async function syncAsset(url, dir, fallbackExt) {
        if (!url || typeof url !== "string" || !url.startsWith(`${SUPABASE_URL}/storage/`)) return;
        const namePart = url.split("?")[0].split("/").pop();
        const fileName = safeFilename(namePart, fallbackExt);
        const dest = path.join(dir, fileName);
        if (await downloadFileIfRemote(url, dest, SUPABASE_URL)) filesDownloaded++;
    }

    for (const item of ordered.certifications?.items || []) {
        await syncAsset(item.imgUrl, CERT_IMG_DIR, ".png");
        await syncAsset(item.pdfUrl, CERT_PDF_DIR, ".pdf");
        await syncAsset(item.issuerIcon, ICON_DIR, ".png");
    }
    for (const item of ordered.experience?.items || []) {
        await syncAsset(item.certImg, CERT_IMG_DIR, ".png");
        await syncAsset(item.certPdf, CERT_PDF_DIR, ".pdf");
        await syncAsset(item.icon, ICON_DIR, ".png");
    }
    for (const item of ordered.achievements?.items || []) {
        await syncAsset(item.certImg, CERT_IMG_DIR, ".png");
        await syncAsset(item.certPdf, CERT_PDF_DIR, ".pdf");
        await syncAsset(item.icon, ICON_DIR, ".png");
    }
    for (const proj of ordered.projects || []) {
        await syncAsset(proj.imageUrl, CERT_IMG_DIR, ".png");
        await syncAsset(proj.icon, ICON_DIR, ".png");
    }
    for (const cat of ordered.skills || []) {
        await syncAsset(cat.icon, ICON_DIR, ".png");
        for (const sk of cat.items || []) {
            await syncAsset(sk.icon, ICON_DIR, ".png");
        }
    }
    if (ordered.site?.resumeUrl && ordered.site.resumeUrl.startsWith(`${SUPABASE_URL}/storage/`)) {
        if (await downloadFileIfRemote(ordered.site.resumeUrl, RESUME_PATH, SUPABASE_URL)) filesDownloaded++;
    }

    // 2. Write js/default-data.js mirroring live Supabase content
    const header = `/*==========================================================
PORTFOLIO DEFAULT DATA (Auto-synced from Supabase)
Last synced: ${new Date().toISOString().split("T")[0]}
Used as fallback if Supabase is unreachable, and for backups.
Do not edit manually — run Admin Panel or GitHub Actions sync.
==========================================================*/

window.PORTFOLIO_DEFAULTS = `;

    const output = `${header}${JSON.stringify(ordered, null, 4)};\n`;
    const prev = fs.existsSync(DEFAULT_DATA_PATH) ? fs.readFileSync(DEFAULT_DATA_PATH, "utf8") : "";

    // Ignore date-only changes so commits only happen when real content changed
    const stripDate = (s) => s.replace(/Last synced: \d{4}-\d{2}-\d{2}/, "Last synced: DATE");
    if (stripDate(output) !== stripDate(prev)) {
        fs.writeFileSync(DEFAULT_DATA_PATH, output, "utf8");
        console.log("✓ Updated js/default-data.js from Supabase.");
    } else {
        console.log("• js/default-data.js already matches Supabase.");
    }

    console.log(`Done! Sections synced: ${Object.keys(ordered).length}, new/updated asset files: ${filesDownloaded}`);
}

main().catch((err) => {
    console.error("Sync failed:", err.message);
    process.exit(1);
});
