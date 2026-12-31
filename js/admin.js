/*==========================================================
VIVEK SAI KATURI PORTFOLIO - SUPABASE ADMIN CMS CONTROLLER
Full CRUD for all sections + Supabase Storage uploads +
Admin Auth login + Change Password (server-side verified).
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
        overview: ["Overview & Sync", "Check database status, push initial data, and export/import backups."],
        site: ["Site & Resume", "Update your brand initials, resume PDF, social links, and footer copyright."],
        home: ["Home Page", "Edit the hero section, typing words, featured projects, tech stack, stats, and CTA."],
        about: ["About Page", "Edit your avatar photo, bio paragraphs, quick stats, info cards, and focus pillars."],
        experience: ["Experience", "Add, reorder, or remove internships and upload completion certificates (image + PDF)."],
        skills: ["Skills", "Manage skill categories and individual skills. Updates both Skills page and Home orbit."],
        projects: ["Projects", "Add, edit, or reorder projects and full case study pages (new projects open at project.html?slug=...)."],
        education: ["Education", "Manage your academic timeline entries and highlights."],
        achievements: ["Achievements", "Update highlight boxes, prizes, hackathons, and optional certificate uploads."],
        certifications: ["Certifications", "Add, reorder, or edit certificates with image/PDF upload and official verification links."],
        contact: ["Contact Page", "Edit contact intro, email, phone, social handles, and location."],
        security: ["Password & Security", "Change your Supabase Admin password or review access settings."]
    };

    let sb = null;
    let currentUser = null;
    let state = deepClone(window.PORTFOLIO_DEFAULTS || {});
    let activeTab = "overview";
    let syncedSections = new Set();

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
    const userEmailEl = document.getElementById("admin-user-email");
    const logoutBtn = document.getElementById("admin-logout-btn");
    const toastEl = document.getElementById("admin-toast");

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

    let _toastTimer = null;
    function toast(msg, isError = false) {
        toastEl.textContent = msg;
        toastEl.classList.toggle("error", Boolean(isError));
        toastEl.classList.add("show");
        clearTimeout(_toastTimer);
        _toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3200);
    }

    function showLoginError(msg) {
        loginError.textContent = msg;
        loginError.classList.remove("hidden");
    }

    function clearLoginError() {
        loginError.textContent = "";
        loginError.classList.add("hidden");
    }

    function getByPath(obj, path) {
        return path.split(".").reduce((acc, k) => (acc == null ? undefined : acc[k]), obj);
    }

    function setByPath(obj, path, value) {
        const keys = path.split(".");
        let cur = obj;
        for (let i = 0; i < keys.length - 1; i++) {
            const k = keys[i];
            if (cur[k] == null) {
                cur[k] = /^\d+$/.test(keys[i + 1]) ? [] : {};
            }
            cur = cur[k];
        }
        cur[keys[keys.length - 1]] = value;
    }

    function moveArrayItem(arr, idx, dir) {
        const target = idx + dir;
        if (!Array.isArray(arr) || target < 0 || target >= arr.length) return;
        const [item] = arr.splice(idx, 1);
        arr.splice(target, 0, item);
    }

    function clearPortfolioCache() {
        try {
            sessionStorage.removeItem("vsk_portfolio_cache_v1");
        } catch {
            // ignore
        }
    }

    /*========================
    FIELD HTML BUILDERS
    =========================*/

    function inputField(label, path, opts = {}) {
        const val = opts.value !== undefined ? opts.value : (getByPath(state, path) ?? "");
        const type = opts.type || "text";
        const placeholder = opts.placeholder || "";
        const hint = opts.hint ? `<small>${opts.hint}</small>` : "";
        return `
            <div class="a-field">
                <label>${esc(label)}</label>
                <input type="${esc(type)}" class="a-input" data-path="${esc(path)}" ${opts.mode ? `data-mode="${esc(opts.mode)}"` : ""} value="${esc(val)}" placeholder="${esc(placeholder)}">
                ${hint}
            </div>`;
    }

    function textareaField(label, path, opts = {}) {
        const raw = opts.value !== undefined ? opts.value : getByPath(state, path);
        const val = opts.mode === "lines" || opts.mode === "csv"
            ? (Array.isArray(raw) ? raw.join(opts.mode === "lines" ? "\n" : ", ") : (raw ?? ""))
            : (raw ?? "");
        const placeholder = opts.placeholder || "";
        const hint = opts.hint ? `<small>${opts.hint}</small>` : "";
        return `
            <div class="a-field">
                <label>${esc(label)}</label>
                <textarea class="a-textarea" data-path="${esc(path)}" ${opts.mode ? `data-mode="${esc(opts.mode)}"` : ""} placeholder="${esc(placeholder)}" ${opts.rows ? `rows="${opts.rows}"` : ""}>${esc(val)}</textarea>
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
                <a href="${esc(val)}" target="_blank" rel="noopener noreferrer">${isPdf ? "Open current PDF ↗" : "Open current file ↗"}</a>
               </div>`
            : "";

        return `
            <div class="a-field">
                <label>${esc(label)}</label>
                <div class="a-upload-row">
                    <input type="text" class="a-input" data-path="${esc(path)}" value="${esc(val)}" placeholder="Paste URL or upload file →">
                    <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-upload-target="${esc(path)}" data-upload-folder="${esc(folder)}" data-upload-accept="${esc(accept)}">
                        <i class="ri-upload-cloud-2-line"></i> Upload
                    </button>
                </div>
                ${previewHtml}
                ${opts.hint ? `<small>${opts.hint}</small>` : ""}
            </div>`;
    }

    /*========================
    SUPABASE DATA OPS
    =========================*/

    async function verifyAdmin(user) {
        if (!sb || !user) return false;
        const adminTable = window.SUPABASE_CONFIG?.adminTable || "admin_users";
        const { data, error } = await sb
            .from(adminTable)
            .select("user_id, email")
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
            toast(`Failed to load from Supabase: ${error.message}`, true);
            return;
        }

        state = deepClone(window.PORTFOLIO_DEFAULTS || {});
        syncedSections = new Set();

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

    async function saveSection(section) {
        if (!SECTIONS.includes(section)) return;
        const table = window.SUPABASE_CONFIG?.contentTable || "portfolio_content";

        // Keep gmailUrl synced with email on site save
        if (section === "site" && state.site?.email) {
            state.site.gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(state.site.email.trim())}`;
        }

        saveBtn.disabled = true;
        const prevHtml = saveBtn.innerHTML;
        saveBtn.innerHTML = `<i class="ri-loader-4-line"></i> Saving…`;

        try {
            const payload = { section, data: state[section] };
            const { error } = await sb.from(table).upsert(payload, { onConflict: "section" });
            if (error) throw error;

            syncedSections.add(section);
            clearPortfolioCache();
            toast(`Published "${section}" live to Supabase!`);
        } catch (err) {
            console.error(err);
            toast(`Save failed: ${err.message || err}`, true);
        } finally {
            saveBtn.disabled = false;
            saveBtn.innerHTML = prevHtml;
        }
    }

    async function pushAllSections(dataObj) {
        const table = window.SUPABASE_CONFIG?.contentTable || "portfolio_content";
        const rows = SECTIONS.map((sec) => ({ section: sec, data: dataObj[sec] }));
        const { error } = await sb.from(table).upsert(rows, { onConflict: "section" });
        if (error) throw error;
        SECTIONS.forEach((s) => syncedSections.add(s));
        clearPortfolioCache();
    }

    async function uploadFileToSupabase(file, folder) {
        if (!file) return null;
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
    TAB RENDERERS
    =========================*/

    function renderOverview() {
        const skillCount = (state.skills || []).reduce((acc, c) => acc + (c.items?.length || 0), 0);
        const missingCount = SECTIONS.length - syncedSections.size;

        return `
            <div class="a-stats-row">
                <div class="a-stat-card"><strong>${syncedSections.size}/${SECTIONS.length}</strong><span>Sections in Supabase</span></div>
                <div class="a-stat-card"><strong>${(state.projects || []).length}</strong><span>Projects</span></div>
                <div class="a-stat-card"><strong>${(state.certifications?.items || []).length}</strong><span>Certifications</span></div>
                <div class="a-stat-card"><strong>${skillCount}</strong><span>Total Skills</span></div>
            </div>

            ${missingCount > 0 ? `
                <div class="admin-alert warn">
                    <strong>First-time setup:</strong> ${missingCount} section(s) are not yet saved in Supabase (showing local defaults). Click <strong>Sync All Data to Supabase</strong> below to store your entire portfolio in Supabase right now.
                </div>` : `
                <div class="admin-alert success">
                    <strong>All ${SECTIONS.length} sections are synced with Supabase!</strong> Every edit you publish appears live for all visitors immediately.
                </div>`}

            <div class="a-panel">
                <div class="a-panel-head">
                    <h2>Database &amp; Backup Actions</h2>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:12px;">
                    <button type="button" class="a-btn a-btn-primary" id="btn-sync-all">
                        <i class="ri-upload-cloud-line"></i> Sync Current Data to Supabase
                    </button>
                    <button type="button" class="a-btn a-btn-secondary" id="btn-export-json">
                        <i class="ri-download-2-line"></i> Export Backup JSON
                    </button>
                    <button type="button" class="a-btn a-btn-secondary" id="btn-import-json">
                        <i class="ri-file-upload-line"></i> Import JSON Backup
                    </button>
                    <button type="button" class="a-btn a-btn-danger" id="btn-reset-defaults">
                        <i class="ri-refresh-line"></i> Reset Draft to Defaults
                    </button>
                </div>
            </div>

            <div class="a-panel">
                <div class="a-panel-head">
                    <h2>How Image &amp; PDF Uploads Work</h2>
                </div>
                <p style="color:var(--text);font-size:14.5px;line-height:1.7;">
                    Every image and PDF field in <strong>Site &amp; Resume</strong>, <strong>About</strong>, <strong>Experience</strong>, <strong>Projects</strong>, <strong>Achievements</strong>, and <strong>Certifications</strong> has an <strong>Upload</strong> button. Uploaded files are stored in your Supabase Storage bucket (<code>${esc(window.SUPABASE_CONFIG?.storageBucket || "portfolio-assets")}</code>) with admin-only write rules and public read access — max 10 MB per file.
                </p>
            </div>`;
    }

    function renderSite() {
        return `
            <div class="a-panel">
                <div class="a-panel-head"><h2>Brand &amp; Resume</h2></div>
                <div class="a-grid-3">
                    ${inputField("Full Name", "site.name")}
                    ${inputField("Logo First Part (blue)", "site.brandPrefix")}
                    ${inputField("Logo Second Part (white)", "site.brandSuffix")}
                </div>
                <div class="a-grid-2">
                    ${inputField("Role / Title", "site.role")}
                    ${inputField("Location", "site.location")}
                </div>
                ${uploadField("Resume PDF (Updates every Resume button site-wide)", "site.resumeUrl", {
                    accept: "application/pdf",
                    folder: "resume",
                    hint: "Upload a PDF to replace your live resume everywhere on the portfolio."
                })}
            </div>

            <div class="a-panel">
                <div class="a-panel-head"><h2>Global Links &amp; Footer</h2></div>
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
                <div class="a-panel-head"><h2>Hero Section</h2></div>
                <div class="a-grid-3">
                    ${inputField("Top Tag", "home.tag")}
                    ${inputField("Greeting", "home.greeting")}
                    ${inputField("Highlighted Name", "home.highlightName")}
                </div>
                ${textareaField("Typing Titles (one per line)", "home.typingWords", { mode: "lines", rows: 4 })}
                ${textareaField("Hero Bio", "home.bio", { rows: 3 })}
            </div>

            <div class="a-panel">
                <div class="a-panel-head"><h2>Featured Projects &amp; Tech Stack</h2></div>
                <div class="a-grid-2">
                    ${inputField("Featured Section Tag", "home.featuredTag")}
                    ${inputField("Featured Section Heading", "home.featuredHeading")}
                </div>
                ${textareaField("Featured Project Slugs (comma-separated)", "home.featuredSlugs", {
                    mode: "csv",
                    rows: 2,
                    hint: `Available slugs: ${(state.projects || []).map((p) => p.slug).join(", ")}`
                })}
                <div class="a-grid-2">
                    ${inputField("Tech Stack Tag", "home.techStackTag")}
                    ${inputField("Tech Stack Heading", "home.techStackHeading")}
                </div>
                ${textareaField("Tech Stack Badges (comma-separated)", "home.techStack", { mode: "csv", rows: 2 })}
            </div>

            <div class="a-panel">
                <div class="a-panel-head">
                    <h2>Highlight Stats</h2>
                    <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-add="home.stats" data-template="stat"><i class="ri-add-line"></i> Add Stat</button>
                </div>
                ${inputField("Stats Card Heading", "home.statsHeading")}
                ${stats.map((s, i) => `
                    <div class="a-item-card">
                        <div class="a-grid-3" style="align-items:end;">
                            ${inputField("Value", `home.stats.${i}.value`)}
                            ${inputField("Label", `home.stats.${i}.label`)}
                            <div class="a-field" style="justify-content:flex-end;">
                                <button type="button" class="a-btn a-btn-danger a-btn-sm" data-remove="home.stats" data-index="${i}"><i class="ri-delete-bin-line"></i> Remove</button>
                            </div>
                        </div>
                    </div>`).join("")}
            </div>

            <div class="a-panel">
                <div class="a-panel-head"><h2>Bottom Call to Action</h2></div>
                <div class="a-grid-2">
                    ${inputField("CTA Heading", "home.ctaHeading")}
                    ${inputField("CTA Subtitle", "home.ctaSubtitle")}
                </div>
            </div>`;
    }

    function renderAbout() {
        const quickStats = state.about?.quickStats || [];
        const infoCards = state.about?.infoCards || [];
        const pillars = state.about?.pillars || [];

        return `
            <div class="a-panel">
                <div class="a-panel-head"><h2>Profile Card &amp; Intro</h2></div>
                ${uploadField("Profile Avatar Image", "about.avatarUrl", { accept: "image/*", folder: "profile" })}
                <div class="a-grid-3">
                    ${inputField("Profile Name", "about.profileName")}
                    ${inputField("Role Line", "about.role")}
                    ${inputField("Location", "about.location")}
                </div>
                <div class="a-grid-3">
                    ${inputField("Tag", "about.tag")}
                    ${inputField("Heading Start", "about.heading")}
                    ${inputField("Heading Highlight", "about.headingHighlight")}
                </div>
                ${textareaField("Bio Paragraphs (separate paragraphs with a blank line)", "about.paragraphs", {
                    value: (state.about?.paragraphs || []).join("\n\n"),
                    mode: "paragraphs",
                    rows: 6,
                    hint: "Use **text** for bold emphasis."
                })}
            </div>

            <div class="a-panel">
                <div class="a-panel-head">
                    <h2>Quick Stats (Profile Card)</h2>
                    <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-add="about.quickStats" data-template="stat"><i class="ri-add-line"></i> Add Stat</button>
                </div>
                ${quickStats.map((_, i) => `
                    <div class="a-grid-3" style="align-items:end;">
                        ${inputField("Value", `about.quickStats.${i}.value`)}
                        ${inputField("Label", `about.quickStats.${i}.label`)}
                        <div class="a-field"><button type="button" class="a-btn a-btn-danger a-btn-sm" data-remove="about.quickStats" data-index="${i}"><i class="ri-delete-bin-line"></i> Remove</button></div>
                    </div>`).join("")}
            </div>

            <div class="a-panel">
                <div class="a-panel-head">
                    <h2>Info Cards</h2>
                    <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-add="about.infoCards" data-template="infoCard"><i class="ri-add-line"></i> Add Info Card</button>
                </div>
                ${infoCards.map((c, i) => `
                    <div class="a-item-card">
                        <div class="a-item-head">
                            <span class="a-item-title">${esc(c.title || "Info Card")}</span>
                            <div class="a-item-actions">
                                <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-move="about.infoCards" data-index="${i}" data-dir="-1">↑</button>
                                <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-move="about.infoCards" data-index="${i}" data-dir="1">↓</button>
                                <button type="button" class="a-btn a-btn-danger a-btn-sm" data-remove="about.infoCards" data-index="${i}"><i class="ri-delete-bin-line"></i></button>
                            </div>
                        </div>
                        <div class="a-grid-2">
                            ${inputField("Title", `about.infoCards.${i}.title`)}
                            ${inputField("RemixIcon Class", `about.infoCards.${i}.icon`, { placeholder: "ri-graduation-cap-line" })}
                        </div>
                        ${textareaField("Description (supports **bold**)", `about.infoCards.${i}.text`, { rows: 2 })}
                    </div>`).join("")}
            </div>

            <div class="a-panel">
                <div class="a-panel-head">
                    <h2>Core Pillars</h2>
                    <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-add="about.pillars" data-template="pillar"><i class="ri-add-line"></i> Add Pillar</button>
                </div>
                ${pillars.map((p, i) => `
                    <div class="a-item-card">
                        <div class="a-item-head">
                            <span class="a-item-title">${esc(p.title || "Pillar")}</span>
                            <button type="button" class="a-btn a-btn-danger a-btn-sm" data-remove="about.pillars" data-index="${i}"><i class="ri-delete-bin-line"></i></button>
                        </div>
                        <div class="a-grid-2">
                            ${inputField("Title", `about.pillars.${i}.title`)}
                            ${inputField("RemixIcon Class", `about.pillars.${i}.icon`, { placeholder: "ri-layout-masonry-line" })}
                        </div>
                        ${textareaField("Description", `about.pillars.${i}.text`, { rows: 2 })}
                    </div>`).join("")}
            </div>`;
    }

    function renderExperience() {
        const items = state.experience?.items || [];
        return `
            <div class="a-panel">
                <div class="a-panel-head"><h2>Section Header</h2></div>
                <div class="a-grid-2">
                    ${inputField("Tag", "experience.tag")}
                    ${inputField("Heading", "experience.heading")}
                </div>
            </div>

            <div class="a-panel">
                <div class="a-panel-head">
                    <h2>Experience &amp; Internships (${items.length})</h2>
                    <button type="button" class="a-btn a-btn-primary a-btn-sm" data-add="experience.items" data-template="experience"><i class="ri-add-line"></i> Add Experience</button>
                </div>
                ${items.map((item, i) => `
                    <div class="a-item-card">
                        <div class="a-item-head">
                            <span class="a-item-title"><i class="ri-briefcase-line"></i> ${esc(item.title || "New Experience")}</span>
                            <div class="a-item-actions">
                                <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-move="experience.items" data-index="${i}" data-dir="-1">↑</button>
                                <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-move="experience.items" data-index="${i}" data-dir="1">↓</button>
                                <button type="button" class="a-btn a-btn-danger a-btn-sm" data-remove="experience.items" data-index="${i}"><i class="ri-delete-bin-line"></i> Delete</button>
                            </div>
                        </div>
                        <div class="a-grid-3">
                            ${inputField("Date Range", `experience.items.${i}.date`)}
                            ${inputField("Role / Title", `experience.items.${i}.title`)}
                            ${inputField("Company / Organization", `experience.items.${i}.company`)}
                        </div>
                        ${textareaField("Description", `experience.items.${i}.description`, { rows: 2 })}
                        ${textareaField("Bullet Points (one per line, supports **bold**)", `experience.items.${i}.bullets`, { mode: "lines", rows: 4 })}
                        <div class="a-grid-2">
                            ${inputField("Certificate Box Label", `experience.items.${i}.certLabel`)}
                            ${inputField("Certificate Preview Title", `experience.items.${i}.certTitle`)}
                        </div>
                        <div class="a-grid-2">
                            ${uploadField("Certificate Image", `experience.items.${i}.certImg`, { accept: "image/*", folder: "experience" })}
                            ${uploadField("Certificate PDF", `experience.items.${i}.certPdf`, { accept: "application/pdf", folder: "experience" })}
                        </div>
                    </div>`).join("")}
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
                <p style="color:var(--muted);font-size:13.5px;margin-bottom:16px;">Every skill added here automatically updates the Skills page filter AND the Home page 5-second rotating orbit.</p>

                ${categories.map((cat, ci) => `
                    <div class="a-item-card">
                        <div class="a-item-head">
                            <span class="a-item-title"><i class="${esc(cat.icon || "ri-code-line")}"></i> ${esc(cat.title || "Category")} (${(cat.items || []).length})</span>
                            <div class="a-item-actions">
                                <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-move="skills" data-index="${ci}" data-dir="-1">↑</button>
                                <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-move="skills" data-index="${ci}" data-dir="1">↓</button>
                                <button type="button" class="a-btn a-btn-danger a-btn-sm" data-remove="skills" data-index="${ci}"><i class="ri-delete-bin-line"></i> Delete</button>
                            </div>
                        </div>
                        <div class="a-grid-3">
                            ${inputField("Category ID", `skills.${ci}.id`)}
                            ${inputField("Category Title", `skills.${ci}.title`)}
                            ${inputField("Accent Color", `skills.${ci}.accent`, { type: "color" })}
                        </div>
                        <div class="a-grid-2">
                            ${inputField("RemixIcon Class", `skills.${ci}.icon`)}
                            ${inputField("Summary", `skills.${ci}.summary`)}
                        </div>
                        <div style="margin-top:12px;">
                            <div class="a-panel-head" style="margin-bottom:10px;">
                                <label style="font-size:13px;font-weight:600;color:#cbd5e1;">Skills in this category</label>
                                <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-add="skills.${ci}.items" data-template="skillItem"><i class="ri-add-line"></i> Add Skill</button>
                            </div>
                            ${(cat.items || []).map((it, si) => `
                                <div class="a-subitem">
                                    <input class="a-input" placeholder="Full name" data-path="skills.${ci}.items.${si}.name" value="${esc(it.name)}">
                                    <input class="a-input" placeholder="Orbit label" data-path="skills.${ci}.items.${si}.short" value="${esc(it.short)}">
                                    <input class="a-input" placeholder="ri-code-line" data-path="skills.${ci}.items.${si}.icon" value="${esc(it.icon)}">
                                    <input class="a-input" placeholder="Tag" data-path="skills.${ci}.items.${si}.tag" value="${esc(it.tag)}">
                                    <button type="button" class="a-btn a-btn-danger a-btn-sm" data-remove="skills.${ci}.items" data-index="${si}">×</button>
                                </div>`).join("")}
                        </div>
                    </div>`).join("")}
            </div>`;
    }

    function renderProjects() {
        const projects = state.projects || [];
        return `
            <div class="a-panel">
                <div class="a-panel-head">
                    <h2>Projects &amp; Case Studies (${projects.length})</h2>
                    <button type="button" class="a-btn a-btn-primary a-btn-sm" data-add="projects" data-template="project"><i class="ri-add-line"></i> Add Project</button>
                </div>
                <p style="color:var(--muted);font-size:13.5px;margin-bottom:16px;">New projects automatically get a working Case Study page at <code>project.html?slug=your-slug</code>.</p>

                ${projects.map((p, i) => `
                    <div class="a-item-card">
                        <div class="a-item-head">
                            <span class="a-item-title"><i class="${esc(p.icon || "ri-folder-3-line")}"></i> ${esc(p.title || "New Project")}</span>
                            <div class="a-item-actions">
                                <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-move="projects" data-index="${i}" data-dir="-1">↑</button>
                                <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-move="projects" data-index="${i}" data-dir="1">↓</button>
                                <button type="button" class="a-btn a-btn-danger a-btn-sm" data-remove="projects" data-index="${i}"><i class="ri-delete-bin-line"></i> Delete</button>
                            </div>
                        </div>
                        <div class="a-grid-3">
                            ${inputField("Project Title", `projects.${i}.title`)}
                            ${inputField("Slug (URL id)", `projects.${i}.slug`, { placeholder: "my-new-project" })}
                            ${inputField("Card Badge", `projects.${i}.badge`, { placeholder: "Full Stack Web App" })}
                        </div>
                        <div class="a-grid-3">
                            ${inputField("Card Icon Class", `projects.${i}.icon`, { placeholder: "ri-code-s-slash-line" })}
                            ${inputField("Case Study Top Tag", `projects.${i}.caseStudyTag`)}
                            ${inputField("Live Button Label", `projects.${i}.liveLabel`, { placeholder: "View Live App" })}
                        </div>
                        <div class="a-grid-2">
                            ${inputField("GitHub URL", `projects.${i}.githubUrl`, { type: "url" })}
                            ${inputField("Live Demo URL", `projects.${i}.liveUrl`, { type: "url" })}
                        </div>
                        ${uploadField("Optional Cover Image", `projects.${i}.imageUrl`, { accept: "image/*", folder: "projects" })}
                        <div class="a-grid-2">
                            ${textareaField("Short Summary (Projects page)", `projects.${i}.summary`, { rows: 2 })}
                            ${textareaField("Home Card Summary", `projects.${i}.homeSummary`, { rows: 2 })}
                        </div>
                        <div class="a-grid-2">
                            ${textareaField("Card Tech Tags (comma-separated)", `projects.${i}.tech`, { mode: "csv", rows: 2 })}
                            ${textareaField("Case Study Tech Tags (comma-separated)", `projects.${i}.detailTech`, { mode: "csv", rows: 2 })}
                        </div>
                        <div class="a-grid-2">
                            ${textareaField("Problem", `projects.${i}.problem`, { rows: 3 })}
                            ${textareaField("Solution (supports **bold**)", `projects.${i}.solution`, { rows: 3 })}
                        </div>
                        <div class="a-grid-2">
                            ${inputField("Features Box Heading", `projects.${i}.featuresHeading`, { placeholder: "Key Features" })}
                            ${textareaField("Features / Models (one per line)", `projects.${i}.features`, { mode: "lines", rows: 3 })}
                        </div>
                        <div class="a-grid-2">
                            ${textareaField("Implementation", `projects.${i}.implementation`, { rows: 3 })}
                            ${textareaField("Results (supports **bold**)", `projects.${i}.results`, { rows: 3 })}
                        </div>
                    </div>`).join("")}
            </div>`;
    }

    function renderEducation() {
        const items = state.education?.items || [];
        return `
            <div class="a-panel">
                <div class="a-panel-head"><h2>Section Header</h2></div>
                <div class="a-grid-2">
                    ${inputField("Tag", "education.tag")}
                    ${inputField("Heading", "education.heading")}
                </div>
            </div>

            <div class="a-panel">
                <div class="a-panel-head">
                    <h2>Education Entries (${items.length})</h2>
                    <button type="button" class="a-btn a-btn-primary a-btn-sm" data-add="education.items" data-template="education"><i class="ri-add-line"></i> Add Education</button>
                </div>
                ${items.map((item, i) => `
                    <div class="a-item-card">
                        <div class="a-item-head">
                            <span class="a-item-title"><i class="ri-graduation-cap-line"></i> ${esc(item.degree || "Education Entry")}</span>
                            <div class="a-item-actions">
                                <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-move="education.items" data-index="${i}" data-dir="-1">↑</button>
                                <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-move="education.items" data-index="${i}" data-dir="1">↓</button>
                                <button type="button" class="a-btn a-btn-danger a-btn-sm" data-remove="education.items" data-index="${i}"><i class="ri-delete-bin-line"></i> Delete</button>
                            </div>
                        </div>
                        <div class="a-grid-3">
                            ${inputField("Date Range", `education.items.${i}.date`)}
                            ${inputField("Degree / Program", `education.items.${i}.degree`)}
                            ${inputField("Institution", `education.items.${i}.institution`)}
                        </div>
                        ${textareaField("Description", `education.items.${i}.description`, { rows: 2 })}
                        ${textareaField("Highlights / Bullets (one per line)", `education.items.${i}.bullets`, { mode: "lines", rows: 3 })}
                    </div>`).join("")}
            </div>`;
    }

    function renderAchievements() {
        const highlights = state.achievements?.highlights || [];
        const items = state.achievements?.items || [];

        return `
            <div class="a-panel">
                <div class="a-panel-head"><h2>Header &amp; Highlight Boxes</h2></div>
                <div class="a-grid-2">
                    ${inputField("Tag", "achievements.tag")}
                    ${inputField("Heading", "achievements.heading")}
                </div>
                ${inputField("Subtitle", "achievements.subtitle")}
                <div class="a-panel-head" style="margin-top:10px;">
                    <label style="font-size:13px;font-weight:600;color:#cbd5e1;">Top Highlight Boxes</label>
                    <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-add="achievements.highlights" data-template="stat"><i class="ri-add-line"></i> Add Box</button>
                </div>
                ${highlights.map((_, i) => `
                    <div class="a-grid-3" style="align-items:end;">
                        ${inputField("Value", `achievements.highlights.${i}.value`)}
                        ${inputField("Label", `achievements.highlights.${i}.label`)}
                        <div class="a-field"><button type="button" class="a-btn a-btn-danger a-btn-sm" data-remove="achievements.highlights" data-index="${i}"><i class="ri-delete-bin-line"></i> Remove</button></div>
                    </div>`).join("")}
            </div>

            <div class="a-panel">
                <div class="a-panel-head">
                    <h2>Achievements &amp; Prizes (${items.length})</h2>
                    <button type="button" class="a-btn a-btn-primary a-btn-sm" data-add="achievements.items" data-template="achievement"><i class="ri-add-line"></i> Add Achievement</button>
                </div>
                ${items.map((item, i) => `
                    <div class="a-item-card">
                        <div class="a-item-head">
                            <span class="a-item-title"><i class="${esc(item.icon || "ri-trophy-line")}"></i> ${esc(item.title || "Achievement")}</span>
                            <div class="a-item-actions">
                                <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-move="achievements.items" data-index="${i}" data-dir="-1">↑</button>
                                <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-move="achievements.items" data-index="${i}" data-dir="1">↓</button>
                                <button type="button" class="a-btn a-btn-danger a-btn-sm" data-remove="achievements.items" data-index="${i}"><i class="ri-delete-bin-line"></i> Delete</button>
                            </div>
                        </div>
                        <div class="a-grid-3">
                            ${inputField("Title", `achievements.items.${i}.title`)}
                            ${selectField("Filter Category", `achievements.items.${i}.category`, [
                                { value: "hackathon", label: "Hackathons & Prizes" },
                                { value: "academic", label: "Academic" },
                                { value: "coding", label: "Coding Platforms" }
                            ])}
                            ${inputField("Category Pill Label", `achievements.items.${i}.categoryLabel`, { placeholder: "Hackathon" })}
                        </div>
                        <div class="a-grid-3">
                            ${inputField("Prize Badge Text", `achievements.items.${i}.prizeBadge`, { placeholder: "1st Prize" })}
                            ${inputField("Icon Class", `achievements.items.${i}.icon`, { placeholder: "ri-trophy-fill" })}
                            ${inputField("Accent Color", `achievements.items.${i}.accent`, { type: "color" })}
                        </div>
                        ${textareaField("Description (supports **bold**)", `achievements.items.${i}.description`, { rows: 3 })}
                        <div class="a-grid-3">
                            ${inputField("Footer Note", `achievements.items.${i}.metaNote`, { placeholder: "Project: WayMate" })}
                            ${inputField("Optional Link URL", `achievements.items.${i}.linkUrl`, { placeholder: "waymate.html or https://..." })}
                            ${inputField("Link Label", `achievements.items.${i}.linkLabel`, { placeholder: "View Case Study" })}
                        </div>
                        <div class="a-grid-2">
                            ${uploadField("Prize Certificate Image (optional)", `achievements.items.${i}.certImg`, { accept: "image/*", folder: "achievements" })}
                            ${uploadField("Prize Certificate PDF (optional)", `achievements.items.${i}.certPdf`, { accept: "application/pdf", folder: "achievements" })}
                        </div>
                    </div>`).join("")}
            </div>`;
    }

    function renderCertifications() {
        const items = state.certifications?.items || [];
        return `
            <div class="a-panel">
                <div class="a-panel-head"><h2>Section Header</h2></div>
                <div class="a-grid-2">
                    ${inputField("Tag", "certifications.tag")}
                    ${inputField("Heading", "certifications.heading")}
                </div>
                ${inputField("Subtitle", "certifications.subtitle")}
            </div>

            <div class="a-panel">
                <div class="a-panel-head">
                    <h2>Certifications (${items.length})</h2>
                    <button type="button" class="a-btn a-btn-primary a-btn-sm" data-add="certifications.items" data-template="certification"><i class="ri-add-line"></i> Add Certification</button>
                </div>
                ${items.map((item, i) => `
                    <div class="a-item-card">
                        <div class="a-item-head">
                            <span class="a-item-title"><i class="${esc(item.issuerIcon || "ri-award-line")}"></i> ${esc(item.title || "Certification")}</span>
                            <div class="a-item-actions">
                                <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-move="certifications.items" data-index="${i}" data-dir="-1">↑</button>
                                <button type="button" class="a-btn a-btn-secondary a-btn-sm" data-move="certifications.items" data-index="${i}" data-dir="1">↓</button>
                                <button type="button" class="a-btn a-btn-danger a-btn-sm" data-remove="certifications.items" data-index="${i}"><i class="ri-delete-bin-line"></i> Delete</button>
                            </div>
                        </div>
                        <div class="a-grid-3">
                            ${inputField("Certificate Name", `certifications.items.${i}.title`)}
                            ${inputField("Issuer", `certifications.items.${i}.issuer`)}
                            ${inputField("Date / Validity", `certifications.items.${i}.date`)}
                        </div>
                        <div class="a-grid-3">
                            ${inputField("Issuer Icon Class", `certifications.items.${i}.issuerIcon`, { placeholder: "ri-award-line" })}
                            ${inputField("Credential ID / Details", `certifications.items.${i}.serial`)}
                            ${inputField("Verify Button Label", `certifications.items.${i}.verifyLabel`, { placeholder: "Verify Credential" })}
                        </div>
                        ${inputField("Official Verification URL", `certifications.items.${i}.verifyUrl`, { type: "url", placeholder: "https://..." })}
                        <div class="a-grid-2">
                            ${uploadField("Certificate Thumbnail / Preview Image", `certifications.items.${i}.imgUrl`, { accept: "image/*", folder: "certifications" })}
                            ${uploadField("Certificate PDF", `certifications.items.${i}.pdfUrl`, { accept: "application/pdf", folder: "certifications" })}
                        </div>
                    </div>`).join("")}
            </div>`;
    }

    function renderContact() {
        return `
            <div class="a-panel">
                <div class="a-panel-head"><h2>Contact Page Details</h2></div>
                <div class="a-grid-2">
                    ${inputField("Top Tag", "contact.tag")}
                    ${inputField("Heading", "contact.heading")}
                </div>
                ${textareaField("Intro Paragraph", "contact.introText", { rows: 3 })}
                <div class="a-grid-2">
                    ${inputField("Email", "contact.email", { type: "email" })}
                    ${inputField("Phone", "contact.phone")}
                    ${inputField("LinkedIn Display Label", "contact.linkedinLabel")}
                    ${inputField("LinkedIn URL", "contact.linkedinUrl", { type: "url" })}
                    ${inputField("GitHub Display Label", "contact.githubLabel")}
                    ${inputField("GitHub URL", "contact.githubUrl", { type: "url" })}
                </div>
                ${inputField("Location", "contact.location")}
            </div>`;
    }

    function renderSecurity() {
        return `
            <div class="a-panel" style="max-width:560px;">
                <div class="a-panel-head"><h2>Change Admin Password</h2></div>
                <p style="color:var(--muted);font-size:14px;line-height:1.65;margin-bottom:18px;">
                    Your password is managed securely by <strong>Supabase Auth</strong> (hashed server-side, never stored in GitHub or frontend code). Updating it here applies immediately across all your devices.
                </p>
                <form id="change-password-form">
                    <div class="a-field">
                        <label for="pw-current">Current Password</label>
                        <input id="pw-current" type="password" class="a-input" required placeholder="Enter current password">
                    </div>
                    <div class="a-field">
                        <label for="pw-new">New Password</label>
                        <input id="pw-new" type="password" class="a-input" required minlength="8" placeholder="At least 8 characters">
                    </div>
                    <div class="a-field">
                        <label for="pw-confirm">Confirm New Password</label>
                        <input id="pw-confirm" type="password" class="a-input" required minlength="8" placeholder="Re-enter new password">
                    </div>
                    <button type="submit" id="pw-submit-btn" class="a-btn a-btn-primary">
                        <i class="ri-key-2-line"></i> Update Password
                    </button>
                </form>
            </div>

            <div class="a-panel" style="max-width:560px;">
                <div class="a-panel-head"><h2>Signed-In Admin Session</h2></div>
                <p style="color:var(--text);font-size:14px;margin-bottom:14px;">Email: <strong>${esc(currentUser?.email || "")}</strong></p>
                <button type="button" id="sec-signout-btn" class="a-btn a-btn-danger">
                    <i class="ri-logout-box-r-line"></i> Sign Out of Admin Panel
                </button>
            </div>`;
    }

    const TEMPLATES = {
        stat: () => ({ value: "New", label: "Label" }),
        infoCard: () => ({ icon: "ri-information-line", title: "New Card", text: "Description here." }),
        pillar: () => ({ icon: "ri-star-line", title: "New Pillar", text: "Description here." }),
        experience: () => ({
            id: `exp-${Date.now()}`,
            date: "Month YYYY – Month YYYY",
            title: "Role Title",
            company: "Organization",
            description: "Summary of your work.",
            bullets: ["Key contribution"],
            certLabel: "Internship Certificate",
            certTitle: "Internship Certificate",
            certImg: "",
            certPdf: ""
        }),
        skillCategory: () => ({
            id: `cat-${Date.now()}`,
            title: "New Category",
            icon: "ri-code-line",
            accent: "#3b82f6",
            summary: "Brief summary of this skill group.",
            items: [{ name: "Skill Name", short: "Skill", icon: "ri-checkbox-blank-circle-line", tag: "Tag" }]
        }),
        skillItem: () => ({ name: "New Skill", short: "Skill", icon: "ri-code-s-slash-line", tag: "Tag" }),
        project: () => ({
            slug: `project-${Date.now()}`,
            caseStudyTag: "CASE STUDY",
            legacyPage: "",
            badge: "Web App",
            icon: "ri-code-s-slash-line",
            title: "New Project",
            homeSummary: "Short summary shown on the home page.",
            summary: "Summary shown on the projects page.",
            tech: ["React", "Node.js"],
            detailTech: ["React", "Node.js"],
            githubUrl: "",
            liveUrl: "",
            liveLabel: "View Live App",
            imageUrl: "",
            problem: "",
            solution: "",
            featuresHeading: "Key Features",
            features: ["Feature 1"],
            implementation: "",
            results: ""
        }),
        education: () => ({
            date: "YYYY – YYYY",
            degree: "Degree / Program",
            institution: "Institution Name",
            description: "Overview of your studies.",
            bullets: ["Highlight"]
        }),
        achievement: () => ({
            category: "hackathon",
            categoryLabel: "Hackathon",
            accent: "#fbbf24",
            icon: "ri-trophy-line",
            badgeIcon: "ri-award-line",
            prizeBadge: "Prize",
            title: "New Achievement",
            description: "Describe what you accomplished.",
            metaIcon: "ri-award-line",
            metaNote: "Event / Year",
            linkUrl: "",
            linkLabel: "",
            certImg: "",
            certPdf: ""
        }),
        certification: () => ({
            issuer: "Issuer Name",
            issuerIcon: "ri-award-line",
            date: "Month YYYY",
            title: "Certification Name",
            serial: "",
            imgUrl: "",
            pdfUrl: "",
            verifyUrl: "",
            verifyLabel: "Verify Credential"
        })
    };

    function renderActiveTab() {
        const [title, subtitle] = TAB_META[activeTab] || ["Admin", ""];
        tabTitleEl.textContent = title;
        tabSubEl.textContent = subtitle;

        document.querySelectorAll("#admin-nav button").forEach((b) => {
            b.classList.toggle("active", b.dataset.tab === activeTab);
        });

        const isEditableSection = SECTIONS.includes(activeTab);
        saveBtn.classList.toggle("hidden", !isEditableSection);

        let html = "";
        switch (activeTab) {
            case "overview": html = renderOverview(); break;
            case "site": html = renderSite(); break;
            case "home": html = renderHome(); break;
            case "about": html = renderAbout(); break;
            case "experience": html = renderExperience(); break;
            case "skills": html = renderSkills(); break;
            case "projects": html = renderProjects(); break;
            case "education": html = renderEducation(); break;
            case "achievements": html = renderAchievements(); break;
            case "certifications": html = renderCertifications(); break;
            case "contact": html = renderContact(); break;
            case "security": html = renderSecurity(); break;
        }
        contentArea.innerHTML = html;
        bindOverviewOrSecurity();
    }

    function bindOverviewOrSecurity() {
        document.getElementById("btn-sync-all")?.addEventListener("click", async (e) => {
            const btn = e.currentTarget;
            if (!confirm("Upload all 10 current sections to Supabase? Existing rows in Supabase will be updated.")) return;
            btn.disabled = true;
            try {
                await pushAllSections(state);
                toast("All 10 sections synced to Supabase!");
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
                    toast("JSON loaded into draft. Click 'Sync Current Data to Supabase' to publish.");
                    renderActiveTab();
                } catch {
                    toast("Invalid JSON file.", true);
                }
            };
            picker.click();
        });

        document.getElementById("btn-reset-defaults")?.addEventListener("click", () => {
            if (!confirm("Reset local draft back to default portfolio data? (Supabase won't change until you click Sync or Save.)")) return;
            state = deepClone(window.PORTFOLIO_DEFAULTS || {});
            toast("Draft reset to defaults.");
            renderActiveTab();
        });

        document.getElementById("sec-signout-btn")?.addEventListener("click", handleSignOut);

        document.getElementById("change-password-form")?.addEventListener("submit", async (e) => {
            e.preventDefault();
            const currentPw = document.getElementById("pw-current").value;
            const newPw = document.getElementById("pw-new").value;
            const confirmPw = document.getElementById("pw-confirm").value;
            const btn = document.getElementById("pw-submit-btn");

            if (newPw !== confirmPw) {
                toast("New passwords do not match.", true);
                return;
            }
            if (newPw.length < 8) {
                toast("New password must be at least 8 characters.", true);
                return;
            }

            btn.disabled = true;
            try {
                // Re-authenticate with current password before updating
                const { error: authErr } = await sb.auth.signInWithPassword({
                    email: currentUser.email,
                    password: currentPw
                });
                if (authErr) throw new Error("Current password is incorrect.");

                const { error: updErr } = await sb.auth.updateUser({ password: newPw });
                if (updErr) throw updErr;

                e.target.reset();
                toast("Password updated successfully!");
            } catch (err) {
                toast(err.message || "Could not update password.", true);
            } finally {
                btn.disabled = false;
            }
        });
    }

    /*========================
    DELEGATED EDITOR EVENTS
    =========================*/

    contentArea.addEventListener("input", (e) => {
        const el = e.target;
        const path = el.dataset.path;
        if (!path) return;
        const mode = el.dataset.mode;

        let value = el.value;
        if (mode === "lines") {
            value = el.value.split("\n").map((s) => s.trim()).filter(Boolean);
        } else if (mode === "csv") {
            value = el.value.split(",").map((s) => s.trim()).filter(Boolean);
        } else if (mode === "paragraphs") {
            value = el.value.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
        }
        setByPath(state, path, value);
    });

    contentArea.addEventListener("change", (e) => {
        const el = e.target;
        if (el.tagName === "SELECT" && el.dataset.path) {
            setByPath(state, el.dataset.path, el.value);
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
                renderActiveTab();
            }
            return;
        }

        const remBtn = e.target.closest("[data-remove]");
        if (remBtn) {
            const path = remBtn.dataset.remove;
            const idx = Number(remBtn.dataset.index);
            const arr = getByPath(state, path);
            if (Array.isArray(arr) && !Number.isNaN(idx)) {
                arr.splice(idx, 1);
                renderActiveTab();
            }
            return;
        }

        const moveBtn = e.target.closest("[data-move]");
        if (moveBtn) {
            const path = moveBtn.dataset.move;
            const idx = Number(moveBtn.dataset.index);
            const dir = Number(moveBtn.dataset.dir);
            const arr = getByPath(state, path);
            if (Array.isArray(arr)) {
                moveArrayItem(arr, idx, dir);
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
                if (file.size > 10 * 1024 * 1024) {
                    toast("File must be under 10 MB.", true);
                    return;
                }
                const orig = uploadBtn.innerHTML;
                uploadBtn.disabled = true;
                uploadBtn.innerHTML = `<i class="ri-loader-4-line"></i> Uploading…`;
                try {
                    const url = await uploadFileToSupabase(file, folder);
                    setByPath(state, targetPath, url);
                    toast("Uploaded to Supabase Storage! Click Save & Publish to apply.");
                    renderActiveTab();
                } catch (err) {
                    toast(`Upload failed: ${err.message}`, true);
                } finally {
                    uploadBtn.disabled = false;
                    uploadBtn.innerHTML = orig;
                }
            };
            picker.click();
        }
    });

    /*========================
    NAV, SAVE & AUTH FLOW
    =========================*/

    document.getElementById("admin-nav")?.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-tab]");
        if (!btn) return;
        activeTab = btn.dataset.tab;
        renderActiveTab();
    });

    saveBtn?.addEventListener("click", () => {
        if (SECTIONS.includes(activeTab)) {
            saveSection(activeTab);
        }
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
            showLoginError("Access denied: this account is not authorized as an admin in public.admin_users.");
            return;
        }
        currentUser = user;
        userEmailEl.textContent = user.email || "";
        clearLoginError();
        loginView.classList.add("hidden");
        dashView.classList.remove("hidden");
        await loadRemoteData();
        renderActiveTab();
    }

    loginForm?.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearLoginError();

        if (!sb) {
            showLoginError("Supabase is not configured yet. Follow the setup instructions in supabase/schema.sql and js/supabase-config.js.");
            return;
        }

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
        if (data?.session?.user) {
            await enterDashboard(data.session.user);
        }
    }

    boot();
})();
