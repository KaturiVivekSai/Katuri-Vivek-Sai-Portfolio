/*==========================================================
HYBRID ICON RESOLVER (Custom Icon / Logo + Automatic Icons)
Supports:
  1. Custom Bootstrap Icons (e.g. "bi bi-microsoft", "bi-trophy-fill")
  2. Custom RemixIcons (e.g. "ri-microsoft-fill")
  3. Custom Image / SVG URLs (uploaded PNG/SVG/JPG/WebP or external URL)
  4. Automatic RemixIcon 4.4.0 detection when custom icon is left blank
==========================================================*/

(function () {
    const SKILL_RULES = [
        // Specific JS/Web Frameworks FIRST (before generic .js match)
        [/\breact\b/i, "ri-reactjs-line"],
        [/\bnext\.?js\b/i, "ri-nextjs-fill"],
        [/\bvue\.?js\b|\bvue\b/i, "ri-vuejs-line"],
        [/\bangular/i, "ri-angularjs-line"],
        [/\bsvelte/i, "ri-svelte-line"],
        [/\bnode\.?js\b|\bnode\b/i, "ri-nodejs-line"],
        [/\bexpress\.?js\b|\bexpress\b/i, "ri-route-line"],
        [/\bfastapi\b|\bdjango\b|\bflask\b|\bspring/i, "ri-server-line"],
        [/\brest\b|\bapi\b|\bgraphql\b|\bwebhook/i, "ri-webhook-line"],

        // Languages
        [/\bpython\b/i, "ri-terminal-box-line"],
        [/\bjava\b(?!script)/i, "ri-java-line"],
        [/\bjavascript\b|\bjs\b|\bes6\b/i, "ri-javascript-line"],
        [/\btypescript\b|\bts\b/i, "ri-file-code-line"],
        [/(?:^|[\s,/-])c\+\+(?:$|[\s,/-])|\bcpp\b/i, "ri-code-box-line"],
        [/(?:^|[\s,/-])c#(?:$|[\s,/-])|\bcsharp\b|\b\.net\b/i, "ri-code-box-line"],
        [/\bphp\b/i, "ri-php-line"],
        [/\bdart\b|\bflutter\b/i, "ri-flutter-line"],
        [/\bandroid\b|\bkotlin\b/i, "ri-android-fill"],
        [/\bswift\b|\bios\b/i, "ri-apple-fill"],
        [/\bgo\b|\bgolang\b|\brust\b|\bruby\b/i, "ri-code-s-slash-line"],
        [/\bsql\b(?!ite|server)/i, "ri-table-line"],
        [/\bc\b|\bc\s+lang/i, "ri-braces-line"],

        // Web Styling & Ecosystem
        [/\bhtml\b|\bhtml5\b/i, "ri-html5-line"],
        [/\bcss\b|\bcss3\b|\bsass\b|\bscss\b/i, "ri-css3-line"],
        [/\btailwind/i, "ri-tailwind-css-line"],
        [/\bbootstrap/i, "ri-bootstrap-line"],
        [/\bwordpress/i, "ri-wordpress-fill"],
        [/\bnpm\b/i, "ri-npmjs-line"],
        [/\bvercel\b/i, "ri-vercel-fill"],

        // Data Science & ML / AI
        [/\bpandas\b/i, "ri-table-alt-line"],
        [/\bnumpy\b/i, "ri-functions"],
        [/\bmatplotlib\b/i, "ri-bar-chart-2-line"],
        [/\bseaborn\b/i, "ri-pie-chart-2-line"],
        [/\bscikit|\bsklearn\b|\bmachine\s*learning\b|\bml\b/i, "ri-robot-2-line"],
        [/\btensorflow\b|\bpytorch\b|\bkeras\b|\bdeep\s*learning\b|\bneural/i, "ri-brain-line"],
        [/\bgen\s*ai\b|\bgenerative\b|\bllm\b|\bopenai\b|\bgpt\b|\bprompt/i, "ri-sparkling-2-line"],
        [/\bcleaning\b/i, "ri-brush-3-line"],
        [/\bpreprocess|\bpipeline|\betl\b/i, "ri-settings-4-line"],
        [/\beda\b|\bexploratory\b/i, "ri-search-eye-line"],
        [/\bstatist|\bprobabil/i, "ri-pulse-line"],
        [/\bvisualiz|\bpower\s*bi\b|\btableau\b|\bexcel\b|\banalytics\b/i, "ri-bar-chart-grouped-line"],
        [/\bdata\s*science\b|\bdata\s*eng/i, "ri-line-chart-line"],

        // Databases
        [/\bmongodb\b|\bmongo\b|\bnosql\b/i, "ri-leaf-line"],
        [/\bmysql\b|\bpostgres|\bsqlite\b|\brdbms\b|\bdatabase\b|\bdb\b/i, "ri-database-2-line"],
        [/\boracle\b/i, "ri-hard-drive-2-line"],
        [/\bfirebase\b/i, "ri-firebase-line"],
        [/\bsupabase\b/i, "ri-supabase-line"],
        [/\bredis\b/i, "ri-database-line"],

        // Core CS
        [/\bsdlc\b|\bagile\b|\bscrum\b/i, "ri-loop-right-line"],
        [/\btest|\bqa\b|\bquality/i, "ri-bug-2-line"],
        [/\bdebug/i, "ri-tools-line"],
        [/\bdsa\b|\bdata\s*struct|\balgorithm|\bleetcode\b/i, "ri-node-tree"],
        [/\boop\b|\bobject[\s-]*oriented\b|\barchitect/i, "ri-stack-line"],
        [/\bdbms\b/i, "ri-server-fill"],
        [/\boperating\s*sys|\bos\b/i, "ri-cpu-line"],
        [/\bnetwork/i, "ri-global-line"],
        [/\bsecurity\b|\bcyber/i, "ri-shield-check-line"],

        // Tools & Cloud
        [/\bgithub\b/i, "ri-github-fill"],
        [/\bgitlab\b/i, "ri-gitlab-fill"],
        [/\bgit\b/i, "ri-git-branch-line"],
        [/\bjupyter\b|\bnotebook\b/i, "ri-booklet-line"],
        [/\bcolab\b|\bcloud\b|\baws\b|\bazure\b|\bgcp\b|\bdocker\b|\bkubernetes\b/i, "ri-cloud-line"],
        [/\bvs\s*code\b|\bvisual\s*studio\b|\bide\b/i, "ri-code-box-line"],
        [/\bpostman\b|\bswagger\b|\binsomnia\b/i, "ri-send-plane-line"],
        [/\blinux\b|\bubuntu\b/i, "ri-ubuntu-fill"],
        [/\bslack\b/i, "ri-slack-fill"],
        [/\bnotion\b/i, "ri-notion-fill"],
        [/\bdiscord\b/i, "ri-discord-fill"],
        [/\bsmartphone\b|\bmobile\b/i, "ri-smartphone-line"],
        [/\bweb\b/i, "ri-global-line"],
        [/\btool/i, "ri-terminal-window-line"],
        [/\bprogram/i, "ri-code-s-slash-line"],
        [/\bcore\b|\bconcept/i, "ri-brain-line"]
    ];

    const ISSUER_RULES = [
        [/\bmicrosoft\b|\bazure\b|\bfabric\b/i, "ri-microsoft-fill"],
        [/\baws\b|\bamazon\b/i, "ri-amazon-fill"],
        [/\bgoogle\b|\bgcp\b|\bcoursera\b/i, "ri-google-fill"],
        [/\bmeta\b|\bfacebook\b/i, "ri-meta-fill"],
        [/\bapple\b/i, "ri-apple-fill"],
        [/\bopenai\b|\bchatgpt\b/i, "ri-openai-fill"],
        [/\bgithub\b/i, "ri-github-fill"],
        [/\bgitlab\b/i, "ri-gitlab-fill"],
        [/\blinkedin\b/i, "ri-linkedin-box-fill"],
        [/\byoutube\b/i, "ri-youtube-fill"],
        [/\boracle\b/i, "ri-database-2-line"],
        [/\bmongodb\b/i, "ri-leaf-line"],
        [/\bsupabase\b/i, "ri-supabase-line"],
        [/\bfirebase\b/i, "ri-firebase-line"],
        [/\bvercel\b/i, "ri-vercel-fill"],
        [/\bpostman\b/i, "ri-send-plane-line"],
        [/\bhackerrank\b|\bleetcode\b|\bcodechef\b|\bcodeforces\b/i, "ri-code-box-line"],
        [/\bubuntu\b|\blinux\b|\bred\s*hat\b/i, "ri-ubuntu-fill"],
        [/\bandroid\b/i, "ri-android-fill"],
        [/\bflutter\b/i, "ri-flutter-line"],
        [/\bhp\b|\bhoneywell\b|\bgen\s*ai\b|\bai\b|\bspark/i, "ri-sparkling-line"],
        [/\binfosys\b|\bspringboard\b|\btcs\b|\bwipro\b|\baccenture\b|\bibm\b|\bcisco\b|\bintel\b|\bdell\b|\bnptel\b|\beduskills\b|\baicte\b|\budemy\b|\bedx\b/i, "ri-award-line"],
        [/\bharvard\b|\bstanford\b|\bmit\b|\buniversity\b|\bcollege\b|\binstitute\b/i, "ri-graduation-cap-line"]
    ];

    const PROJECT_RULES = [
        [/\bwaymate\b|\bride\b|\bcar\b|\bmobility\b|\btransport\b|\bvehicle\b|\btraffic\b/i, "ri-roadster-line"],
        [/\bstock\b|\bfinance\b|\bmarket\b|\btrading\b|\bforecast\b|\bpredict\b|\banalytics\b/i, "ri-line-chart-line"],
        [/\bcampus\b|\bmap\b|\bnavigat\b|\blocation\b|\bgps\b/i, "ri-map-pin-line"],
        [/\bstudent\b|\bschool\b|\bcollege\b|\bedu\b|\blearn\b|\bcourse\b|\buniversity\b/i, "ri-database-line"],
        [/\bhealth\b|\bmedical\b|\bhospital\b|\bvault\b|\bfitness\b|\bhabit\b/i, "ri-heart-pulse-line"],
        [/\bcourt\b|\blegal\b|\blaw\b|\bjudge\b/i, "ri-scales-3-line"],
        [/\bchat\b|\bmessag\b|\bsocial\b|\bcommunity\b/i, "ri-chat-3-line"],
        [/\bshop\b|\bstore\b|\be-?commerce\b|\bcart\b|\bmarket/i, "ri-shopping-cart-2-line"],
        [/\bweather\b|\bclimate\b/i, "ri-sun-cloudy-line"],
        [/\bgame\b|\bquiz\b/i, "ri-gamepad-line"],
        [/\bmusic\b|\baudio\b|\bpodcast\b|\bvoice\b/i, "ri-music-2-line"],
        [/\bauth\b|\bsecurity\b|\bpassword\b|\bencrypt\b|\bcrypto\b/i, "ri-lock-2-line"],
        [/\bai\b|\bml\b|\bllm\b|\bgpt\b|\bbot\b|\bagent\b|\bgen\s*ai\b/i, "ri-robot-2-line"],
        [/\bmobile\b|\bapp\b|\bflutter\b|\bandroid\b/i, "ri-smartphone-line"],
        [/\breact\b/i, "ri-reactjs-line"],
        [/\bnode\b/i, "ri-nodejs-line"],
        [/\bdata\b|\bsql\b|\bdatabase\b|\bmongo\b/i, "ri-database-2-line"],
        [/\bweb\b|\bsite\b|\bportfolio\b/i, "ri-global-line"]
    ];

    const ACHIEVEMENT_RULES = [
        [/\b1st\b|\bfirst\b|\bwinner\b|\bgold\b|\bchampion\b/i, "ri-trophy-fill"],
        [/\bgen\s*ai\b|\bgenerative\b|\bai\b|\bllm\b/i, "ri-sparkling-2-line"],
        [/\bhealth\b|\bmedical\b|\bvault\b/i, "ri-heart-pulse-line"],
        [/\b2nd\b|\b3rd\b|\bhackathon\b|\bprize\b|\bcompetition\b/i, "ri-trophy-line"],
        [/\brank\b|\btopper\b|\bdiploma\b|\bmerit\b|\bacademic\b|\bcgpa\b|\bsgpa\b/i, "ri-medal-line"],
        [/\bleetcode\b|\bcodechef\b|\bcodeforces\b|\bdsa\b|\balgorithm\b/i, "ri-code-line"],
        [/\bhackerrank\b|\bsilver\b|\bbadge\b|\bterminal\b/i, "ri-terminal-box-line"],
        [/\bcertif/i, "ri-verified-badge-line"]
    ];

    const INFO_RULES = [
        [/\beducat|\bb\.?tech\b|\bdegree\b|\bcollege\b|\bschool\b/i, "ri-graduation-cap-line"],
        [/\bstanding\b|\bcgpa\b|\bsgpa\b|\bscore\b|\bgrade\b|\bacademic\b/i, "ri-bar-chart-grouped-line"],
        [/\bdiploma\b|\brank\b|\bmilestone\b|\baward\b|\bprize\b/i, "ri-medal-line"],
        [/\bfocus\b|\barea\b|\bgoal\b|\binterest\b/i, "ri-compass-3-line"],
        [/\blocation\b|\bcity\b|\baddress\b/i, "ri-map-pin-line"],
        [/\barchitect|\bclean\b|\bcode\b|\bdesign\b/i, "ri-layout-masonry-line"],
        [/\bdata\b|\bmindset\b|\bml\b|\banalytics\b/i, "ri-line-chart-line"],
        [/\bgrowth\b|\bteam\b|\bcollab\b|\bcontinuous\b/i, "ri-team-line"],
        [/\bemail\b|\bmail\b/i, "ri-mail-line"],
        [/\bphone\b|\bcall\b/i, "ri-phone-line"]
    ];

    const EXPERIENCE_RULES = [
        [/\bdata\b|\banalyt|\bml\b|\bai\b/i, "ri-bar-chart-box-line"],
        [/\bintern\b|\btrainee\b/i, "ri-briefcase-line"],
        [/\bsoftware\b|\bdeveloper\b|\bengineer\b|\bfull\s*stack\b/i, "ri-code-box-line"],
        [/\bcloud\b|\bdevops\b|\baws\b|\bazure\b/i, "ri-cloud-line"]
    ];

    const BADGE_RULES = [
        [/\b1st\b|\bfirst\b|\bwin\b|\bgold\b|\brank\s*1\b/i, "ri-vip-crown-fill"],
        [/\brank\b|\btopper\b/i, "ri-vip-crown-line"],
        [/\bprize\b|\b2nd\b|\b3rd\b|\bhackathon\b/i, "ri-trophy-line"],
        [/\bproblem\b|\bleetcode\b|\bstreak\b/i, "ri-fire-line"],
        [/\bsilver\b|\bbadge\b|\bstar\b/i, "ri-shield-star-line"]
    ];

    const META_RULES = [
        [/\bwaymate\b|\bride\b|\bcar\b/i, "ri-car-line"],
        [/\bcourt\b|\blegal\b/i, "ri-scales-3-line"],
        [/\bhealth\b|\bvault\b|\bprize\b|\bgift\b/i, "ri-gift-line"],
        [/\bleetcode\b|\bdsa\b|\bcode\b|\balgorithm\b/i, "ri-terminal-line"],
        [/\bcertif|\bbadge\b|\bhackerrank\b/i, "ri-verified-badge-line"],
        [/\bmerit\b|\btopper\b|\bdistinction\b/i, "ri-award-line"]
    ];

    const RULE_SETS = {
        skill: { rules: SKILL_RULES, fallback: "ri-code-s-slash-line" },
        skillCategory: { rules: SKILL_RULES, fallback: "ri-stack-line" },
        issuer: { rules: ISSUER_RULES, fallback: "ri-award-line" },
        project: { rules: PROJECT_RULES, fallback: "ri-code-s-slash-line" },
        achievement: { rules: ACHIEVEMENT_RULES, fallback: "ri-trophy-line" },
        experience: { rules: EXPERIENCE_RULES, fallback: "ri-briefcase-line" },
        badge: { rules: BADGE_RULES, fallback: "ri-award-line" },
        meta: { rules: META_RULES, fallback: "ri-award-line" },
        info: { rules: INFO_RULES, fallback: "ri-information-line" },
        pillar: { rules: INFO_RULES, fallback: "ri-star-line" }
    };

    const ACCENT_BY_CATEGORY = {
        hackathon: "#fbbf24",
        academic: "#a78bfa",
        coding: "#10b981"
    };

    const SKILL_CAT_ACCENTS = [
        "#3b82f6",
        "#06b6d4",
        "#10b981",
        "#8b5cf6",
        "#f59e0b",
        "#ec4899"
    ];

    function escAttr(str) {
        return String(str ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function isImageIcon(val) {
        const s = String(val || "").trim();
        if (!s) return false;
        if (/^(javascript:|vbscript:|data:text\/html)/i.test(s)) return false;
        return /^https?:\/\//i.test(s) || /^\/|^assets\//i.test(s) || /\.(png|jpe?g|svg|webp|gif|ico)(\?|$)/i.test(s);
    }

    function normalizeIconClass(raw) {
        const s = String(raw || "").trim();
        if (!s || isImageIcon(s)) return "";
        // Allow Bootstrap Icons pasted as "bi-trophy" OR "bi bi-trophy"
        if (/^bi-[a-z0-9-]+$/i.test(s)) return `bi ${s}`;
        if (/^bi\s+bi-[a-z0-9-]+$/i.test(s)) return s;
        // Allow RemixIcons pasted as "ri-award-line" OR "ri ri-award-line"
        if (/^ri-[a-z0-9-]+$/i.test(s)) return s;
        if (/^ri\s+ri-[a-z0-9-]+$/i.test(s)) return s.replace(/^ri\s+/, "");
        // Allow generic safe icon class (e.g. from Bootstrap snippets with extra modifier)
        if (/^[a-z0-9][a-z0-9 _-]{1,64}$/i.test(s) && (/\bbi-[a-z0-9-]+/i.test(s) || /\bri-[a-z0-9-]+/i.test(s))) {
            return s;
        }
        return "";
    }

    window.isCustomImageIcon = isImageIcon;

    window.detectIcon = function (text, context = "skill") {
        const set = RULE_SETS[context] || RULE_SETS.skill;
        const input = String(text || "").trim();
        if (!input) return { icon: set.fallback, matched: false };

        for (const [regex, icon] of set.rules) {
            if (regex.test(input)) {
                return { icon, matched: true };
            }
        }
        return { icon: set.fallback, matched: false };
    };

    // Custom icon/logo ALWAYS takes priority when provided; otherwise auto-detects.
    window.resolveIcon = function (text, context = "skill", explicitIcon = "") {
        const custom = String(explicitIcon || "").trim();
        if (custom) {
            if (isImageIcon(custom)) return custom;
            const cls = normalizeIconClass(custom);
            if (cls) return cls;
        }
        return window.detectIcon(text, context).icon;
    };

    // Returns safe HTML: <img> for uploaded/URL logos, or <i class="..."></i> for Bootstrap/RemixIcon classes.
    window.renderIconHtml = function (text, context = "skill", explicitIcon = "", imgClass = "custom-icon-img") {
        const resolved = window.resolveIcon(text, context, explicitIcon);
        if (isImageIcon(resolved)) {
            return `<img src="${escAttr(resolved)}" alt="" class="${escAttr(imgClass)}" loading="lazy">`;
        }
        return `<i class="${escAttr(resolved)}"></i>`;
    };

    // Also allow extracting `<i class="bi bi-..."></i>` pasted straight from Bootstrap Icons / RemixIcon docs!
    window.parseIconInput = function (raw) {
        const s = String(raw || "").trim();
        if (!s) return "";
        const classMatch = s.match(/class\s*=\s*["']([^"']+)["']/i);
        if (classMatch) {
            return normalizeIconClass(classMatch[1]) || classMatch[1].trim();
        }
        if (isImageIcon(s)) return s;
        return normalizeIconClass(s) || s;
    };

    window.resolveAchievementAccent = function (category, title) {
        if (/1st|first|gold|winner/i.test(String(title || ""))) return "#fbbf24";
        if (/gen\s*ai|generative|ai\s*court/i.test(String(title || ""))) return "#60a5fa";
        if (/health|iic/i.test(String(title || ""))) return "#f59e0b";
        if (/hackerrank|silver/i.test(String(title || ""))) return "#94a3b8";
        return ACCENT_BY_CATEGORY[category] || "#60a5fa";
    };

    window.resolveSkillCategoryAccent = function (idOrTitle, index = 0) {
        const s = String(idOrTitle || "").toLowerCase();
        if (/program|lang/.test(s)) return "#3b82f6";
        if (/web|front|back|app/.test(s)) return "#06b6d4";
        if (/data|ml|ai|analytic/.test(s)) return "#10b981";
        if (/db|database|storage/.test(s)) return "#8b5cf6";
        if (/core|concept|cs/.test(s)) return "#f59e0b";
        if (/tool|cloud|devops/.test(s)) return "#ec4899";
        return SKILL_CAT_ACCENTS[index % SKILL_CAT_ACCENTS.length];
    };
})();
