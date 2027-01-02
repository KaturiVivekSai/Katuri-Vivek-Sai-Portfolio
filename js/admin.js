/*==========================================================
VIVEK SAI KATURI PORTFOLIO - CLEAN SUPABASE ADMIN CMS
• Automatic icons from names (zero manual icon inputs)
• Clean collapsible cards (click any row to edit)
• Unified project case studies (project.html?slug=...)
• Supabase Storage uploads + server-side Change Password
==========================================================*/

(function () {
    const SECTIONS = [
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

    const TAB_META = {
        overview: ["Overview & Sync", "Database status, one-click sync, and JSON backups."],
        site: ["Site & Resume", "Brand initials, global resume PDF, social links, and copyright."],
        home: ["Home Page", "Hero headline, typing titles, featured projects, tech stack, and stats."],
        about: ["About Page", "Avatar photo, bio, quick stats, info cards, and focus pillars."],
        experience: ["Experience", "Internships and completion certificates (icons update automatically)."],
        skills: ["Skills", "Categories and skills — syncs with both Skills page and Home orbit."],
        projects: ["Projects", "Every project shares one dynamic case study page (project.html?slug=...)."],
        education: ["Education", "Academic timeline entries and highlights."],
        achievements: ["Achievements", "Hackathon wins, honors, and optional prize certificates."],
        certifications: ["Certifications", "Provider logos are assigned automatically from the issuer or title."],
        contact: ["Contact Page", "Email, phone, social links, and location."],
        media: ["Files & Storage", "Browse, copy links, or delete uploaded images & PDFs in Supabase Storage."],
        security: ["Password & Security", "Change your Supabase Admin password across all devices."]
    };

    let sb = null;
    let currentUser = null;
    let state = deepClone(window.PORTFOLIO_DEFAULTS || {});
    let activeTab = "overview";
    let syncedSections = new Set();
    let dirtySections = new Set();
    let expandedKeys = new Set(); // tracks open accordion card keys like "certifications:0"
    let mediaFiles = [];
    let mediaLoading = false;
    const STORAGE_FOLDERS = ["", "branding", "profile", "resume", "experience", "projects", "achievements", "certifications", "icons", "uploads"];
    const GH_SYNC_TOKEN_KEY = "vsk_gh_sync_token";
    const GH_SYNC_REPO_KEY = "vsk_gh_sync_repo";
    const GH_SYNC_BRANCH_KEY = "vsk_gh_sync_branch";
    const DEFAULT_GH_REPO = "KaturiVivekSai/Katuri-Vivek-Sai-Portfolio";
    const DEFAULT_GH_BRANCH = "main";
    const GH_WORKFLOW_FILE = "sync-supabase.yml";

    const loginView = document.getElementById("admin-login-view");
    const dashView = document.getElementById("admin-dashboard-view");
    const loginWarn = document.getElementById("login-config-warning");
    const loginError = document.getElementById("login-error");
    const loginForm = document.getElementById("admin-login-form");
    const loginBtn = document.getElementById("login-submit-btn");
    const contentArea = document.getElementById("admin-content-area");
    const tabTitleEl = document.getElementById("admin-tab-title");
    const tabSubEl = document.getElementById("admin-tab-subtitle");
    const saveBtn = document.getElementById("admin-save-section-btn");
    const topbarActions = document.querySelector(".admin-topbar-actions");
    const userEmailEl = document.getElementById("admin-user-email");
    const logoutBtn = document.getElementById("admin-logout-btn");
    const toastEl = document.getElementById("admin-toast");

    // Insert subtle unsaved indicator beside Save button
    const unsavedPill = document.createElement("span");
    unsavedPill.id = "unsaved-pill";
    unsavedPill.className = "unsaved-pill hidden";
    unsavedPill.innerHTML = `<span class="unsaved-dot"></span> Unsaved changes`;
    topbarActions?.insertBefore(unsavedPill, saveBtn);

    function deepClone(obj) {
        return JSON.parse(JSON.stringify(obj));
    }

    function esc(str) {
        return String(str ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function slugify(str) {
        return String(str || "")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "") || `project-${Date.now()}`;
    }

    function autoIcon(text, ctx, fallback) {
        if (typeof window.resolveIcon === "function") {
            return window.resolveIcon(text, ctx, fallback);
        }
        return fallback || "ri-star-line";
    }

    function iconHtml(text, ctx, explicit, imgClass = "custom-icon-img") {
        if (typeof window.renderIconHtml === "function") {
            return window.renderIconHtml(text, ctx, explicit, imgClass);
        }
        return `<i class="${esc(autoIcon(text, ctx, explicit))}"></i>`;
    }

    function parseIconValue(raw) {
        if (typeof window.parseIconInput === "function") {
            return window.parseIconInput(raw);
        }
        return String(raw || "").trim();
    }

    function getGhSyncConfig() {
        try {
            return {
                token: localStorage.getItem(GH_SYNC_TOKEN_KEY) || "",
                repo: localStorage.getItem(GH_SYNC_REPO_KEY) || DEFAULT_GH_REPO,
                branch: localStorage.getItem(GH_SYNC_BRANCH_KEY) || DEFAULT_GH_BRANCH
            };
        } catch {
            return { token: "", repo: DEFAULT_GH_REPO, branch: DEFAULT_GH_BRANCH };
        }
    }

    async function triggerGitHubSync(silentIfUnconfigured = true) {
        const { token, repo, branch } = getGhSyncConfig();
        if (!token) {
            if (!silentIfUnconfigured) {
                toast("Add your GitHub token in Overview -> Instant GitHub Sync first.", true);
            }
            return false;
        }
        try {
            const res = await fetch(
                `https://api.github.com/repos/${repo}/actions/workflows/${GH_WORKFLOW_FILE}/dispatches`,
                {
                    method: "POST",
                    headers: {
                        Accept: "application/vnd.github+json",
                        Authorization: `Bearer ${token}`,
                        "X-GitHub-Api-Version": "2022-11-28",
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ ref: branch })
                }
            );
            if (res.status === 204) {
                return true;
            }
            const errTxt = await res.text();
            console.warn("GitHub sync dispatch failed:", res.status, errTxt);
            if (!silentIfUnconfigured) toast(`GitHub sync failed (${res.status}). Check token scope.`, true);
            return false;
        } catch (err) {
            console.warn("GitHub sync error:", err);
            if (!silentIfUnconfigured) toast(`GitHub sync error: ${err.message}`, true);
            return false;
        }
    }

    function toast(msg, isError = false) {
        toastEl.textContent = msg;
        toastEl.classList.toggle("error", Boolean(isError));
        toastEl.classList.add("show");
        clearTimeout(toast._t);
        toast._t = setTimeout(() => toastEl.classList.remove("show"), 3000);
    }

    function updateUnsavedUI() {
        const isDirty = SECTIONS.includes(activeTab) && dirtySections.has(activeTab);
        unsavedPill.classList.toggle("hidden", !isDirty);
    }

    function markDirty(section) {
        if (SECTIONS.includes(section)) {
            dirtySections.add(section);
            updateUnsavedUI();
        }
    }

    function getByPath(obj, path) {
        return path.split(".").reduce((acc, k) => (acc == null ? undefined : acc[k]), obj);
    }

    function setByPath(obj, path, value) {
        const keys = path.split(".");
        let cur = obj;
        for (let i = 0; i < keys.length - 1; i++) {
            const k = keys[i];
            if (cur[k] == null) cur[k] = /^\d+$/.test(keys[i + 1]) ? [] : {};
            cur = cur[k];
        }
        cur[keys[keys.length - 1]] = value;
    }

    function moveArrayItem(arr, idx, dir) {
        const target = idx + dir;
        if (!Array.isArray(arr) || target < 0 || target >= arr.length) return false;
        const [item] = arr.splice(idx, 1);
        arr.splice(target, 0, item);
        return true;
    }

    function clearPortfolioCache() {
        try { sessionStorage.removeItem("vsk_portfolio_cache_v1"); } catch {}
    }

    function showLoginError(msg) {
        loginError.textContent = msg;
        loginError.classList.remove("hidden");
    }

    function clearLoginError() {
        loginError.textContent = "";
        loginError.classList.add("hidden");
    }

    /*========================
    AUTO-ASSIGN ICONS BEFORE SAVING
    =========================*/

    function syncAutoIcons(section) {
        // Respect any custom icon/logo explicitly set by the user (only fill blanks automatically!)
        if (section === "certifications" && Array.isArray(state.certifications?.items)) {
            state.certifications.items.forEach((item) => {
                if (!String(item.issuerIcon || "").trim()) {
                    item.issuerIcon = autoIcon(`${item.issuer || ""} ${item.title || ""}`, "issuer", "");
                }
                if (!item.verifyLabel) item.verifyLabel = "Verify Credential";
            });
        }
        if (section === "skills" && Array.isArray(state.skills)) {
            state.skills.forEach((cat, idx) => {
                if (!cat.id) cat.id = slugify(cat.title || `cat-${idx}`);
                if (!String(cat.icon || "").trim()) {
                    cat.icon = autoIcon(cat.title || cat.id, "skillCategory", "");
                }
                cat.accent = typeof window.resolveSkillCategoryAccent === "function"
                    ? window.resolveSkillCategoryAccent(cat.title || cat.id, idx)
                    : "#3b82f6";
                (cat.items || []).forEach((it) => {
                    if (!String(it.icon || "").trim()) {
                        it.icon = autoIcon(`${it.name || ""} ${it.tag || ""}`, "skill", "");
                    }
                    if (!it.short) it.short = it.name;
                });
            });
        }
        if (section === "projects" && Array.isArray(state.projects)) {
            state.projects.forEach((p) => {
                p.legacyPage = "";
                if (!p.slug) p.slug = slugify(p.title);
                if (!String(p.icon || "").trim()) {
                    p.icon = autoIcon(`${p.title || ""} ${p.badge || ""} ${(p.tech || []).join(" ")}`, "project", "");
                }
                if (!p.detailTech || !p.detailTech.length) p.detailTech = [...(p.tech || [])];
                if (!p.homeSummary) p.homeSummary = p.summary || "";
            });
        }
        if (section === "achievements" && Array.isArray(state.achievements?.items)) {
            state.achievements.items.forEach((item) => {
                if (!String(item.icon || "").trim()) {
                    item.icon = autoIcon(`${item.title || ""} ${item.categoryLabel || ""} ${item.prizeBadge || ""}`, "achievement", "");
                }
                item.badgeIcon = autoIcon(item.prizeBadge || item.title, "badge", "");
                item.metaIcon = autoIcon(item.metaNote || item.title, "meta", "");
                item.accent = typeof window.resolveAchievementAccent === "function"
                    ? window.resolveAchievementAccent(item.category, item.title)
                    : "#60a5fa";
                if (!item.categoryLabel) {
                    item.categoryLabel = item.category === "academic" ? "Academic" : item.category === "coding" ? "Coding" : "Hackathon";
                }
            });
        }
        if (section === "about") {
            (state.about?.infoCards || []).forEach((c) => {
                if (!String(c.icon || "").trim()) {
                    c.icon = autoIcon(c.title, "info", "");
                }
            });
            (state.about?.pillars || []).forEach((p) => {
                if (!String(p.icon || "").trim()) {
                    p.icon = autoIcon(p.title, "pillar", "");
                }
            });
        }
    }

    /*========================
    FIELD & ACCORDION BUILDERS
    =========================*/

    function inputField(label, path, opts = {}) {
        const val = opts.value !== undefined ? opts.value : (getByPath(state, path) ?? "");
        const hint = opts.hint ? `<small>${opts.hint}</small>` : "";
        return `
            <div class="a-field">
                <label>${esc(label)}</label>
                <input type="${esc(opts.type || "text")}" class="a-input" data-path="${esc(path)}" ${opts.mode ? `data-mode="${esc(opts.mode)}"` : ""} value="${esc(val)}" placeholder="${esc(opts.placeholder || "")}">
                ${hint}
            </div>`;
    }

    function textareaField(label, path, opts = {}) {
        const raw = opts.value !== undefined ? opts.value : getByPath(state, path);
        const val = opts.mode === "lines" || opts.mode === "csv"
            ? (Array.isArray(raw) ? raw.join(opts.mode === "lines" ? "\n" : ", ") : (raw ?? ""))
            : (raw ?? "");
        const hint = opts.hint ? `<small>${opts.hint}</small>` : "";
        return `
            <div class="a-field">
                <label>${esc(label)}</label>
                <textarea class="a-textarea" data-path="${esc(path)}" ${opts.mode ? `data-mode="${esc(opts.mode)}"` : ""} placeholder="${esc(opts.placeholder || "")}" ${opts.rows ? `rows="${opts.rows}"` : ""}>${esc(val)}</textarea>
                ${hint}
            </div>`;
    }

    function selectField(label, path, options) {
        const val = getByPath(state, path) ?? "";
        return `
            <div class="a-field">
                <label>${esc(label)}</label>
                <select class="a-select" data-path="${esc(path)}">
                    ${options.map((o) => `<option value="${esc(o.value)}" ${String(val) === String(o.value) ? "selected" : ""}>${esc(o.label)}</option>`).join("")}
                </select>
            </div>`;
    }

    function uploadField(label, path, opts = {}) {
        const val = getByPath(state, path) ?? "";
        const accept = opts.accept || "image/*";
        const folder = opts.folder || "uploads";
        const isImage = accept.includes("image");
        const isPdf = accept.includes("pdf");
        const previewHtml = val
            ? `<div class="a-upload-preview">
                ${isImage && !/\.pdf(\?|$)/i.test(val) ? `<img src="${esc(val)}" alt="Preview" onerror="this.style.display='none'">` : ""}
                <a href="${esc(val)}" target="_blank" rel="noopener noreferrer">${isPdf ? "Open current PDF ↗" : "Preview current file ↗"}</a>
               </div>`
            : "";

        return `
            <div class="a-field">
                <label>${esc(label)}</label>
                <div class="a-upload-row">
                    <input type="text" class="a-input" data-path="${esc(path)}" value="${esc(val)}" placeholder="Paste URL or click Upload →">
                    <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-upload-target="${esc(path)}" data-upload-folder="${esc(folder)}" data-upload-accept="${esc(accept)}">
                        <i class="ri-upload-cloud-2-line"></i> Upload
                    </button>
                    ${val ? `
                    <button type="button" class="a-btn a-btn-danger a-btn-sm" title="Remove file" data-clear-file="${esc(path)}">
                        <i class="ri-delete-bin-line"></i> Remove
                    </button>` : ""}
                </div>
                ${previewHtml}
                ${opts.hint ? `<small>${opts.hint}</small>` : ""}
            </div>`;
    }

    function customIconField(label, path, autoText, ctx) {
        const val = getByPath(state, path) ?? "";
        const previewHtml = iconHtml(autoText, ctx, val, "custom-icon-img");
        return `
            <div class="a-field">
                <label>${esc(label)}</label>
                <div class="a-icon-row">
                    <span class="a-icon-preview" data-icon-preview="${esc(path)}" title="Live icon preview">${previewHtml}</span>
                    <input type="text" class="a-input" data-path="${esc(path)}" data-mode="icon" data-icon-ctx="${esc(ctx)}" value="${esc(val)}" placeholder="Auto if blank — or paste bi bi-award, ri-star-line, or image URL">
                    <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-upload-target="${esc(path)}" data-upload-folder="icons" data-upload-accept="image/*" title="Upload custom PNG/SVG logo">
                        <i class="ri-upload-cloud-2-line"></i>
                    </button>
                    ${val ? `<button type="button" class="a-btn a-btn-ghost a-btn-icon" title="Reset to Auto Icon" data-reset-icon="${esc(path)}"><i class="ri-refresh-line"></i></button>` : ""}
                </div>
                <small>Supports <strong>Bootstrap Icons</strong> (e.g. <code>bi bi-microsoft</code> or full <code>&lt;i class="..."&gt;&lt;/i&gt;</code>), <strong>RemixIcon</strong> (<code>ri-award-line</code>), or uploaded PNG/SVG logo URL.</small>
            </div>`;
    }

    function accordionCard({ key, listPath, index, icon, iconHtmlStr, title, subtitle, bodyHtml }) {
        const isOpen = expandedKeys.has(key);
        return `
            <div class="a-item-card ${isOpen ? "open" : ""}" data-acc-card="${esc(key)}" data-drag-list="${esc(listPath)}" data-drag-index="${index}">
                <div class="a-item-head" data-acc-toggle="${esc(key)}">
                    <div class="a-item-main">
                        <span class="a-drag-handle" draggable="true" title="Drag to reorder" aria-label="Drag to reorder" data-drag-handle data-stop-toggle><i class="ri-draggable"></i></span>
                        <span class="a-auto-icon" data-icon-slot="${esc(key)}" title="Icon / Logo">${iconHtmlStr || `<i class="${esc(icon)}"></i>`}</span>
                        <div class="a-item-meta">
                            <div class="a-item-title">${esc(title || "Untitled")}</div>
                            ${subtitle ? `<div class="a-item-sub">${esc(subtitle)}</div>` : ""}
                        </div>
                    </div>
                    <div class="a-item-actions" data-stop-toggle>
                        <button type="button" class="a-btn a-btn-ghost a-btn-icon" title="Move up" data-move="${esc(listPath)}" data-index="${index}" data-dir="-1"><i class="ri-arrow-up-s-line"></i></button>
                        <button type="button" class="a-btn a-btn-ghost a-btn-icon" title="Move down" data-move="${esc(listPath)}" data-index="${index}" data-dir="1"><i class="ri-arrow-down-s-line"></i></button>
                        <button type="button" class="a-btn a-btn-danger a-btn-icon" title="Delete (also removes from Supabase)" data-remove="${esc(listPath)}" data-index="${index}"><i class="ri-delete-bin-line"></i></button>
                        <button type="button" class="a-btn a-btn-ghost a-btn-icon" title="${isOpen ? "Collapse" : "Edit"}" data-acc-toggle="${esc(key)}"><i class="ri-arrow-down-s-line a-chevron"></i></button>
                    </div>
                </div>
                ${isOpen ? `<div class="a-item-body">${bodyHtml}</div>` : ""}
            </div>`;
    }

    function reorderList(listPath, fromIdx, toIdx) {
        const arr = getByPath(state, listPath);
        if (!Array.isArray(arr)) return false;
        if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= arr.length || toIdx >= arr.length) return false;

        const [moved] = arr.splice(fromIdx, 1);
        arr.splice(toIdx, 0, moved);

        // Keep expanded accordion state attached to the same logical item
        const prefix = ADD_ACC_PREFIX[listPath];
        if (prefix) {
            const nextKeys = new Set();
            expandedKeys.forEach((k) => {
                if (!k.startsWith(`${prefix}:`)) {
                    nextKeys.add(k);
                    return;
                }
                const oldIdx = Number(k.slice(prefix.length + 1));
                if (oldIdx === fromIdx) nextKeys.add(`${prefix}:${toIdx}`);
                else if (fromIdx < toIdx && oldIdx > fromIdx && oldIdx <= toIdx) nextKeys.add(`${prefix}:${oldIdx - 1}`);
                else if (fromIdx > toIdx && oldIdx >= toIdx && oldIdx < fromIdx) nextKeys.add(`${prefix}:${oldIdx + 1}`);
                else nextKeys.add(k);
            });
            expandedKeys = nextKeys;
        }
        return true;
    }

    /*========================
    SUPABASE OPERATIONS
    =========================*/

    async function verifyAdmin(user) {
        if (!sb || !user) return false;
        const adminTable = window.SUPABASE_CONFIG?.adminTable || "admin_users";
        const { data, error } = await sb
            .from(adminTable)
            .select("user_id")
            .eq("user_id", user.id)
            .maybeSingle();
        if (error) {
            console.error("Admin check error:", error);
            return false;
        }
        return Boolean(data && data.user_id === user.id);
    }

    async function loadRemoteData() {
        const table = window.SUPABASE_CONFIG?.contentTable || "portfolio_content";
        const { data, error } = await sb.from(table).select("section, data");
        if (error) {
            toast(`Failed to load: ${error.message}`, true);
            return;
        }
        state = deepClone(window.PORTFOLIO_DEFAULTS || {});
        syncedSections = new Set();
        dirtySections = new Set();

        (data || []).forEach((row) => {
            if (!row || !row.section) return;
            syncedSections.add(row.section);
            if (Array.isArray(row.data)) {
                state[row.section] = row.data;
            } else if (row.data && typeof row.data === "object" && state[row.section] && typeof state[row.section] === "object" && !Array.isArray(state[row.section])) {
                state[row.section] = { ...state[row.section], ...row.data };
            } else {
                state[row.section] = row.data;
            }
        });
    }

    function applyAdminFavicon(url) {
        if (!url) return;
        const head = document.head || document.getElementsByTagName("head")[0];
        if (!head) return;
        head.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]').forEach((el) => el.remove());
        const link = document.createElement("link");
        link.rel = "icon";
        link.href = url;
        head.appendChild(link);
    }

    async function saveSection(section) {
        if (!SECTIONS.includes(section)) return;
        const table = window.SUPABASE_CONFIG?.contentTable || "portfolio_content";

        syncAutoIcons(section);
        if (section === "site" && state.site?.email) {
            state.site.gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(state.site.email.trim())}`;
        }

        saveBtn.disabled = true;
        const prev = saveBtn.innerHTML;
        saveBtn.innerHTML = `<i class="ri-loader-4-line"></i> Saving…`;

        try {
            const { error } = await sb.from(table).upsert({ section, data: state[section] }, { onConflict: "section" });
            if (error) throw error;
            syncedSections.add(section);
            dirtySections.delete(section);
            clearPortfolioCache();
            updateUnsavedUI();
            if (section === "site" && state.site?.faviconUrl) {
                applyAdminFavicon(state.site.faviconUrl);
            }
            const ghTriggered = await triggerGitHubSync(true);
            toast(ghTriggered
                ? `Published "${section}" to Supabase & triggered instant GitHub sync!`
                : `Published "${section}" live to Supabase!`);
        } catch (err) {
            toast(`Save failed: ${err.message || err}`, true);
        } finally {
            saveBtn.disabled = false;
            saveBtn.innerHTML = prev;
        }
    }

    async function pushAllSections(dataObj) {
        SECTIONS.forEach((s) => syncAutoIcons(s));
        const table = window.SUPABASE_CONFIG?.contentTable || "portfolio_content";
        const rows = SECTIONS.map((sec) => ({ section: sec, data: dataObj[sec] }));
        const { error } = await sb.from(table).upsert(rows, { onConflict: "section" });
        if (error) throw error;
        SECTIONS.forEach((s) => syncedSections.add(s));
        dirtySections.clear();
        clearPortfolioCache();
        updateUnsavedUI();
        await triggerGitHubSync(true);
    }

    function extractStoragePath(publicUrl) {
        const bucket = window.SUPABASE_CONFIG?.storageBucket || "portfolio-assets";
        const urlStr = String(publicUrl || "");
        const patterns = [
            `/storage/v1/object/public/${bucket}/`,
            `/storage/v1/object/authenticated/${bucket}/`,
            `/storage/v1/object/sign/${bucket}/`,
            `/storage/v1/object/${bucket}/`
        ];
        for (const marker of patterns) {
            const idx = urlStr.indexOf(marker);
            if (idx !== -1) {
                return decodeURIComponent(urlStr.slice(idx + marker.length).split("?")[0]);
            }
        }
        return null;
    }

    function collectStoragePathsFromValue(val, out = new Set()) {
        if (!val) return out;
        if (typeof val === "string") {
            const p = extractStoragePath(val);
            if (p) out.add(p);
        } else if (Array.isArray(val)) {
            val.forEach((v) => collectStoragePathsFromValue(v, out));
        } else if (typeof val === "object") {
            Object.values(val).forEach((v) => collectStoragePathsFromValue(v, out));
        }
        return out;
    }

    async function deleteStoragePath(storagePath) {
        const bucket = window.SUPABASE_CONFIG?.storageBucket || "portfolio-assets";
        const { data, error } = await sb.storage.from(bucket).remove([storagePath]);
        if (error) throw error;
        return data;
    }

    async function listAllStorageFiles() {
        const bucket = window.SUPABASE_CONFIG?.storageBucket || "portfolio-assets";
        const all = [];
        for (const folder of STORAGE_FOLDERS) {
            const { data, error } = await sb.storage.from(bucket).list(folder, {
                limit: 100,
                sortBy: { column: "created_at", order: "desc" }
            });
            if (error || !Array.isArray(data)) continue;
            data.forEach((entry) => {
                // Skip virtual folder placeholders
                if (!entry || !entry.name || entry.id === null) return;
                const fullPath = folder ? `${folder}/${entry.name}` : entry.name;
                const { data: pub } = sb.storage.from(bucket).getPublicUrl(fullPath);
                all.push({
                    name: entry.name,
                    folder: folder || "root",
                    path: fullPath,
                    url: pub?.publicUrl || "",
                    size: entry.metadata?.size || 0,
                    mimetype: entry.metadata?.mimetype || "",
                    createdAt: entry.created_at || ""
                });
            });
        }
        return all;
    }

    function formatBytes(bytes) {
        if (!bytes) return "—";
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    }

    async function deleteSectionFromDb(section) {
        const table = window.SUPABASE_CONFIG?.contentTable || "portfolio_content";
        const { error } = await sb.from(table).delete().eq("section", section);
        if (error) throw error;
        syncedSections.delete(section);
        dirtySections.delete(section);
        state[section] = deepClone(window.PORTFOLIO_DEFAULTS?.[section] ?? {});
        clearPortfolioCache();
        await triggerGitHubSync(true);
    }

    async function uploadFileToSupabase(file, folder) {
        const bucket = window.SUPABASE_CONFIG?.storageBucket || "portfolio-assets";
        const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
        const base = slugify(file.name.replace(/\.[^/.]+$/, "")).slice(0, 48);
        const path = `${folder}/${Date.now()}-${base}.${ext}`;

        const { error } = await sb.storage.from(bucket).upload(path, file, {
            cacheControl: "3600",
            upsert: false,
            contentType: file.type || undefined
        });
        if (error) throw error;
        const { data } = sb.storage.from(bucket).getPublicUrl(path);
        return data?.publicUrl || "";
    }

    /*========================
    TAB RENDERERS (Clean & Uncluttered)
    =========================*/

    function renderOverview() {
        const skillCount = (state.skills || []).reduce((acc, c) => acc + (c.items?.length || 0), 0);
        const missingCount = SECTIONS.length - syncedSections.size;

        return `
            <div class="a-stats-row">
                <div class="a-stat-card"><strong>${syncedSections.size}/${SECTIONS.length}</strong><span>Sections Live</span></div>
                <div class="a-stat-card"><strong>${(state.projects || []).length}</strong><span>Projects</span></div>
                <div class="a-stat-card"><strong>${(state.certifications?.items || []).length}</strong><span>Certifications</span></div>
                <div class="a-stat-card"><strong>${skillCount}</strong><span>Skills</span></div>
            </div>

            ${missingCount > 0 ? `
                <div class="admin-alert warn">
                    ${missingCount} section(s) aren't in Supabase yet. Click <strong>Sync Current Data to Supabase</strong> below to publish everything.
                </div>` : `
                <div class="admin-alert success">
                    All ${SECTIONS.length} sections are live in Supabase. Icons for companies, skills, projects, and achievements are assigned automatically.
                </div>`}

            <div class="a-panel">
                <div class="a-panel-head"><h2>Instant GitHub Sync (No 6-Hour Delay)</h2></div>
                ${(() => {
                    const gh = getGhSyncConfig();
                    const connected = Boolean(gh.token);
                    return `
                        <div class="a-gh-row">
                            <span class="a-gh-pill ${connected ? "on" : "off"}">
                                <i class="${connected ? "ri-checkbox-circle-line" : "ri-time-line"}"></i>
                                ${connected ? "Instant Auto-Sync Active (runs on every Save & Delete)" : "Not connected — add a GitHub token once for instant sync"}
                            </span>
                            <button type="button" class="a-btn a-btn-primary a-btn-sm" id="btn-gh-sync-now"><i class="ri-github-fill"></i> Sync to GitHub Now</button>
                        </div>
                        <div class="a-grid-3">
                            <div class="a-field">
                                <label>GitHub Repository</label>
                                <input id="gh-sync-repo" class="a-input" value="${esc(gh.repo)}" placeholder="owner/repo">
                            </div>
                            <div class="a-field">
                                <label>Branch</label>
                                <input id="gh-sync-branch" class="a-input" value="${esc(gh.branch)}" placeholder="main">
                            </div>
                            <div class="a-field">
                                <label>Fine-Grained GitHub Token (Stored only in this browser)</label>
                                <input id="gh-sync-token" type="password" class="a-input" value="${esc(gh.token)}" placeholder="github_pat_...">
                            </div>
                        </div>
                        <div style="display:flex;flex-wrap:wrap;gap:8px;">
                            <button type="button" class="a-btn a-btn-secondary a-btn-sm" id="btn-save-gh-sync"><i class="ri-save-line"></i> Save Token Locally</button>
                            ${connected ? `<button type="button" class="a-btn a-btn-danger a-btn-sm" id="btn-clear-gh-sync"><i class="ri-close-line"></i> Remove Token</button>` : ""}
                        </div>
                        <small style="display:block;color:var(--muted);margin-top:10px;line-height:1.6;">
                            Create a Fine-grained PAT at <strong>GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens</strong> with repository access to <code>${esc(gh.repo)}</code> and <strong>Actions: Read and write</strong> permission. It stays strictly in your browser's <code>localStorage</code> and triggers <code>.github/workflows/sync-supabase.yml</code> immediately (~20s) on every save, upload, or delete.
                        </small>`;
                })()}
            </div>

            <div class="a-panel">
                <div class="a-panel-head"><h2>Database &amp; Backups</h2></div>
                <div style="display:flex;flex-wrap:wrap;gap:10px;">
                    <button type="button" class="a-btn a-btn-primary" id="btn-sync-all"><i class="ri-upload-cloud-line"></i> Sync Current Data to Supabase</button>
                    <button type="button" class="a-btn a-btn-secondary" id="btn-download-default-js"><i class="ri-file-code-line"></i> Download default-data.js</button>
                    <button type="button" class="a-btn a-btn-secondary" id="btn-export-json"><i class="ri-download-2-line"></i> Export Backup JSON</button>
                    <button type="button" class="a-btn a-btn-secondary" id="btn-import-json"><i class="ri-file-upload-line"></i> Import JSON Backup</button>
                    <button type="button" class="a-btn a-btn-danger" id="btn-reset-defaults"><i class="ri-refresh-line"></i> Reset Draft</button>
                </div>
                <small style="display:block;color:var(--muted);margin-top:12px;line-height:1.6;">
                    Automatic backup sync mirrors Supabase into <code>js/default-data.js</code> and downloads uploaded certificates, icons, and resume PDFs into <code>assets/</code>. Once your token above is saved, every change updates both Supabase <strong>and</strong> GitHub immediately.
                </small>
            </div>

            <div class="a-panel">
                <div class="a-panel-head"><h2>Database Sections (<code>portfolio_content</code>)</h2></div>
                <table class="a-table">
                    <thead>
                        <tr>
                            <th>Section</th>
                            <th>Status</th>
                            <th style="text-align:right;">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${SECTIONS.map((sec) => {
                            const live = syncedSections.has(sec);
                            return `
                                <tr>
                                    <td style="font-weight:600;color:#f1f5f9;">${esc(sec)}</td>
                                    <td><span class="a-status-pill ${live ? "live" : "local"}">${live ? "● Live in Supabase" : "○ Not in DB"}</span></td>
                                    <td style="text-align:right;">
                                        <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-jump-tab="${esc(sec)}"><i class="ri-edit-line"></i> Edit</button>
                                        ${live ? `<button type="button" class="a-btn a-btn-danger a-btn-sm" data-delete-db-section="${esc(sec)}"><i class="ri-delete-bin-line"></i> Delete</button>` : ""}
                                    </td>
                                </tr>`;
                        }).join("")}
                    </tbody>
                </table>
            </div>`;
    }

    function renderSite() {
        return `
            <div class="a-panel">
                <div class="a-panel-head"><h2>Brand, Favicon &amp; Resume</h2></div>
                <div class="a-grid-3">
                    ${inputField("Full Name", "site.name")}
                    ${inputField("Logo First Part", "site.brandPrefix")}
                    ${inputField("Logo Second Part", "site.brandSuffix")}
                </div>
                <div class="a-grid-2">
                    ${inputField("Role / Title", "site.role")}
                    ${inputField("Location", "site.location")}
                </div>
                ${uploadField("Favicon / Title-Bar Logo (Updates tab icon across all pages)", "site.faviconUrl", {
                    accept: "image/*",
                    folder: "branding",
                    hint: "Tip: Use a square PNG/ICO/SVG logo. Hard-refresh (Ctrl+Shift+R) if your browser caches the old tab icon."
                })}
                ${state.about?.avatarUrl && state.about.avatarUrl !== state.site?.faviconUrl ? `
                    <div style="margin:-6px 0 16px;">
                        <button type="button" class="a-btn a-btn-secondary a-btn-sm" id="btn-use-avatar-as-favicon">
                            <i class="ri-image-add-line"></i> Use My Uploaded About Avatar as Favicon
                        </button>
                    </div>` : ""}
                ${uploadField("Resume PDF (Updates all Resume buttons)", "site.resumeUrl", { accept: "application/pdf", folder: "resume" })}
            </div>

            <div class="a-panel">
                <div class="a-panel-head"><h2>Social Links &amp; Footer</h2></div>
                <div class="a-grid-2">
                    ${inputField("GitHub URL", "site.githubUrl", { type: "url" })}
                    ${inputField("LinkedIn URL", "site.linkedinUrl", { type: "url" })}
                    ${inputField("Email Address", "site.email", { type: "email" })}
                    ${inputField("Phone Number", "site.phone")}
                </div>
                ${inputField("Copyright Text", "site.copyright")}
            </div>`;
    }

    function renderHome() {
        const stats = state.home?.stats || [];
        return `
            <div class="a-panel">
                <div class="a-panel-head"><h2>Hero</h2></div>
                <div class="a-grid-3">
                    ${inputField("Top Tag", "home.tag")}
                    ${inputField("Greeting", "home.greeting")}
                    ${inputField("Highlighted Name", "home.highlightName")}
                </div>
                ${textareaField("Typing Titles (one per line)", "home.typingWords", { mode: "lines", rows: 3 })}
                ${textareaField("Intro Bio", "home.bio", { rows: 3 })}
            </div>

            <div class="a-panel">
                <div class="a-panel-head"><h2>Featured Projects &amp; Tech Stack</h2></div>
                ${textareaField("Featured Project Slugs (comma-separated)", "home.featuredSlugs", {
                    mode: "csv",
                    rows: 1,
                    hint: `Available: ${(state.projects || []).map((p) => p.slug).join(", ")}`
                })}
                ${textareaField("Tech Stack Preview (comma-separated)", "home.techStack", { mode: "csv", rows: 2 })}
            </div>

            <div class="a-panel">
                <div class="a-panel-head">
                    <h2>Highlight Stats</h2>
                    <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-add="home.stats" data-template="stat"><i class="ri-add-line"></i> Add</button>
                </div>
                ${inputField("Stats Heading", "home.statsHeading")}
                ${stats.map((s, i) => `
                    <div class="a-stat-edit-row">
                        <input class="a-input" placeholder="Value (e.g. 9.51)" data-path="home.stats.${i}.value" value="${esc(s.value)}">
                        <input class="a-input" placeholder="Label (e.g. CGPA)" data-path="home.stats.${i}.label" value="${esc(s.label)}">
                        <button type="button" class="a-btn a-btn-danger a-btn-icon" data-remove="home.stats" data-index="${i}"><i class="ri-delete-bin-line"></i></button>
                    </div>`).join("")}
            </div>

            <div class="a-panel">
                <div class="a-panel-head"><h2>Bottom Call to Action</h2></div>
                <div class="a-grid-2">
                    ${inputField("Heading", "home.ctaHeading")}
                    ${inputField("Subtitle", "home.ctaSubtitle")}
                </div>
            </div>`;
    }

    function renderAbout() {
        const quickStats = state.about?.quickStats || [];
        const infoCards = state.about?.infoCards || [];
        const pillars = state.about?.pillars || [];

        return `
            <div class="a-panel">
                <div class="a-panel-head"><h2>Profile &amp; Bio</h2></div>
                ${uploadField("Avatar Image", "about.avatarUrl", { accept: "image/*", folder: "profile" })}
                <div class="a-grid-3">
                    ${inputField("Name", "about.profileName")}
                    ${inputField("Role", "about.role")}
                    ${inputField("Location", "about.location")}
                </div>
                <div class="a-grid-2">
                    ${inputField("Heading Start", "about.heading")}
                    ${inputField("Heading Highlight", "about.headingHighlight")}
                </div>
                ${textareaField("Bio Paragraphs (blank line between paragraphs)", "about.paragraphs", {
                    value: (state.about?.paragraphs || []).join("\n\n"),
                    mode: "paragraphs",
                    rows: 5,
                    hint: "Use **text** for bold emphasis."
                })}
            </div>

            <div class="a-panel">
                <div class="a-panel-head">
                    <h2>Quick Stats</h2>
                    <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-add="about.quickStats" data-template="stat"><i class="ri-add-line"></i> Add</button>
                </div>
                ${quickStats.map((s, i) => `
                    <div class="a-stat-edit-row">
                        <input class="a-input" placeholder="Value" data-path="about.quickStats.${i}.value" value="${esc(s.value)}">
                        <input class="a-input" placeholder="Label" data-path="about.quickStats.${i}.label" value="${esc(s.label)}">
                        <button type="button" class="a-btn a-btn-danger a-btn-icon" data-remove="about.quickStats" data-index="${i}"><i class="ri-delete-bin-line"></i></button>
                    </div>`).join("")}
            </div>

            <div class="a-panel">
                <div class="a-panel-head">
                    <h2>Info Cards</h2>
                    <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-add="about.infoCards" data-template="infoCard"><i class="ri-add-line"></i> Add Card</button>
                </div>
                <span class="a-tip"><i class="ri-sparkling-line"></i> Icons are picked automatically from each card title.</span>
                <div class="a-list">
                    ${infoCards.map((c, i) => accordionCard({
                        key: `info:${i}`,
                        listPath: "about.infoCards",
                        index: i,
                        iconHtmlStr: iconHtml(c.title, "info", c.icon, "custom-icon-img"),
                        title: c.title || "Info Card",
                        subtitle: (c.text || "").slice(0, 70),
                        bodyHtml: `
                            ${inputField("Title", `about.infoCards.${i}.title`)}
                            ${customIconField("Custom Icon / Logo (optional)", `about.infoCards.${i}.icon`, c.title, "info")}
                            ${textareaField("Description (supports **bold**)", `about.infoCards.${i}.text`, { rows: 2 })}
                        `
                    })).join("")}
                </div>
            </div>

            <div class="a-panel">
                <div class="a-panel-head">
                    <h2>Focus Pillars</h2>
                    <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-add="about.pillars" data-template="pillar"><i class="ri-add-line"></i> Add Pillar</button>
                </div>
                <div class="a-list">
                    ${pillars.map((p, i) => accordionCard({
                        key: `pillar:${i}`,
                        listPath: "about.pillars",
                        index: i,
                        iconHtmlStr: iconHtml(p.title, "pillar", p.icon, "custom-icon-img"),
                        title: p.title || "Pillar",
                        subtitle: (p.text || "").slice(0, 70),
                        bodyHtml: `
                            ${inputField("Title", `about.pillars.${i}.title`)}
                            ${customIconField("Custom Icon / Logo (optional)", `about.pillars.${i}.icon`, p.title, "pillar")}
                            ${textareaField("Description", `about.pillars.${i}.text`, { rows: 2 })}
                        `
                    })).join("")}
                </div>
            </div>`;
    }

    function renderExperience() {
        const items = state.experience?.items || [];
        return `
            <div class="a-panel">
                <div class="a-panel-head">
                    <h2>Experience &amp; Internships (${items.length})</h2>
                    <button type="button" class="a-btn a-btn-primary a-btn-sm" data-add="experience.items" data-template="experience"><i class="ri-add-line"></i> Add Experience</button>
                </div>
                <div class="a-list">
                    ${items.map((item, i) => accordionCard({
                        key: `exp:${i}`,
                        listPath: "experience.items",
                        index: i,
                        iconHtmlStr: iconHtml(`${item.title || ""} ${item.company || ""}`, "experience", item.icon, "custom-icon-img"),
                        title: item.title || "New Role",
                        subtitle: [item.company, item.date].filter(Boolean).join(" · "),
                        bodyHtml: `
                            <div class="a-grid-3">
                                ${inputField("Role / Title", `experience.items.${i}.title`)}
                                ${inputField("Company", `experience.items.${i}.company`)}
                                ${inputField("Date Range", `experience.items.${i}.date`)}
                            </div>
                            ${customIconField("Custom Icon / Company Logo (optional)", `experience.items.${i}.icon`, `${item.title || ""} ${item.company || ""}`, "experience")}
                            ${textareaField("Description", `experience.items.${i}.description`, { rows: 2 })}
                            ${textareaField("Key Points (one per line, supports **bold**)", `experience.items.${i}.bullets`, { mode: "lines", rows: 4 })}
                            <div class="a-grid-2">
                                ${uploadField("Certificate Image (optional)", `experience.items.${i}.certImg`, { accept: "image/*", folder: "experience" })}
                                ${uploadField("Certificate PDF (optional)", `experience.items.${i}.certPdf`, { accept: "application/pdf", folder: "experience" })}
                            </div>
                        `
                    })).join("")}
                </div>
            </div>`;
    }

    function renderSkills() {
        const categories = state.skills || [];
        return `
            <div class="a-panel">
                <div class="a-panel-head">
                    <h2>Skill Categories (${categories.length})</h2>
                    <button type="button" class="a-btn a-btn-primary a-btn-sm" data-add="skills" data-template="skillCategory"><i class="ri-add-line"></i> Add Category</button>
                </div>
                <span class="a-tip"><i class="ri-sparkling-line"></i> Skill &amp; category symbols are picked automatically from their names and also feed the Home page 5s orbit.</span>
                <div class="a-list">
                    ${categories.map((cat, ci) => accordionCard({
                        key: `skillcat:${ci}`,
                        listPath: "skills",
                        index: ci,
                        iconHtmlStr: iconHtml(cat.title || cat.id, "skillCategory", cat.icon, "custom-icon-img"),
                        title: cat.title || "New Category",
                        subtitle: `${(cat.items || []).length} skill(s) · ${(cat.items || []).slice(0, 5).map((x) => x.name).join(", ")}`,
                        bodyHtml: `
                            <div class="a-grid-2">
                                ${inputField("Category Name", `skills.${ci}.title`)}
                                ${inputField("Short Summary", `skills.${ci}.summary`)}
                            </div>
                            ${customIconField("Custom Category Icon / Logo (optional)", `skills.${ci}.icon`, cat.title || cat.id, "skillCategory")}
                            <div class="a-panel-head" style="margin:8px 0 10px;">
                                <label style="font-size:12px;font-weight:600;color:#94a3b8;text-transform:uppercase;">Skills</label>
                                <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-add="skills.${ci}.items" data-template="skillItem"><i class="ri-add-line"></i> Add Skill</button>
                            </div>
                            ${(cat.items || []).map((it, si) => `
                                <div class="a-subitem" data-drag-list="skills.${ci}.items" data-drag-index="${si}">
                                    <span class="a-drag-handle" draggable="true" title="Drag to reorder skill" data-drag-handle><i class="ri-draggable"></i></span>
                                    <span class="a-auto-icon sm" data-skill-icon="${ci}-${si}" title="Icon preview">${iconHtml(`${it.name || ""} ${it.tag || ""}`, "skill", it.icon, "custom-icon-img")}</span>
                                    <input class="a-input" placeholder="Skill name (e.g. React, Docker)" data-path="skills.${ci}.items.${si}.name" data-live-skill="${ci}-${si}" value="${esc(it.name)}">
                                    <input class="a-input a-tag-input" placeholder="Custom icon (bi/ri/URL) or leave blank" data-path="skills.${ci}.items.${si}.icon" data-mode="icon" data-live-skill-custom="${ci}-${si}" value="${esc(it.icon || "")}">
                                    <button type="button" class="a-btn a-btn-danger a-btn-icon" title="Remove skill" data-remove="skills.${ci}.items" data-index="${si}"><i class="ri-close-line"></i></button>
                                </div>`).join("")}
                        `
                    })).join("")}
                </div>
            </div>`;
    }

    function renderProjects() {
        const projects = state.projects || [];
        return `
            <div class="a-panel">
                <div class="a-panel-head">
                    <h2>Projects (${projects.length})</h2>
                    <button type="button" class="a-btn a-btn-primary a-btn-sm" data-add="projects" data-template="project"><i class="ri-add-line"></i> Add Project</button>
                </div>
                <span class="a-tip"><i class="ri-sparkling-line"></i> Every project automatically uses the unified <code>project.html?slug=…</code> case study page &amp; auto-assigned icon.</span>
                <div class="a-list">
                    ${projects.map((p, i) => accordionCard({
                        key: `proj:${i}`,
                        listPath: "projects",
                        index: i,
                        iconHtmlStr: iconHtml(`${p.title || ""} ${p.badge || ""} ${(p.tech || []).join(" ")}`, "project", p.icon, "custom-icon-img"),
                        title: p.title || "New Project",
                        subtitle: [p.badge, (p.tech || []).slice(0, 4).join(", ")].filter(Boolean).join(" · "),
                        bodyHtml: `
                            <div class="a-grid-2">
                                ${inputField("Project Title", `projects.${i}.title`)}
                                ${inputField("Badge (e.g. Full Stack / ML)", `projects.${i}.badge`)}
                            </div>
                            ${customIconField("Custom Project Icon / Logo (optional)", `projects.${i}.icon`, `${p.title || ""} ${p.badge || ""}`, "project")}
                            <div class="a-grid-2">
                                ${inputField("GitHub URL", `projects.${i}.githubUrl`, { type: "url", placeholder: "https://github.com/..." })}
                                ${inputField("Live Demo URL (optional)", `projects.${i}.liveUrl`, { type: "url", placeholder: "https://..." })}
                            </div>
                            ${uploadField("Cover Image (optional)", `projects.${i}.imageUrl`, { accept: "image/*", folder: "projects" })}
                            ${textareaField("Short Summary", `projects.${i}.summary`, { rows: 2 })}
                            ${textareaField("Tech Stack (comma-separated)", `projects.${i}.tech`, { mode: "csv", rows: 1, placeholder: "React, Node.js, MongoDB" })}

                            <details class="a-details">
                                <summary><i class="ri-article-line"></i> Case Study Details (Problem, Solution, Features, Results)</summary>
                                <div class="a-grid-2">
                                    ${textareaField("Problem", `projects.${i}.problem`, { rows: 3 })}
                                    ${textareaField("Solution (supports **bold**)", `projects.${i}.solution`, { rows: 3 })}
                                </div>
                                ${textareaField("Key Features / Models (one per line)", `projects.${i}.features`, { mode: "lines", rows: 3 })}
                                <div class="a-grid-2">
                                    ${textareaField("Implementation", `projects.${i}.implementation`, { rows: 3 })}
                                    ${textareaField("Results (supports **bold**)", `projects.${i}.results`, { rows: 3 })}
                                </div>
                                ${inputField("Custom URL Slug (optional)", `projects.${i}.slug`, { placeholder: "auto-generated-from-title" })}
                            </details>
                        `
                    })).join("")}
                </div>
            </div>`;
    }

    function renderEducation() {
        const items = state.education?.items || [];
        return `
            <div class="a-panel">
                <div class="a-panel-head">
                    <h2>Education (${items.length})</h2>
                    <button type="button" class="a-btn a-btn-primary a-btn-sm" data-add="education.items" data-template="education"><i class="ri-add-line"></i> Add Education</button>
                </div>
                <div class="a-list">
                    ${items.map((item, i) => accordionCard({
                        key: `edu:${i}`,
                        listPath: "education.items",
                        index: i,
                        icon: "ri-graduation-cap-line",
                        title: item.degree || "Degree",
                        subtitle: [item.institution, item.date].filter(Boolean).join(" · "),
                        bodyHtml: `
                            <div class="a-grid-3">
                                ${inputField("Degree / Program", `education.items.${i}.degree`)}
                                ${inputField("Institution", `education.items.${i}.institution`)}
                                ${inputField("Date Range", `education.items.${i}.date`)}
                            </div>
                            ${textareaField("Description", `education.items.${i}.description`, { rows: 2 })}
                            ${textareaField("Highlights (one per line)", `education.items.${i}.bullets`, { mode: "lines", rows: 3 })}
                        `
                    })).join("")}
                </div>
            </div>`;
    }

    function renderAchievements() {
        const highlights = state.achievements?.highlights || [];
        const items = state.achievements?.items || [];

        return `
            <div class="a-panel">
                <div class="a-panel-head">
                    <h2>Top Highlight Boxes</h2>
                    <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-add="achievements.highlights" data-template="stat"><i class="ri-add-line"></i> Add</button>
                </div>
                ${highlights.map((h, i) => `
                    <div class="a-stat-edit-row">
                        <input class="a-input" placeholder="Value (e.g. 1st Prize)" data-path="achievements.highlights.${i}.value" value="${esc(h.value)}">
                        <input class="a-input" placeholder="Label (e.g. Frontend Hackathon)" data-path="achievements.highlights.${i}.label" value="${esc(h.label)}">
                        <button type="button" class="a-btn a-btn-danger a-btn-icon" data-remove="achievements.highlights" data-index="${i}"><i class="ri-delete-bin-line"></i></button>
                    </div>`).join("")}
            </div>

            <div class="a-panel">
                <div class="a-panel-head">
                    <h2>Achievements &amp; Prizes (${items.length})</h2>
                    <button type="button" class="a-btn a-btn-primary a-btn-sm" data-add="achievements.items" data-template="achievement"><i class="ri-add-line"></i> Add Achievement</button>
                </div>
                <span class="a-tip"><i class="ri-sparkling-line"></i> Icons and colors are chosen automatically from title &amp; prize.</span>
                <div class="a-list">
                    ${items.map((item, i) => accordionCard({
                        key: `ach:${i}`,
                        listPath: "achievements.items",
                        index: i,
                        iconHtmlStr: iconHtml(`${item.title || ""} ${item.categoryLabel || ""} ${item.prizeBadge || ""}`, "achievement", item.icon, "custom-icon-img"),
                        title: item.title || "Achievement",
                        subtitle: [item.prizeBadge, item.categoryLabel || item.category].filter(Boolean).join(" · "),
                        bodyHtml: `
                            <div class="a-grid-3">
                                ${inputField("Title", `achievements.items.${i}.title`)}
                                ${selectField("Category", `achievements.items.${i}.category`, [
                                    { value: "hackathon", label: "Hackathons & Prizes" },
                                    { value: "academic", label: "Academic" },
                                    { value: "coding", label: "Coding Platforms" }
                                ])}
                                ${inputField("Prize / Badge", `achievements.items.${i}.prizeBadge`, { placeholder: "1st Prize" })}
                            </div>
                            ${customIconField("Custom Achievement Icon / Logo (optional)", `achievements.items.${i}.icon`, `${item.title || ""} ${item.prizeBadge || ""}`, "achievement")}
                            ${textareaField("Description (supports **bold**)", `achievements.items.${i}.description`, { rows: 3 })}
                            <div class="a-grid-3">
                                ${inputField("Footer Note", `achievements.items.${i}.metaNote`, { placeholder: "Project: WayMate" })}
                                ${inputField("LinkedIn Reference Post URL (optional)", `achievements.items.${i}.linkedinUrl`, { type: "url", placeholder: "https://www.linkedin.com/posts/..." })}
                                ${inputField("Optional Case Study / Link URL", `achievements.items.${i}.linkUrl`, { placeholder: "project.html?slug=waymate" })}
                            </div>
                            <div class="a-grid-2">
                                ${uploadField("Certificate Image (optional)", `achievements.items.${i}.certImg`, { accept: "image/*", folder: "achievements" })}
                                ${uploadField("Certificate PDF (optional)", `achievements.items.${i}.certPdf`, { accept: "application/pdf", folder: "achievements" })}
                            </div>
                        `
                    })).join("")}
                </div>
            </div>`;
    }

    function renderCertifications() {
        const items = state.certifications?.items || [];
        return `
            <div class="a-panel">
                <div class="a-panel-head">
                    <h2>Certifications (${items.length})</h2>
                    <button type="button" class="a-btn a-btn-primary a-btn-sm" data-add="certifications.items" data-template="certification"><i class="ri-add-line"></i> Add Certification</button>
                </div>
                <span class="a-tip"><i class="ri-sparkling-line"></i> Company logos (Microsoft, AWS, Google, Oracle, Infosys, HP, etc.) are added automatically from the Issuer name.</span>
                <div class="a-list">
                    ${items.map((item, i) => accordionCard({
                        key: `cert:${i}`,
                        listPath: "certifications.items",
                        index: i,
                        iconHtmlStr: iconHtml(`${item.issuer || ""} ${item.title || ""}`, "issuer", item.issuerIcon, "custom-icon-img"),
                        title: item.title || "New Certification",
                        subtitle: [item.issuer, item.date].filter(Boolean).join(" · "),
                        bodyHtml: `
                            <div class="a-grid-3">
                                ${inputField("Certificate Name", `certifications.items.${i}.title`)}
                                ${inputField("Issuer / Company", `certifications.items.${i}.issuer`, { placeholder: "Microsoft, AWS, Google..." })}
                                ${inputField("Date / Validity", `certifications.items.${i}.date`, { placeholder: "Aug 2026 – Aug 2027" })}
                            </div>
                            ${customIconField("Custom Issuer Icon / Logo (optional)", `certifications.items.${i}.issuerIcon`, `${item.issuer || ""} ${item.title || ""}`, "issuer")}
                            <div class="a-grid-2">
                                ${inputField("Credential ID / Details", `certifications.items.${i}.serial`, { placeholder: "Credential ID: ..." })}
                                ${inputField("Official Verification URL", `certifications.items.${i}.verifyUrl`, { type: "url", placeholder: "https://..." })}
                            </div>
                            <div class="a-grid-2">
                                ${uploadField("Certificate Image", `certifications.items.${i}.imgUrl`, { accept: "image/*", folder: "certifications" })}
                                ${uploadField("Certificate PDF", `certifications.items.${i}.pdfUrl`, { accept: "application/pdf", folder: "certifications" })}
                            </div>
                        `
                    })).join("")}
                </div>
            </div>`;
    }

    function renderContact() {
        return `
            <div class="a-panel">
                <div class="a-panel-head"><h2>Contact Details</h2></div>
                ${textareaField("Intro Text", "contact.introText", { rows: 3 })}
                <div class="a-grid-2">
                    ${inputField("Email", "contact.email", { type: "email" })}
                    ${inputField("Phone", "contact.phone")}
                    ${inputField("LinkedIn URL", "contact.linkedinUrl", { type: "url" })}
                    ${inputField("LinkedIn Display Text", "contact.linkedinLabel")}
                    ${inputField("GitHub URL", "contact.githubUrl", { type: "url" })}
                    ${inputField("GitHub Display Text", "contact.githubLabel")}
                </div>
                ${inputField("Location", "contact.location")}
            </div>`;
    }

    function renderMedia() {
        if (mediaLoading) {
            return `<div class="a-panel"><p style="color:var(--muted);">Loading files from Supabase Storage…</p></div>`;
        }
        const usedPaths = collectStoragePathsFromValue(state);
        const unusedCount = mediaFiles.filter((f) => !usedPaths.has(f.path)).length;

        return `
            <div class="a-panel">
                <div class="a-panel-head">
                    <h2>Supabase Storage Files (${mediaFiles.length})</h2>
                    <div style="display:flex;flex-wrap:wrap;gap:8px;">
                        ${unusedCount > 0 ? `<button type="button" class="a-btn a-btn-danger a-btn-sm" id="btn-delete-unused-media"><i class="ri-delete-bin-6-line"></i> Delete ${unusedCount} Unused File(s)</button>` : ""}
                        <button type="button" class="a-btn a-btn-secondary a-btn-sm" id="btn-refresh-media">
                            <i class="ri-refresh-line"></i> Refresh
                        </button>
                    </div>
                </div>
                <span class="a-tip"><i class="ri-information-line"></i> Bucket: <code>${esc(window.SUPABASE_CONFIG?.storageBucket || "portfolio-assets")}</code> — files marked <strong>Unused</strong> are no longer referenced anywhere in your live portfolio and can be safely deleted.</span>
                ${mediaFiles.length === 0
                    ? `<p style="color:var(--muted);font-size:14px;">No files uploaded in Supabase Storage yet.</p>`
                    : `<div class="a-media-grid">
                        ${mediaFiles.map((f) => {
                            const isImg = /^image\//i.test(f.mimetype) || /\.(png|jpe?g|webp|gif|svg|ico)$/i.test(f.name);
                            const isUsed = usedPaths.has(f.path);
                            return `
                                <div class="a-media-card">
                                    <div class="a-media-preview">
                                        ${isImg ? `<img src="${esc(f.url)}" alt="${esc(f.name)}" loading="lazy">` : `<i class="ri-file-pdf-2-line"></i>`}
                                    </div>
                                    <div class="a-media-info">
                                        <div class="a-media-name">${esc(f.name)}</div>
                                        <div class="a-media-meta">${esc(f.folder)} · ${esc(formatBytes(f.size))}</div>
                                        <span class="a-media-badge ${isUsed ? "used" : "unused"}">${isUsed ? "● In Use" : "○ Unused"}</span>
                                    </div>
                                    <div class="a-media-actions">
                                        <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-copy-url="${esc(f.url)}" title="Copy public URL"><i class="ri-file-copy-line"></i></button>
                                        <a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer" class="a-btn a-btn-secondary a-btn-sm" title="Open file"><i class="ri-external-link-line"></i></a>
                                        <button type="button" class="a-btn a-btn-danger a-btn-sm" data-delete-storage-file="${esc(f.path)}" title="Delete permanently"><i class="ri-delete-bin-line"></i> Delete</button>
                                    </div>
                                </div>`;
                        }).join("")}
                       </div>`}
            </div>`;
    }

    function renderSecurity() {
        return `
            <div class="a-panel" style="max-width:520px;">
                <div class="a-panel-head"><h2>Change Admin Password</h2></div>
                <p style="color:var(--muted);font-size:13.5px;line-height:1.65;margin-bottom:16px;">
                    Secured by <strong>Supabase Auth</strong>. Updates immediately across every device.
                </p>
                <form id="change-password-form">
                    <div class="a-field">
                        <label for="pw-current">Current Password</label>
                        <input id="pw-current" type="password" class="a-input" required>
                    </div>
                    <div class="a-field">
                        <label for="pw-new">New Password</label>
                        <input id="pw-new" type="password" class="a-input" required minlength="8" placeholder="At least 8 characters">
                    </div>
                    <div class="a-field">
                        <label for="pw-confirm">Confirm New Password</label>
                        <input id="pw-confirm" type="password" class="a-input" required minlength="8">
                    </div>
                    <button type="submit" id="pw-submit-btn" class="a-btn a-btn-primary">
                        <i class="ri-key-2-line"></i> Update Password
                    </button>
                </form>
            </div>`;
    }

    const TEMPLATES = {
        stat: () => ({ value: "", label: "" }),
        infoCard: () => ({ title: "", text: "" }),
        pillar: () => ({ title: "", text: "" }),
        experience: () => ({
            id: `exp-${Date.now()}`,
            date: "",
            title: "",
            company: "",
            description: "",
            bullets: [],
            certLabel: "Internship Certificate",
            certTitle: "",
            certImg: "",
            certPdf: ""
        }),
        skillCategory: () => ({
            id: `cat-${Date.now()}`,
            title: "",
            summary: "",
            items: [{ name: "", tag: "" }]
        }),
        skillItem: () => ({ name: "", tag: "" }),
        project: () => ({
            slug: "",
            caseStudyTag: "CASE STUDY",
            legacyPage: "",
            badge: "Web App",
            title: "",
            homeSummary: "",
            summary: "",
            tech: [],
            detailTech: [],
            githubUrl: "",
            liveUrl: "",
            liveLabel: "View Live App",
            imageUrl: "",
            problem: "",
            solution: "",
            featuresHeading: "Key Features",
            features: [],
            implementation: "",
            results: ""
        }),
        education: () => ({
            date: "",
            degree: "",
            institution: "",
            description: "",
            bullets: []
        }),
        achievement: () => ({
            category: "hackathon",
            categoryLabel: "Hackathon",
            prizeBadge: "",
            title: "",
            description: "",
            metaNote: "",
            linkUrl: "",
            linkedinUrl: "",
            linkLabel: "View",
            certImg: "",
            certPdf: ""
        }),
        certification: () => ({
            issuer: "",
            date: "",
            title: "",
            serial: "",
            imgUrl: "",
            pdfUrl: "",
            verifyUrl: "",
            verifyLabel: "Verify Credential"
        })
    };

    const ADD_ACC_PREFIX = {
        "about.infoCards": "info",
        "about.pillars": "pillar",
        "experience.items": "exp",
        "skills": "skillcat",
        "projects": "proj",
        "education.items": "edu",
        "achievements.items": "ach",
        "certifications.items": "cert"
    };

    function renderActiveTab() {
        const [title, subtitle] = TAB_META[activeTab] || ["Admin", ""];
        tabTitleEl.textContent = title;
        tabSubEl.textContent = subtitle;

        document.querySelectorAll("#admin-nav button").forEach((b) => {
            b.classList.toggle("active", b.dataset.tab === activeTab);
        });

        saveBtn.classList.toggle("hidden", !SECTIONS.includes(activeTab));
        updateUnsavedUI();

        const map = {
            overview: renderOverview,
            site: renderSite,
            home: renderHome,
            about: renderAbout,
            experience: renderExperience,
            skills: renderSkills,
            projects: renderProjects,
            education: renderEducation,
            achievements: renderAchievements,
            certifications: renderCertifications,
            contact: renderContact,
            media: renderMedia,
            security: renderSecurity
        };
        contentArea.innerHTML = (map[activeTab] || renderOverview)();
        bindOverviewOrSecurity();
    }

    async function loadMediaTab() {
        mediaLoading = true;
        renderActiveTab();
        try {
            mediaFiles = await listAllStorageFiles();
        } catch (err) {
            toast(`Could not list storage files: ${err.message}`, true);
        } finally {
            mediaLoading = false;
            if (activeTab === "media") renderActiveTab();
        }
    }

    function bindOverviewOrSecurity() {
        document.getElementById("btn-sync-all")?.addEventListener("click", async (e) => {
            const btn = e.currentTarget;
            if (!confirm("Upload all 10 current sections to Supabase?")) return;
            btn.disabled = true;
            try {
                await pushAllSections(state);
                toast("All 10 sections synced live!");
                renderActiveTab();
            } catch (err) {
                toast(`Sync failed: ${err.message}`, true);
            } finally {
                btn.disabled = false;
            }
        });

        document.getElementById("btn-export-json")?.addEventListener("click", () => {
            const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`;
            a.click();
            URL.revokeObjectURL(url);
            toast("Backup JSON downloaded.");
        });

        document.getElementById("btn-download-default-js")?.addEventListener("click", () => {
            SECTIONS.forEach((s) => syncAutoIcons(s));
            const header = `/*==========================================================\nPORTFOLIO DEFAULT DATA (Exported from Admin Panel)\nLast synced: ${new Date().toISOString().split("T")[0]}\n==========================================================*/\n\nwindow.PORTFOLIO_DEFAULTS = `;
            const blob = new Blob([`${header}${JSON.stringify(state, null, 4)};\n`], { type: "text/javascript" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "default-data.js";
            a.click();
            URL.revokeObjectURL(url);
            toast("default-data.js downloaded!");
        });

        document.getElementById("btn-import-json")?.addEventListener("click", () => {
            const picker = document.createElement("input");
            picker.type = "file";
            picker.accept = "application/json";
            picker.onchange = async () => {
                const file = picker.files?.[0];
                if (!file) return;
                try {
                    const parsed = JSON.parse(await file.text());
                    SECTIONS.forEach((s) => {
                        if (parsed[s] !== undefined) state[s] = parsed[s];
                    });
                    toast("JSON loaded. Click 'Sync Current Data to Supabase' to publish.");
                    renderActiveTab();
                } catch {
                    toast("Invalid JSON file.", true);
                }
            };
            picker.click();
        });

        document.getElementById("btn-reset-defaults")?.addEventListener("click", () => {
            if (!confirm("Reset draft back to default snapshot?")) return;
            state = deepClone(window.PORTFOLIO_DEFAULTS || {});
            toast("Draft reset.");
            renderActiveTab();
        });

        document.getElementById("btn-use-avatar-as-favicon")?.addEventListener("click", async () => {
            if (!state.about?.avatarUrl) return;
            state.site.faviconUrl = state.about.avatarUrl;
            applyAdminFavicon(state.site.faviconUrl);
            await saveSection("site");
            renderActiveTab();
        });

        document.getElementById("btn-save-gh-sync")?.addEventListener("click", () => {
            const repo = document.getElementById("gh-sync-repo").value.trim() || DEFAULT_GH_REPO;
            const branch = document.getElementById("gh-sync-branch").value.trim() || DEFAULT_GH_BRANCH;
            const token = document.getElementById("gh-sync-token").value.trim();
            try {
                localStorage.setItem(GH_SYNC_REPO_KEY, repo);
                localStorage.setItem(GH_SYNC_BRANCH_KEY, branch);
                if (token) localStorage.setItem(GH_SYNC_TOKEN_KEY, token);
                toast("Instant GitHub Sync settings saved in this browser!");
                renderActiveTab();
            } catch (err) {
                toast(`Could not save token: ${err.message}`, true);
            }
        });

        document.getElementById("btn-clear-gh-sync")?.addEventListener("click", () => {
            try {
                localStorage.removeItem(GH_SYNC_TOKEN_KEY);
                toast("GitHub sync token removed from this browser.");
                renderActiveTab();
            } catch {}
        });

        document.getElementById("btn-gh-sync-now")?.addEventListener("click", async (e) => {
            const btn = e.currentTarget;
            btn.disabled = true;
            const ok = await triggerGitHubSync(false);
            if (ok) toast("Instant GitHub sync started! Check GitHub in ~20 seconds.");
            btn.disabled = false;
        });

        document.getElementById("btn-delete-unused-media")?.addEventListener("click", async (e) => {
            const usedPaths = collectStoragePathsFromValue(state);
            const unused = mediaFiles.filter((f) => !usedPaths.has(f.path)).map((f) => f.path);
            if (!unused.length) return;
            if (!confirm(`Permanently delete ${unused.length} unused file(s) from Supabase Storage?`)) return;
            e.currentTarget.disabled = true;
            try {
                const bucket = window.SUPABASE_CONFIG?.storageBucket || "portfolio-assets";
                const { error } = await sb.storage.from(bucket).remove(unused);
                if (error) throw error;
                mediaFiles = mediaFiles.filter((f) => !unused.includes(f.path));
                toast(`Deleted ${unused.length} unused file(s) permanently!`);
                renderActiveTab();
            } catch (err) {
                toast(`Cleanup failed: ${err.message}`, true);
                e.currentTarget.disabled = false;
            }
        });

        document.getElementById("btn-refresh-media")?.addEventListener("click", loadMediaTab);

        document.getElementById("change-password-form")?.addEventListener("submit", async (e) => {
            e.preventDefault();
            const currentPw = document.getElementById("pw-current").value;
            const newPw = document.getElementById("pw-new").value;
            const confirmPw = document.getElementById("pw-confirm").value;
            const btn = document.getElementById("pw-submit-btn");

            if (newPw !== confirmPw) return toast("New passwords do not match.", true);
            if (newPw.length < 8) return toast("Password must be at least 8 characters.", true);

            btn.disabled = true;
            try {
                const { error: authErr } = await sb.auth.signInWithPassword({ email: currentUser.email, password: currentPw });
                if (authErr) throw new Error("Current password is incorrect.");
                const { error: updErr } = await sb.auth.updateUser({ password: newPw });
                if (updErr) throw updErr;
                e.target.reset();
                toast("Password updated!");
            } catch (err) {
                toast(err.message || "Could not update password.", true);
            } finally {
                btn.disabled = false;
            }
        });
    }

    /*========================
    LIVE AUTO-ICON UPDATES WHILE TYPING
    =========================*/

    function refreshLiveCardHeader(path) {
        const m = path.match(/^(certifications\.items|achievements\.items|projects|skills|about\.infoCards|about\.pillars|experience\.items)\.(\d+)\./);
        if (!m) return;
        const [, listPath, idxStr] = m;
        const idx = Number(idxStr);
        const prefix = ADD_ACC_PREFIX[listPath];
        if (!prefix) return;
        const key = `${prefix}:${idx}`;
        const card = contentArea.querySelector(`[data-acc-card="${key}"]`);
        if (!card) return;
        const iconSlot = card.querySelector(`[data-icon-slot="${key}"]`);
        const titleEl = card.querySelector(".a-item-title");
        const item = (getByPath(state, listPath) || [])[idx];
        if (!item) return;

        let newIconHtml = "";
        let newTitle = "";
        if (listPath === "certifications.items") {
            newIconHtml = iconHtml(`${item.issuer || ""} ${item.title || ""}`, "issuer", item.issuerIcon, "custom-icon-img");
            newTitle = item.title || "New Certification";
        } else if (listPath === "achievements.items") {
            newIconHtml = iconHtml(`${item.title || ""} ${item.categoryLabel || ""} ${item.prizeBadge || ""}`, "achievement", item.icon, "custom-icon-img");
            newTitle = item.title || "Achievement";
        } else if (listPath === "projects") {
            newIconHtml = iconHtml(`${item.title || ""} ${item.badge || ""} ${(item.tech || []).join(" ")}`, "project", item.icon, "custom-icon-img");
            newTitle = item.title || "New Project";
        } else if (listPath === "skills") {
            newIconHtml = iconHtml(item.title || item.id, "skillCategory", item.icon, "custom-icon-img");
            newTitle = item.title || "New Category";
        } else if (listPath === "about.infoCards") {
            newIconHtml = iconHtml(item.title, "info", item.icon, "custom-icon-img");
            newTitle = item.title || "Info Card";
        } else if (listPath === "about.pillars") {
            newIconHtml = iconHtml(item.title, "pillar", item.icon, "custom-icon-img");
            newTitle = item.title || "Pillar";
        } else if (listPath === "experience.items") {
            newIconHtml = iconHtml(`${item.title || ""} ${item.company || ""}`, "experience", item.icon, "custom-icon-img");
            newTitle = item.title || "New Role";
        }

        if (iconSlot && newIconHtml) iconSlot.innerHTML = newIconHtml;
        if (titleEl && newTitle) titleEl.textContent = newTitle;
    }

    contentArea.addEventListener("input", (e) => {
        const el = e.target;
        const path = el.dataset.path;
        if (!path) return;

        let value = el.value;
        if (el.dataset.mode === "lines") {
            value = el.value.split("\n").map((s) => s.trim()).filter(Boolean);
        } else if (el.dataset.mode === "csv") {
            value = el.value.split(",").map((s) => s.trim()).filter(Boolean);
        } else if (el.dataset.mode === "paragraphs") {
            value = el.value.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
        } else if (el.dataset.mode === "icon") {
            value = parseIconValue(el.value);
        }
        setByPath(state, path, value);
        markDirty(activeTab);

        // Live icon preview beside custom icon field
        const previewSlot = contentArea.querySelector(`[data-icon-preview="${CSS.escape(path)}"]`);
        if (previewSlot) {
            previewSlot.innerHTML = iconHtml("", el.dataset.iconCtx || "skill", value, "custom-icon-img");
        }

        // Live icon preview for individual skill row
        if (el.dataset.liveSkill) {
            const [ci, si] = el.dataset.liveSkill.split("-");
            const it = state.skills?.[Number(ci)]?.items?.[Number(si)];
            const slot = contentArea.querySelector(`[data-skill-icon="${el.dataset.liveSkill}"]`);
            if (slot) slot.innerHTML = iconHtml(el.value, "skill", it?.icon || "", "custom-icon-img");
        }
        if (el.dataset.liveSkillCustom) {
            const [ci, si] = el.dataset.liveSkillCustom.split("-");
            const it = state.skills?.[Number(ci)]?.items?.[Number(si)];
            const slot = contentArea.querySelector(`[data-skill-icon="${el.dataset.liveSkillCustom}"]`);
            if (slot) slot.innerHTML = iconHtml(it?.name || "", "skill", value, "custom-icon-img");
        }
        refreshLiveCardHeader(path);
    });

    contentArea.addEventListener("change", (e) => {
        const el = e.target;
        if (el.tagName === "SELECT" && el.dataset.path) {
            setByPath(state, el.dataset.path, el.value);
            markDirty(activeTab);
            if (el.dataset.path.startsWith("achievements.items.") && el.dataset.path.endsWith(".category")) {
                const idx = Number(el.dataset.path.split(".")[2]);
                const it = state.achievements?.items?.[idx];
                if (it) {
                    it.categoryLabel = it.category === "academic" ? "Academic" : it.category === "coding" ? "Coding" : "Hackathon";
                }
            }
        }
    });

    contentArea.addEventListener("click", (e) => {
        const addBtn = e.target.closest("[data-add]");
        if (addBtn) {
            const path = addBtn.dataset.add;
            const tpl = addBtn.dataset.template;
            const arr = getByPath(state, path);
            if (Array.isArray(arr) && TEMPLATES[tpl]) {
                arr.push(TEMPLATES[tpl]());
                const prefix = ADD_ACC_PREFIX[path];
                if (prefix) expandedKeys.add(`${prefix}:${arr.length - 1}`);
                markDirty(activeTab);
                renderActiveTab();
            }
            return;
        }

        const resetIconBtn = e.target.closest("[data-reset-icon]");
        if (resetIconBtn) {
            const targetPath = resetIconBtn.dataset.resetIcon;
            setByPath(state, targetPath, "");
            markDirty(activeTab);
            toast("Reset to automatic icon! Save to publish.");
            renderActiveTab();
            return;
        }

        const remBtn = e.target.closest("[data-remove]");
        if (remBtn) {
            const path = remBtn.dataset.remove;
            const idx = Number(remBtn.dataset.index);
            const arr = getByPath(state, path);
            if (Array.isArray(arr) && !Number.isNaN(idx)) {
                const removedItem = arr[idx];
                const attachedPaths = Array.from(collectStoragePathsFromValue(removedItem));
                const confirmMsg = attachedPaths.length
                    ? `Delete this item from Supabase AND permanently delete its ${attachedPaths.length} attached file(s) from Supabase Storage?`
                    : "Delete this item and immediately remove it from Supabase?";
                if (!confirm(confirmMsg)) return;

                remBtn.disabled = true;
                (async () => {
                    let storageErr = "";
                    if (attachedPaths.length) {
                        try {
                            const bucket = window.SUPABASE_CONFIG?.storageBucket || "portfolio-assets";
                            const { error } = await sb.storage.from(bucket).remove(attachedPaths);
                            if (error) storageErr = ` (Storage note: ${error.message})`;
                        } catch (err) {
                            storageErr = ` (Storage note: ${err.message})`;
                        }
                    }
                    arr.splice(idx, 1);
                    const prefix = ADD_ACC_PREFIX[path];
                    if (prefix) expandedKeys.delete(`${prefix}:${idx}`);
                    await saveSection(activeTab);
                    if (storageErr) toast(`Item deleted from Supabase${storageErr}`, true);
                    renderActiveTab();
                })();
            }
            return;
        }

        const moveBtn = e.target.closest("[data-move]");
        if (moveBtn) {
            const path = moveBtn.dataset.move;
            const idx = Number(moveBtn.dataset.index);
            const dir = Number(moveBtn.dataset.dir);
            if (reorderList(path, idx, idx + dir)) {
                markDirty(activeTab);
                renderActiveTab();
            }
            return;
        }

        const uploadBtn = e.target.closest("[data-upload-target]");
        if (uploadBtn) {
            const targetPath = uploadBtn.dataset.uploadTarget;
            const folder = uploadBtn.dataset.uploadFolder || "uploads";
            const accept = uploadBtn.dataset.uploadAccept || "*/*";

            const picker = document.createElement("input");
            picker.type = "file";
            picker.accept = accept;
            picker.onchange = async () => {
                const file = picker.files?.[0];
                if (!file) return;
                if (file.size > 10 * 1024 * 1024) return toast("File must be under 10 MB.", true);

                const orig = uploadBtn.innerHTML;
                uploadBtn.disabled = true;
                uploadBtn.innerHTML = `<i class="ri-loader-4-line"></i> Uploading…`;
                try {
                    const prevUrl = getByPath(state, targetPath) || "";
                    const prevStoragePath = extractStoragePath(prevUrl);
                    const url = await uploadFileToSupabase(file, folder);
                    setByPath(state, targetPath, url);
                    if (prevStoragePath) {
                        try {
                            await deleteStoragePath(prevStoragePath);
                        } catch {}
                    }
                    markDirty(activeTab);
                    toast("Uploaded (old file cleaned up)! Click Save & Publish to apply.");
                    renderActiveTab();
                } catch (err) {
                    toast(`Upload failed: ${err.message}`, true);
                } finally {
                    uploadBtn.disabled = false;
                    uploadBtn.innerHTML = orig;
                }
            };
            picker.click();
            return;
        }

        const clearFileBtn = e.target.closest("[data-clear-file]");
        if (clearFileBtn) {
            const targetPath = clearFileBtn.dataset.clearFile;
            const currentUrl = getByPath(state, targetPath) || "";
            const storagePath = extractStoragePath(currentUrl);
            if (!confirm(storagePath
                ? "Remove this image/PDF from the live site AND permanently delete it from Supabase Storage?"
                : "Remove this image/PDF from this section on the live site? (Local GitHub repo file stays intact.)")) return;

            clearFileBtn.disabled = true;
            (async () => {
                let storageWarning = "";
                if (storagePath) {
                    try {
                        await deleteStoragePath(storagePath);
                    } catch (err) {
                        storageWarning = ` (Storage note: ${err.message})`;
                    }
                }
                setByPath(state, targetPath, "");
                await saveSection(activeTab);
                if (storageWarning) {
                    toast(`Removed from page${storageWarning}`, true);
                } else {
                    toast(storagePath ? "Deleted from Storage & published live!" : "Removed & published live!");
                }
                renderActiveTab();
            })();
            return;
        }

        const jumpBtn = e.target.closest("[data-jump-tab]");
        if (jumpBtn) {
            activeTab = jumpBtn.dataset.jumpTab;
            renderActiveTab();
            return;
        }

        const delSecBtn = e.target.closest("[data-delete-db-section]");
        if (delSecBtn) {
            const sec = delSecBtn.dataset.deleteDbSection;
            if (!confirm(`Delete the "${sec}" row from Supabase database? The site will fall back to local defaults until you save or sync it again.`)) return;
            (async () => {
                try {
                    await deleteSectionFromDb(sec);
                    toast(`Deleted "${sec}" from Supabase.`);
                    renderActiveTab();
                } catch (err) {
                    toast(`Delete failed: ${err.message}`, true);
                }
            })();
            return;
        }

        const copyUrlBtn = e.target.closest("[data-copy-url]");
        if (copyUrlBtn) {
            navigator.clipboard?.writeText(copyUrlBtn.dataset.copyUrl).then(
                () => toast("File URL copied!"),
                () => toast("Copy failed.", true)
            );
            return;
        }

        const delStorageBtn = e.target.closest("[data-delete-storage-file]");
        if (delStorageBtn) {
            const path = delStorageBtn.dataset.deleteStorageFile;
            if (!confirm(`Permanently delete "${path}" from Supabase Storage?`)) return;
            delStorageBtn.disabled = true;
            (async () => {
                try {
                    await deleteStoragePath(path);
                    mediaFiles = mediaFiles.filter((f) => f.path !== path);
                    toast("File permanently deleted from Supabase Storage.");
                    renderActiveTab();
                } catch (err) {
                    toast(`Delete failed: ${err.message}`, true);
                    delStorageBtn.disabled = false;
                }
            })();
            return;
        }

        // Accordion toggle (ignore clicks inside action buttons except chevron)
        const toggleEl = e.target.closest("[data-acc-toggle]");
        if (toggleEl && (!e.target.closest("[data-stop-toggle]") || e.target.closest(".a-chevron") || toggleEl.matches("button"))) {
            const key = toggleEl.dataset.accToggle;
            if (expandedKeys.has(key)) expandedKeys.delete(key);
            else expandedKeys.add(key);
            renderActiveTab();
        }
    });

    /*========================
    DRAG-AND-DROP REORDERING (Desktop HTML5 + Mobile Touch)
    Works on every accordion card and every individual skill row.
    =========================*/

    let dragState = null; // { listPath, fromIdx, el, overEl, insertAfter }

    function clearDragVisuals() {
        contentArea.querySelectorAll(".is-dragging, .drop-before, .drop-after").forEach((el) => {
            el.classList.remove("is-dragging", "drop-before", "drop-after");
        });
    }

    function applyDropIndicator(targetEl, clientY) {
        if (!dragState || !targetEl || targetEl === dragState.el) return;
        if (targetEl.dataset.dragList !== dragState.listPath) return;

        contentArea.querySelectorAll(".drop-before, .drop-after").forEach((el) => {
            el.classList.remove("drop-before", "drop-after");
        });

        const rect = targetEl.getBoundingClientRect();
        const insertAfter = clientY > rect.top + rect.height / 2;
        targetEl.classList.add(insertAfter ? "drop-after" : "drop-before");
        dragState.overEl = targetEl;
        dragState.insertAfter = insertAfter;
    }

    function finalizeDrop() {
        if (!dragState) return;
        const { listPath, fromIdx, overEl, insertAfter } = dragState;
        clearDragVisuals();
        dragState = null;

        if (!overEl) return;
        const targetIdx = Number(overEl.dataset.dragIndex);
        if (Number.isNaN(targetIdx)) return;

        let toIdx = insertAfter ? targetIdx + 1 : targetIdx;
        if (fromIdx < toIdx) toIdx -= 1;

        if (reorderList(listPath, fromIdx, toIdx)) {
            markDirty(activeTab);
            toast("Order updated! Click 'Save & Publish Section' to publish.");
            renderActiveTab();
        }
    }

    // Desktop HTML5 drag-and-drop (initiated only from the 6-dot drag handle)
    contentArea.addEventListener("dragstart", (e) => {
        const handle = e.target.closest("[data-drag-handle]");
        if (!handle) {
            e.preventDefault();
            return;
        }
        const itemEl = handle.closest("[data-drag-list]");
        if (!itemEl) return;

        dragState = {
            listPath: itemEl.dataset.dragList,
            fromIdx: Number(itemEl.dataset.dragIndex),
            el: itemEl,
            overEl: null,
            insertAfter: false
        };
        itemEl.classList.add("is-dragging");
        if (e.dataTransfer) {
            e.dataTransfer.effectAllowed = "move";
            e.dataTransfer.setData("text/plain", String(dragState.fromIdx));
            try {
                e.dataTransfer.setDragImage(itemEl, 24, 24);
            } catch {}
        }
    });

    contentArea.addEventListener("dragover", (e) => {
        if (!dragState) return;
        const candidate = e.target.closest(`[data-drag-list="${CSS.escape(dragState.listPath)}"]`);
        if (!candidate) return;
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
        applyDropIndicator(candidate, e.clientY);
    });

    contentArea.addEventListener("drop", (e) => {
        if (!dragState) return;
        e.preventDefault();
        finalizeDrop();
    });

    contentArea.addEventListener("dragend", () => {
        clearDragVisuals();
        dragState = null;
    });

    // Mobile / Touch drag-and-drop via drag handle
    contentArea.addEventListener("touchstart", (e) => {
        const handle = e.target.closest("[data-drag-handle]");
        if (!handle) return;
        const itemEl = handle.closest("[data-drag-list]");
        if (!itemEl) return;

        dragState = {
            listPath: itemEl.dataset.dragList,
            fromIdx: Number(itemEl.dataset.dragIndex),
            el: itemEl,
            overEl: null,
            insertAfter: false,
            touch: true
        };
        itemEl.classList.add("is-dragging");
    }, { passive: true });

    contentArea.addEventListener("touchmove", (e) => {
        if (!dragState || !dragState.touch) return;
        const t = e.touches[0];
        if (!t) return;
        e.preventDefault();
        const hovered = document.elementFromPoint(t.clientX, t.clientY);
        const candidate = hovered?.closest(`[data-drag-list="${CSS.escape(dragState.listPath)}"]`);
        if (candidate) applyDropIndicator(candidate, t.clientY);
    }, { passive: false });

    contentArea.addEventListener("touchend", () => {
        if (dragState && dragState.touch) finalizeDrop();
    });

    contentArea.addEventListener("touchcancel", () => {
        if (dragState && dragState.touch) {
            clearDragVisuals();
            dragState = null;
        }
    });

    /*========================
    NAV, SAVE & AUTH
    =========================*/

    document.getElementById("admin-nav")?.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-tab]");
        if (!btn) return;
        activeTab = btn.dataset.tab;
        if (activeTab === "media") {
            loadMediaTab();
        } else {
            renderActiveTab();
        }
    });

    saveBtn?.addEventListener("click", () => {
        if (SECTIONS.includes(activeTab)) saveSection(activeTab);
    });

    async function handleSignOut() {
        if (sb) await sb.auth.signOut();
        currentUser = null;
        dashView.classList.add("hidden");
        loginView.classList.remove("hidden");
        toast("Signed out.");
    }

    logoutBtn?.addEventListener("click", handleSignOut);

    async function enterDashboard(user) {
        const isAdmin = await verifyAdmin(user);
        if (!isAdmin) {
            await sb.auth.signOut();
            showLoginError("Access denied: this account is not authorized as an admin.");
            return;
        }
        currentUser = user;
        userEmailEl.textContent = user.email || "";
        clearLoginError();
        loginView.classList.add("hidden");
        dashView.classList.remove("hidden");
        await loadRemoteData();
        if (state.site?.faviconUrl) applyAdminFavicon(state.site.faviconUrl);
        renderActiveTab();
    }

    loginForm?.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearLoginError();
        if (!sb) return showLoginError("Supabase is not configured yet.");

        const email = document.getElementById("login-email").value.trim();
        const password = document.getElementById("login-password").value;
        loginBtn.disabled = true;
        loginBtn.innerHTML = `<i class="ri-loader-4-line"></i> Signing In…`;

        try {
            const { data, error } = await sb.auth.signInWithPassword({ email, password });
            if (error) throw error;
            await enterDashboard(data.user);
        } catch (err) {
            showLoginError(err.message || "Invalid email or password.");
        } finally {
            loginBtn.disabled = false;
            loginBtn.innerHTML = `<i class="ri-login-box-line"></i> Sign In`;
        }
    });

    async function boot() {
        if (!window.isSupabaseConfigured || !window.isSupabaseConfigured()) {
            loginWarn.classList.remove("hidden");
            return;
        }
        sb = window.getSupabaseClient();
        if (!sb) {
            loginWarn.classList.remove("hidden");
            return;
        }
        const { data } = await sb.auth.getSession();
        if (data?.session?.user) await enterDashboard(data.session.user);
    }

    boot();
})();
