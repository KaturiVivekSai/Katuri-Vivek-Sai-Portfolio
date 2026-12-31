/*==========================================================
TYPING EFFECT (Supports dynamic updates from Supabase CMS)
==========================================================*/

(function () {
    const typingElement = document.getElementById("typing");
    if (!typingElement) return;

    let words = [
        "Full Stack Developer",
        "Data Science Enthusiast",
        "Machine Learning Explorer",
        "Software Engineer"
    ];

    let index = 0;
    let charIndex = 0;
    let deleting = false;
    let timer = null;

    function typeEffect() {
        if (!words.length) return;
        const currentWord = String(words[index % words.length] || "");

        if (!deleting) {
            typingElement.textContent = currentWord.substring(0, charIndex++);
            if (charIndex > currentWord.length) {
                deleting = true;
                timer = setTimeout(typeEffect, 1200);
                return;
            }
        } else {
            typingElement.textContent = currentWord.substring(0, charIndex--);
            if (charIndex < 0) {
                deleting = false;
                index = (index + 1) % words.length;
                charIndex = 0;
            }
        }

        timer = setTimeout(typeEffect, deleting ? 60 : 100);
    }

    window.setTypingWords = function (newWords) {
        if (!Array.isArray(newWords)) return;
        const cleaned = newWords.map((w) => String(w || "").trim()).filter(Boolean);
        if (!cleaned.length) return;
        words = cleaned;
        index = 0;
        charIndex = 0;
        deleting = false;
        clearTimeout(timer);
        typeEffect();
    };

    typeEffect();
})();
