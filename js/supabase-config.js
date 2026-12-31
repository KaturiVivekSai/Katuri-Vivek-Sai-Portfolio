/*==========================================================
SUPABASE CONFIGURATION
Paste ONLY your public Project URL and Publishable/Anon key.
NEVER put your secret / service_role key in frontend code!
Find them in Supabase Dashboard -> Project Settings -> API
==========================================================*/

window.SUPABASE_CONFIG = {
    url: "https://meltctxntwopsctfnzdt.supabase.co",
    publishableKey: "sb_publishable_uxSOwb5GluioQO3lkOYhgQ_t08ykio7",
    storageBucket: "portfolio-assets",
    contentTable: "portfolio_content",
    adminTable: "admin_users"
};

window.isSupabaseConfigured = function () {
    const cfg = window.SUPABASE_CONFIG || {};
    return Boolean(
        cfg.url &&
        cfg.publishableKey &&
        /^https:\/\/.+/.test(cfg.url.trim()) &&
        cfg.publishableKey.trim().length > 10
    );
};

window._supabaseClient = null;

window.getSupabaseClient = function () {
    if (!window.isSupabaseConfigured()) return null;
    if (window._supabaseClient) return window._supabaseClient;
    if (!window.supabase || typeof window.supabase.createClient !== "function") {
        console.warn("Supabase JS library is not loaded.");
        return null;
    }

    const cfg = window.SUPABASE_CONFIG;
    window._supabaseClient = window.supabase.createClient(
        cfg.url.trim(),
        cfg.publishableKey.trim(),
        {
            auth: {
                persistSession: true,
                autoRefreshToken: true,
                detectSessionInUrl: true
            }
        }
    );
    return window._supabaseClient;
};
