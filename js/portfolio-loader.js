/*==========================================================
PORTFOLIO DYNAMIC LOADER (Supabase-First, Zero Stale Flash)
Always renders fresh live data from Supabase with no flash
of old hardcoded HTML or old images.
Falls back to `window.PORTFOLIO_DEFAULTS` only if offline
or if a section row is missing in Supabase.
==========================================================*/

(function () {
    const CACHE_KEY = "vsk_portfolio_cache_v2";
    const CACHE_TTL_MS = 20 * 1000;

    function esc(str) {
        return String(str ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function richText(str) {
        return esc(str).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    }

    function safeUrl(url, allowRelative = true) {
        const u = String(url ?? "").trim();
        if (!u) return "";
        if (/^(https?:\/\/|mailto:|tel:)/i.test(u)) return u;
        if (allowRelative && !/^(javascript:|data:|vbscript:)/i.test(u)) return u;
        return "";
    }

    function autoIcon(text, ctx, explicit) {
        if (typeof window.resolveIcon === "function") {
            return window.resolveIcon(text, ctx, explicit);
        }
        return explicit || "ri-star-line";
    }

    function iconHtml(text, ctx, explicit, imgClass = "custom-icon-img") {
        if (typeof window.renderIconHtml === "function") {
            return window.renderIconHtml(text, ctx, explicit, imgClass);
        }
        return `<i class="${esc(autoIcon(text, ctx, explicit))}"></i>`;
    }

    function autoAchAccent(category, title, explicit) {
        if (typeof window.resolveAchievementAccent === "function") {
            return window.resolveAchievementAccent(category, title);
        }
        return explicit || "#60a5fa";
    }

    const LEGACY_PROJECT_MAP = {
        "waymate.html": "waymate",
        "stock market.html": "stock-market-analytics",
        "smart campus navigator.html": "smart-campus-navigator",
        "student management system.html": "student-management-system"
    };

    function normalizeInternalLink(url) {
        const u = safeUrl(url);
        if (!u) return "";
        const lower = decodeURIComponent(u).toLowerCase();
        if (LEGACY_PROJECT_MAP[lower]) {
            return `project.html?slug=${encodeURIComponent(LEGACY_PROJECT_MAP[lower])}`;
        }
        return u;
    }

    function projectLink(proj) {
        if (!proj) return "projects.html";
        return `project.html?slug=${encodeURIComponent(proj.slug || "")}`;
    }

    function deepClone(obj) {
        return JSON.parse(JSON.stringify(obj));
    }

    function isPageReload() {
        try {
            const nav = performance.getEntriesByType?.("navigation")?.[0];
            if (nav) return nav.type === "reload";
            return performance.navigation?.type === 1;
        } catch {
            return false;
        }
    }

    function readCache() {
        if (isPageReload()) return null;
        try {
            const raw = sessionStorage.getItem(CACHE_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (!parsed || !parsed.data || Date.now() - parsed.ts > CACHE_TTL_MS) return null;
            return parsed.data;
        } catch {
            return null;
        }
    }

    function writeCache(data) {
        try {
            sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data }));
        } catch {}
    }

    window.clearPortfolioCache = function () {
        try {
            sessionStorage.removeItem(CACHE_KEY);
            sessionStorage.removeItem("vsk_portfolio_cache_v1");
        } catch {}
    };

    function mergeData(defaults, remoteMap) {
        const out = deepClone(defaults || {});
        if (!remoteMap || typeof remoteMap !== "object") return out;

        Object.keys(remoteMap).forEach((section) => {
            const val = remoteMap[section];
            if (val === undefined || val === null) return;
            if (Array.isArray(val)) {
                out[section] = val;
            } else if (typeof val === "object" && out[section] && typeof out[section] === "object" && !Array.isArray(out[section])) {
                out[section] = { ...out[section], ...val };
            } else {
                out[section] = val;
            }
        });
        return out;
    }

    function applyFavicon(url) {
        const href = safeUrl(url);
        if (!href) return;
        const head = document.head || document.getElementsByTagName("head")[0];
        if (!head) return;

        let typeAttr = "image/png";
        if (/\.ico(\?|$)/i.test(href)) typeAttr = "image/x-icon";
        else if (/\.svg(\?|$)/i.test(href)) typeAttr = "image/svg+xml";
        else if (/\.webp(\?|$)/i.test(href)) typeAttr = "image/webp";
        else if (/\.jpe?g(\?|$)/i.test(href)) typeAttr = "image/jpeg";

        const cacheBusted = href + (href.includes("?") ? "&" : "?") + "fv=" + encodeURIComponent(String(href).slice(-12));

        head.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]').forEach((el) => el.remove());

        const link = document.createElement("link");
        link.rel = "icon";
        link.type = typeAttr;
        link.href = cacheBusted;
        head.appendChild(link);

        const shortcut = document.createElement("link");
        shortcut.rel = "shortcut icon";
        shortcut.href = cacheBusted;
        head.appendChild(shortcut);

        const apple = document.createElement("link");
        apple.rel = "apple-touch-icon";
        apple.href = cacheBusted;
        head.appendChild(apple);
    }

    function applyGlobalChrome(data) {
        const site = data.site || {};

        if (site.faviconUrl) {
            applyFavicon(site.faviconUrl);
        }

        document.querySelectorAll("header .logo").forEach((el) => {
            el.innerHTML = `<span>${esc(site.brandPrefix || "V")}</span>${esc(site.brandSuffix || "S")}`;
        });

        const resumeHref = safeUrl(site.resumeUrl);
        if (resumeHref) {
            document.querySelectorAll("a.resume-btn, a[download]").forEach((a) => {
                a.href = resumeHref;
            });
        }

        const footerBrand = document.querySelector("footer .footer-brand h3");
        if (footerBrand && site.name) footerBrand.textContent = site.name;

        const footerGithub = document.querySelector('footer .footer-socials a[aria-label="GitHub"]');
        if (footerGithub && site.githubUrl) footerGithub.href = safeUrl(site.githubUrl);

        const footerLinkedin = document.querySelector('footer .footer-socials a[aria-label="LinkedIn"]');
        if (footerLinkedin && site.linkedinUrl) footerLinkedin.href = safeUrl(site.linkedinUrl);

        const footerEmail = document.querySelector('footer .footer-socials a[aria-label^="Email"]');
        if (footerEmail) {
            const gmail = site.gmailUrl || (site.email ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(site.email)}` : "");
            if (gmail) footerEmail.href = safeUrl(gmail);
        }

        const copyright = document.querySelector("footer .copyright");
        if (copyright && site.copyright) copyright.textContent = site.copyright;
    }

    function renderHome(data) {
        const home = data.home || {};
        const site = data.site || {};
        const projects = Array.isArray(data.projects) ? data.projects : [];

        const tag = document.querySelector(".hero-left .tag");
        if (tag && home.tag) tag.textContent = home.tag;

        const h1 = document.querySelector(".hero-left h1");
        if (h1 && home.highlightName) {
            h1.innerHTML = `${esc(home.greeting || "Hi, I'm")} <span>${esc(home.highlightName)}</span>`;
        }

        const bio = document.querySelector(".hero-left > p:not(.tag)");
        if (bio && home.bio) bio.textContent = home.bio;

        if (Array.isArray(home.typingWords) && typeof window.setTypingWords === "function") {
            window.setTypingWords(home.typingWords);
        }

        const gh = document.querySelector('.hero-left .social-links a[aria-label="GitHub"]');
        if (gh && site.githubUrl) gh.href = safeUrl(site.githubUrl);
        const li = document.querySelector('.hero-left .social-links a[aria-label="LinkedIn"]');
        if (li && site.linkedinUrl) li.href = safeUrl(site.linkedinUrl);
        const em = document.querySelector('.hero-left .social-links a[aria-label^="Email"]');
        if (em) {
            const gmail = site.gmailUrl || (site.email ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(site.email)}` : "");
            if (gmail) em.href = safeUrl(gmail);
        }

        const featTag = document.querySelector(".featured .section-header p");
        if (featTag && home.featuredTag) featTag.textContent = home.featuredTag;
        const featH2 = document.querySelector(".featured .section-header h2");
        if (featH2 && home.featuredHeading) featH2.textContent = home.featuredHeading;

        const featGrid = document.querySelector(".featured .project-grid");
        if (featGrid && projects.length) {
            const slugs = Array.isArray(home.featuredSlugs) && home.featuredSlugs.length
                ? home.featuredSlugs
                : projects.slice(0, 3).map((p) => p.slug);
            let featured = slugs.map((s) => projects.find((p) => p.slug === s)).filter(Boolean);
            if (!featured.length) featured = projects.slice(0, 3);

            featGrid.innerHTML = featured
                .map(
                    (p, i) => {
                        const img = safeUrl(p.imageUrl);
                        const tech = Array.isArray(p.tech) ? p.tech.slice(0, 3) : [];
                        return `
                        <a href="${esc(projectLink(p))}" class="project-card home-project-card show">
                            <div class="project-visual ${img ? "has-image" : ""}">
                                ${img
                                    ? `<img src="${esc(img)}" alt="${esc(p.title)}" loading="lazy">`
                                    : `<div class="project-visual-icon">${iconHtml(`${p.title || ""} ${p.badge || ""} ${tech.join(" ")}`, "project", p.icon, "custom-icon-img lg")}</div>`}
                                <span class="project-num-pill">${String(i + 1).padStart(2, "0")}</span>
                                ${p.badge ? `<span class="project-float-badge">${esc(p.badge)}</span>` : ""}
                            </div>
                            <div class="project-content">
                                <h3>${esc(p.title)}</h3>
                                <p>${esc(p.homeSummary || p.summary)}</p>
                                ${tech.length ? `<div class="project-tech">${tech.map((t) => `<span>${esc(t)}</span>`).join("")}</div>` : ""}
                                <span class="project-cta-link">View Case Study <i class="ri-arrow-right-line"></i></span>
                            </div>
                        </a>`;
                    }
                )
                .join("");
        }

        const stackTag = document.querySelector(".skills-preview .section-header p");
        if (stackTag && home.techStackTag) stackTag.textContent = home.techStackTag;
        const stackH2 = document.querySelector(".skills-preview .section-header h2");
        if (stackH2 && home.techStackHeading) stackH2.textContent = home.techStackHeading;

        const stackGrid = document.querySelector(".skills-preview .stack-grid");
        if (stackGrid && Array.isArray(home.techStack)) {
            stackGrid.innerHTML = home.techStack.map((t) => `<div class="show">${esc(t)}</div>`).join("");
        }

        const statsH2 = document.querySelector(".achievement .achievement-card h2");
        if (statsH2 && home.statsHeading) statsH2.textContent = home.statsHeading;
        const statsGrid = document.querySelector(".achievement .stats");
        if (statsGrid && Array.isArray(home.stats)) {
            statsGrid.innerHTML = home.stats
                .map(
                    (s) => `
                    <div>
                        <h3>${esc(s.value)}</h3>
                        <p>${esc(s.label)}</p>
                    </div>`
                )
                .join("");
        }

        const ctaH2 = document.querySelector(".cta h2");
        if (ctaH2 && home.ctaHeading) ctaH2.textContent = home.ctaHeading;
        const ctaP = document.querySelector(".cta p");
        if (ctaP && home.ctaSubtitle) ctaP.textContent = home.ctaSubtitle;

        if (typeof window.initSkillOrbit === "function") window.initSkillOrbit();
    }

    function renderAbout(data) {
        const about = data.about || {};
        const container = document.querySelector(".about-grid");
        if (!container) return;

        const avatarSrc = safeUrl(about.avatarUrl || "assets/icons/favicon.png");
        const quickStats = Array.isArray(about.quickStats) ? about.quickStats : [];
        const paragraphs = Array.isArray(about.paragraphs) ? about.paragraphs : [];
        const infoCards = Array.isArray(about.infoCards) ? about.infoCards : [];
        const pillars = Array.isArray(about.pillars) ? about.pillars : [];
        const resumeHref = safeUrl(data.site?.resumeUrl || "assets/resume/Vivek_Sai_Katuri_Resume.pdf");

        container.innerHTML = `
            <div class="about-profile-card">
                <div class="about-avatar">
                    <img src="${esc(avatarSrc)}" alt="${esc(about.profileName || data.site?.name || "Profile")}">
                </div>
                <h3>${esc(about.profileName || data.site?.name || "")}</h3>
                <p class="about-role">${esc(about.role || "")}</p>
                <p class="about-location"><i class="ri-map-pin-line"></i> ${esc(about.location || "")}</p>

                <div class="about-quick-stats">
                    ${quickStats
                        .map(
                            (st) => `
                            <div>
                                <strong>${esc(st.value)}</strong>
                                <span>${esc(st.label)}</span>
                            </div>`
                        )
                        .join("")}
                </div>

                <div class="about-profile-actions">
                    <a href="skills.html" class="primary-btn"><i class="ri-sparkling-line"></i> Explore Skills</a>
                    <a href="projects.html" class="secondary-btn"><i class="ri-folder-3-line"></i> View Projects</a>
                    <a href="${esc(resumeHref)}" target="_blank" rel="noopener noreferrer" download class="secondary-btn"><i class="ri-download-line"></i> Download Resume</a>
                </div>
            </div>

            <div class="about-content">
                <p class="tag">${esc(about.tag || "ABOUT ME")}</p>
                <h2>${esc(about.heading || "")} <span>${esc(about.headingHighlight || "")}</span></h2>

                ${paragraphs.map((p) => `<p>${richText(p)}</p>`).join("")}

                <div class="about-info">
                    ${infoCards
                        .map(
                            (card) => `
                            <div class="info-card show">
                                <h4>${iconHtml(card.title, "info", card.icon, "custom-icon-img sm")} ${esc(card.title)}</h4>
                                <p>${richText(card.text)}</p>
                            </div>`
                        )
                        .join("")}
                </div>

                <div class="about-pillars">
                    ${pillars
                        .map(
                            (pl) => `
                            <div class="pillar-card">
                                <span class="pillar-icon">${iconHtml(pl.title, "pillar", pl.icon, "custom-icon-img md")}</span>
                                <h4>${esc(pl.title)}</h4>
                                <p>${richText(pl.text)}</p>
                            </div>`
                        )
                        .join("")}
                </div>
            </div>
        `;
    }

    function renderExperience(data) {
        const exp = data.experience || {};
        const tag = document.querySelector(".experience-section .section-title p");
        if (tag && exp.tag) tag.textContent = exp.tag;
        const h2 = document.querySelector(".experience-section .section-title h2");
        if (h2 && exp.heading) h2.textContent = exp.heading;

        const timeline = document.querySelector(".experience-section .timeline");
        if (!timeline || !Array.isArray(exp.items)) return;

        timeline.innerHTML = exp.items
            .map((item) => {
                const img = safeUrl(item.certImg);
                const pdf = safeUrl(item.certPdf);
                const hasCert = Boolean(img || pdf);
                const modalTitle = item.certTitle || item.title;

                return `
                    <div class="timeline-item">
                        <div class="timeline-dot"></div>
                        <div class="timeline-card show">
                            <span class="timeline-date">${esc(item.date)}</span>
                            <h3 class="timeline-title-row">${item.icon ? `<span class="inline-custom-icon">${iconHtml(`${item.title || ""} ${item.company || ""}`, "experience", item.icon, "custom-icon-img sm")}</span>` : ""}${esc(item.title)}</h3>
                            <h4>${esc(item.company)}</h4>
                            <p>${richText(item.description)}</p>
                            ${Array.isArray(item.bullets) && item.bullets.length
                                ? `<ul>${item.bullets.map((b) => `<li>${richText(b)}</li>`).join("")}</ul>`
                                : ""}
                            ${hasCert ? `
                                <div class="timeline-cert-box">
                                    <div class="timeline-cert-info">
                                        <span class="timeline-cert-label"><i class="ri-award-line"></i> ${esc(item.certLabel || "Internship Certificate")}</span>
                                        <div class="timeline-cert-actions">
                                            ${img ? `
                                                <button type="button" class="cert-btn cert-btn-view"
                                                    data-modal-img="${esc(img)}"
                                                    data-modal-title="${esc(modalTitle)}"
                                                    data-modal-pdf="${esc(pdf)}">
                                                    <i class="ri-eye-line"></i> View Certificate
                                                </button>` : ""}
                                            ${pdf ? `
                                                <a href="${esc(pdf)}" target="_blank" rel="noopener noreferrer" class="cert-btn cert-btn-verify">
                                                    <i class="ri-file-pdf-2-line"></i> Open PDF
                                                </a>` : ""}
                                        </div>
                                    </div>
                                    ${img ? `
                                        <button type="button" class="timeline-cert-thumb" aria-label="Preview ${esc(modalTitle)}"
                                            data-modal-img="${esc(img)}"
                                            data-modal-title="${esc(modalTitle)}"
                                            data-modal-pdf="${esc(pdf)}">
                                            <img src="${esc(img)}" alt="${esc(modalTitle)}">
                                        </button>` : ""}
                                </div>` : ""}
                        </div>
                    </div>`;
            })
            .join("");
    }

    function renderSkills() {
        if (typeof window.initSkillsPage === "function") {
            window.initSkillsPage();
        }
    }

    function renderProjects(data) {
        const grid = document.querySelector(".featured-projects .project-grid");
        if (!grid || !Array.isArray(data.projects)) return;

        grid.innerHTML = data.projects
            .map((p, idx) => {
                const gh = safeUrl(p.githubUrl);
                const live = safeUrl(p.liveUrl);
                const tech = Array.isArray(p.tech) ? p.tech : [];
                const img = safeUrl(p.imageUrl);
                const isWinner = /1st|winner|prize|award/i.test(p.badge || "");

                return `
                    <article class="project-card showcase-card ${isWinner ? "is-featured-win" : ""} show">
                        <div class="project-visual ${img ? "has-image" : ""}">
                            ${img
                                ? `<img src="${esc(img)}" alt="${esc(p.title)}" loading="lazy">`
                                : `<div class="project-visual-icon">${iconHtml(`${p.title || ""} ${p.badge || ""} ${tech.join(" ")}`, "project", p.icon, "custom-icon-img lg")}</div>`}
                            <span class="project-num-pill">${String(idx + 1).padStart(2, "0")}</span>
                            ${p.badge ? `<span class="project-float-badge ${isWinner ? "gold" : ""}">${esc(p.badge)}</span>` : ""}
                        </div>
                        <div class="project-content">
                            <h3>${esc(p.title)}</h3>
                            <p>${esc(p.summary)}</p>
                            <div class="project-tech">
                                ${tech.map((t) => `<span>${esc(t)}</span>`).join("")}
                            </div>
                            <div class="project-footer">
                                <a href="${esc(projectLink(p))}" class="project-case-btn">Case Study <i class="ri-arrow-right-line"></i></a>
                                <div class="project-footer-icons">
                                    ${live ? `<a href="${esc(live)}" target="_blank" rel="noopener noreferrer" class="project-icon-btn live" aria-label="${esc(p.title)} Live Demo" title="Live Demo"><i class="ri-external-link-line"></i> Live</a>` : ""}
                                    ${gh ? `<a href="${esc(gh)}" target="_blank" rel="noopener noreferrer" class="project-icon-btn" aria-label="${esc(p.title)} GitHub" title="GitHub"><i class="ri-github-fill"></i> Code</a>` : ""}
                                </div>
                            </div>
                        </div>
                    </article>`;
            })
            .join("");
    }

    function renderProjectDetail(data) {
        const container = document.querySelector(".project-detail .container");
        if (!container || !Array.isArray(data.projects)) return;

        const params = new URLSearchParams(window.location.search);
        const slugParam = params.get("slug");
        const pageSlug = document.body.dataset.projectSlug || slugParam;
        const proj = data.projects.find((p) => p.slug === pageSlug) || data.projects[0];
        if (!proj) return;

        document.title = `${proj.title} | ${data.site?.name || "Portfolio"}`;

        const tech = Array.isArray(proj.detailTech) && proj.detailTech.length
            ? proj.detailTech
            : (Array.isArray(proj.tech) ? proj.tech : []);
        const features = Array.isArray(proj.features) ? proj.features : [];
        const gh = safeUrl(proj.githubUrl);
        const live = safeUrl(proj.liveUrl);
        const img = safeUrl(proj.imageUrl);

        container.innerHTML = `
            <div class="section-title">
                <p>${esc(proj.caseStudyTag || "CASE STUDY")}</p>
                <h2>${esc(proj.title)}</h2>
            </div>

            ${img ? `
                <div class="detail-card" style="padding:14px;">
                    <img src="${esc(img)}" alt="${esc(proj.title)}" style="width:100%;max-height:420px;object-fit:cover;border-radius:16px;display:block;">
                </div>` : ""}

            ${proj.problem ? `
                <div class="detail-card">
                    <h3>Problem</h3>
                    <p>${richText(proj.problem)}</p>
                </div>` : ""}

            ${proj.solution ? `
                <div class="detail-card">
                    <h3>Solution</h3>
                    <p>${richText(proj.solution)}</p>
                </div>` : ""}

            <div class="detail-grid">
                <div class="detail-card">
                    <h3>Technologies</h3>
                    <div class="project-tech">
                        ${tech.map((t) => `<span>${esc(t)}</span>`).join("")}
                    </div>
                </div>
                <div class="detail-card">
                    <h3>${esc(proj.featuresHeading || "Key Features")}</h3>
                    <ul class="detail-list">
                        ${features.map((f) => `<li>${richText(f)}</li>`).join("")}
                    </ul>
                </div>
            </div>

            ${proj.implementation ? `
                <div class="detail-card">
                    <h3>Implementation</h3>
                    <p>${richText(proj.implementation)}</p>
                </div>` : ""}

            ${proj.results ? `
                <div class="detail-card">
                    <h3>Results</h3>
                    <p>${richText(proj.results)}</p>
                </div>` : ""}

            <div class="project-links">
                ${gh ? `<a href="${esc(gh)}" target="_blank" rel="noopener noreferrer" class="primary-btn"><i class="ri-github-fill"></i> View Source Code</a>` : ""}
                ${live ? `<a href="${esc(live)}" target="_blank" rel="noopener noreferrer" class="primary-btn"><i class="ri-external-link-line"></i> ${esc(proj.liveLabel || "View Live App")}</a>` : ""}
                <a href="projects.html" class="secondary-btn">Back to Projects</a>
            </div>
        `;
    }

    function renderEducation(data) {
        const edu = data.education || {};
        const tag = document.querySelector(".experience-section .section-title p");
        if (tag && edu.tag) tag.textContent = edu.tag;
        const h2 = document.querySelector(".experience-section .section-title h2");
        if (h2 && edu.heading) h2.textContent = edu.heading;

        const timeline = document.querySelector(".experience-section .timeline");
        if (!timeline || !Array.isArray(edu.items)) return;

        timeline.innerHTML = edu.items
            .map(
                (item) => `
                <div class="timeline-item">
                    <div class="timeline-dot"></div>
                    <div class="timeline-card show">
                        <span class="timeline-date">${esc(item.date)}</span>
                        <h3>${esc(item.degree)}</h3>
                        <h4>${esc(item.institution)}</h4>
                        <p>${richText(item.description)}</p>
                        ${Array.isArray(item.bullets) && item.bullets.length
                            ? `<ul>${item.bullets.map((b) => `<li>${richText(b)}</li>`).join("")}</ul>`
                            : ""}
                    </div>
                </div>`
            )
            .join("");
    }

    function renderAchievements(data) {
        const ach = data.achievements || {};
        const tag = document.querySelector(".section-title p:not(.section-subtitle)");
        if (tag && ach.tag) tag.textContent = ach.tag;
        const h2 = document.querySelector(".section-title h2");
        if (h2 && ach.heading) h2.textContent = ach.heading;
        const sub = document.querySelector(".section-title .section-subtitle");
        if (sub && ach.subtitle) sub.textContent = ach.subtitle;

        const hlGrid = document.querySelector(".achievement-highlights");
        if (hlGrid && Array.isArray(ach.highlights)) {
            hlGrid.innerHTML = ach.highlights
                .map(
                    (h) => `
                    <div class="highlight-box">
                        <strong>${esc(h.value)}</strong>
                        <span>${esc(h.label)}</span>
                    </div>`
                )
                .join("");
        }

        const grid = document.querySelector(".achievements-page-grid");
        if (!grid || !Array.isArray(ach.items)) return;

        grid.innerHTML = ach.items
            .map((item) => {
                const img = safeUrl(item.certImg);
                const pdf = safeUrl(item.certPdf);
                const linkUrl = normalizeInternalLink(item.linkUrl);
                const linkedinUrl = safeUrl(item.linkedinUrl);
                const accent = autoAchAccent(item.category, item.title, item.accent);
                const badgeIcon = autoIcon(item.prizeBadge || item.title, "badge", item.badgeIcon);
                const metaIcon = autoIcon(item.metaNote || item.title, "meta", item.metaIcon);

                return `
                    <article class="ach-card show" data-category="${esc(item.category || "hackathon")}" style="--ach-accent:${esc(accent)};">
                        <div>
                            <div class="ach-card-top">
                                <div class="ach-icon">${iconHtml(`${item.title || ""} ${item.categoryLabel || ""} ${item.prizeBadge || ""}`, "achievement", item.icon, "custom-icon-img md")}</div>
                                <div class="ach-badges">
                                    ${item.categoryLabel ? `<span class="ach-category">${esc(item.categoryLabel)}</span>` : ""}
                                    ${item.prizeBadge ? `<span class="ach-prize-badge"><i class="${esc(badgeIcon)}"></i> ${esc(item.prizeBadge)}</span>` : ""}
                                </div>
                            </div>
                            <h3>${esc(item.title)}</h3>
                            <p>${richText(item.description)}</p>
                        </div>
                        <div class="ach-footer">
                            <span class="ach-meta-note"><i class="${esc(metaIcon)}"></i> ${esc(item.metaNote || "")}</span>
                            <div class="ach-attachment-actions">
                                ${img ? `
                                    <button type="button" class="cert-btn cert-btn-view"
                                        data-modal-img="${esc(img)}"
                                        data-modal-title="${esc(item.title)}"
                                        data-modal-pdf="${esc(pdf)}">
                                        <i class="ri-eye-line"></i> Certificate
                                    </button>` : ""}
                                ${!img && pdf ? `
                                    <a href="${esc(pdf)}" target="_blank" rel="noopener noreferrer" class="cert-btn cert-btn-view">
                                        <i class="ri-file-pdf-2-line"></i> PDF
                                    </a>` : ""}
                                ${linkedinUrl ? `
                                    <a href="${esc(linkedinUrl)}" target="_blank" rel="noopener noreferrer" class="cert-btn cert-btn-linkedin">
                                        <i class="ri-linkedin-box-fill"></i> LinkedIn Post
                                    </a>` : ""}
                                ${linkUrl ? `
                                    <a href="${esc(linkUrl)}" ${/^https?:\/\//i.test(linkUrl) ? 'target="_blank" rel="noopener noreferrer"' : ""} class="cert-btn cert-btn-view">
                                        <i class="ri-external-link-line"></i> ${esc(item.linkLabel || "View")}
                                    </a>` : ""}
                            </div>
                        </div>
                    </article>`;
            })
            .join("");

        const activeBtn = document.querySelector("#achievements-filter .filter-tab.active");
        if (activeBtn && activeBtn.dataset.filter && activeBtn.dataset.filter !== "all") {
            activeBtn.click();
        }
    }

    function renderCertifications(data) {
        const certs = data.certifications || {};
        const tag = document.querySelector(".section-title p:not(.section-subtitle)");
        if (tag && certs.tag) tag.textContent = certs.tag;
        const h2 = document.querySelector(".section-title h2");
        if (h2 && certs.heading) h2.textContent = certs.heading;
        const sub = document.querySelector(".section-title .section-subtitle");
        if (sub && certs.subtitle) sub.textContent = certs.subtitle;

        const grid = document.querySelector(".cert-grid");
        if (!grid || !Array.isArray(certs.items)) return;

        grid.innerHTML = certs.items
            .map((item) => {
                const img = safeUrl(item.imgUrl);
                const pdf = safeUrl(item.pdfUrl);
                const verify = safeUrl(item.verifyUrl);

                return `
                    <article class="cert-card show">
                        <div class="cert-content">
                            <div class="cert-meta">
                                <span class="cert-issuer">${iconHtml(`${item.issuer || ""} ${item.title || ""}`, "issuer", item.issuerIcon, "custom-icon-img xs")} ${esc(item.issuer)}</span>
                                ${item.date ? `<span class="cert-date">${esc(item.date)}</span>` : ""}
                            </div>
                            <h3>${esc(item.title)}</h3>
                            ${item.serial ? `<p class="cert-serial">${esc(item.serial)}</p>` : ""}
                            <div class="cert-actions">
                                ${img ? `
                                    <button type="button" class="cert-btn cert-btn-view"
                                        data-modal-img="${esc(img)}"
                                        data-modal-title="${esc(item.title)}"
                                        data-modal-pdf="${esc(pdf)}"
                                        data-modal-verify="${esc(verify)}">
                                        <i class="ri-eye-line"></i> View Certificate
                                    </button>` : (pdf ? `
                                    <a href="${esc(pdf)}" target="_blank" rel="noopener noreferrer" class="cert-btn cert-btn-view">
                                        <i class="ri-file-pdf-2-line"></i> Open PDF
                                    </a>` : "")}
                                ${verify ? `
                                    <a href="${esc(verify)}" target="_blank" rel="noopener noreferrer" class="cert-btn cert-btn-verify">
                                        <i class="ri-verified-badge-line"></i> ${esc(item.verifyLabel || "Verify Credential")}
                                    </a>` : ""}
                            </div>
                        </div>
                        ${img ? `
                            <button type="button" class="cert-thumb" aria-label="Preview ${esc(item.title)}"
                                data-modal-img="${esc(img)}"
                                data-modal-title="${esc(item.title)}"
                                data-modal-pdf="${esc(pdf)}"
                                data-modal-verify="${esc(verify)}">
                                <img src="${esc(img)}" alt="${esc(item.title)}">
                                <span class="cert-thumb-overlay"><i class="ri-zoom-in-line"></i></span>
                            </button>` : ""}
                    </article>`;
            })
            .join("");
    }

    function renderContact(data) {
        const c = data.contact || {};
        const tag = document.querySelector(".contact-section .section-header p");
        if (tag && c.tag) tag.textContent = c.tag;
        const h2 = document.querySelector(".contact-section .section-header h2");
        if (h2 && c.heading) h2.textContent = c.heading;

        const card = document.querySelector(".contact-card");
        if (!card) return;

        const email = c.email || data.site?.email || "";
        const gmail = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}`;
        const phone = c.phone || data.site?.phone || "";
        const phoneHref = `tel:${phone.replace(/[^+\d]/g, "")}`;
        const liUrl = safeUrl(c.linkedinUrl || data.site?.linkedinUrl);
        const ghUrl = safeUrl(c.githubUrl || data.site?.githubUrl);

        card.innerHTML = `
            <p class="contact-text">${richText(c.introText || "")}</p>

            ${email ? `
                <div class="contact-item">
                    <i class="ri-mail-line"></i>
                    <div>
                        <h4>Email</h4>
                        <a href="${esc(gmail)}" target="_blank" rel="noopener noreferrer">${esc(email)}</a>
                    </div>
                </div>` : ""}

            ${phone ? `
                <div class="contact-item">
                    <i class="ri-phone-line"></i>
                    <div>
                        <h4>Phone</h4>
                        <a href="${esc(phoneHref)}">${esc(phone)}</a>
                    </div>
                </div>` : ""}

            ${liUrl ? `
                <div class="contact-item">
                    <i class="ri-linkedin-box-line"></i>
                    <div>
                        <h4>LinkedIn</h4>
                        <a href="${esc(liUrl)}" target="_blank" rel="noopener noreferrer">${esc(c.linkedinLabel || liUrl)}</a>
                    </div>
                </div>` : ""}

            ${ghUrl ? `
                <div class="contact-item">
                    <i class="ri-github-line"></i>
                    <div>
                        <h4>GitHub</h4>
                        <a href="${esc(ghUrl)}" target="_blank" rel="noopener noreferrer">${esc(c.githubLabel || ghUrl)}</a>
                    </div>
                </div>` : ""}

            ${c.location ? `
                <div class="contact-item">
                    <i class="ri-map-pin-line"></i>
                    <div>
                        <h4>Location</h4>
                        <p>${esc(c.location)}</p>
                    </div>
                </div>` : ""}

            <div class="contact-buttons">
                ${email ? `
                    <a href="${esc(gmail)}" target="_blank" rel="noopener noreferrer" class="primary-btn">
                        <i class="ri-mail-send-line"></i> Email via Gmail
                    </a>
                    <a href="mailto:${esc(email)}" class="secondary-btn">
                        <i class="ri-mail-open-line"></i> Default Mail App
                    </a>
                    <button type="button" class="secondary-btn" data-copy-email="${esc(email)}">
                        <i class="ri-file-copy-line"></i> Copy Email
                    </button>` : ""}
            </div>
        `;
    }

    function renderPage(data) {
        window.PORTFOLIO_DATA = data;
        if (Array.isArray(data.skills)) {
            window.PORTFOLIO_SKILLS = data.skills;
        }

        applyGlobalChrome(data);

        const page = document.body.dataset.page || "";
        switch (page) {
            case "home": renderHome(data); break;
            case "about": renderAbout(data); break;
            case "experience": renderExperience(data); break;
            case "skills": renderSkills(); break;
            case "projects": renderProjects(data); break;
            case "project-detail": renderProjectDetail(data); break;
            case "education": renderEducation(data); break;
            case "achievements": renderAchievements(data); break;
            case "certifications": renderCertifications(data); break;
            case "contact": renderContact(data); break;
        }
    }

    function revealPage() {
        document.documentElement.classList.remove("cms-loading");
    }

    async function loadFromSupabase() {
        const client = typeof window.getSupabaseClient === "function" ? window.getSupabaseClient() : null;
        if (!client) return null;

        const table = window.SUPABASE_CONFIG?.contentTable || "portfolio_content";
        const { data, error } = await client.from(table).select("section, data");
        if (error) {
            console.warn("Supabase load failed, using defaults:", error.message);
            return null;
        }
        const map = {};
        (data || []).forEach((row) => {
            if (row && row.section) map[row.section] = row.data;
        });
        return map;
    }

    // Check fresh session cache only on non-reload navigation
    const cached = readCache();
    if (cached && Object.keys(cached).length > 0) {
        renderPage(mergeData(window.PORTFOLIO_DEFAULTS, cached));
        revealPage();
        // Refresh silently in background without flashing
        if (window.isSupabaseConfigured && window.isSupabaseConfigured()) {
            loadFromSupabase().then((remoteMap) => {
                if (remoteMap && Object.keys(remoteMap).length > 0) {
                    writeCache(remoteMap);
                    if (JSON.stringify(remoteMap) !== JSON.stringify(cached)) {
                        renderPage(mergeData(window.PORTFOLIO_DEFAULTS, remoteMap));
                    }
                }
            });
        }
        return;
    }

    // On fresh load / page reload: wait for Supabase BEFORE revealing <main>
    // so old hardcoded HTML / old images NEVER flash before live data!
    if (window.isSupabaseConfigured && window.isSupabaseConfigured()) {
        const fallbackTimer = setTimeout(() => {
            if (document.documentElement.classList.contains("cms-loading")) {
                renderPage(mergeData(window.PORTFOLIO_DEFAULTS, null));
                revealPage();
            }
        }, 2500);

        loadFromSupabase()
            .then((remoteMap) => {
                clearTimeout(fallbackTimer);
                if (remoteMap && Object.keys(remoteMap).length > 0) {
                    writeCache(remoteMap);
                    renderPage(mergeData(window.PORTFOLIO_DEFAULTS, remoteMap));
                } else {
                    renderPage(mergeData(window.PORTFOLIO_DEFAULTS, null));
                }
                revealPage();
            })
            .catch(() => {
                clearTimeout(fallbackTimer);
                renderPage(mergeData(window.PORTFOLIO_DEFAULTS, null));
                revealPage();
            });
    } else {
        renderPage(mergeData(window.PORTFOLIO_DEFAULTS, null));
        revealPage();
    }
})();
