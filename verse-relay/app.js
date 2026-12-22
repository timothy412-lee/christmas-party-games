(() => {
    // Host password gate. This is a client-side check (the site is static), so it only
    // keeps casual players out. To change the password, run in a terminal:
    //   printf %s "newpassword" | shasum -a 256
    // and paste the hash below.
    const PASSWORD_SHA256 = "135aca7563302d523952b24d4a8b5335648eec93c11ab4bc43bbcf92791039bb";
    const KEY = "verse-relay-unlocked";

    const $ = (id) => document.getElementById(id);
    const shuffle = (a) => {
        a = a.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    };
    const sha256 = async (s) => {
        const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
        return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
    };

    // Edit verses.json to change the verses: [reference, English, Chinese].
    let VERSES = [];
    const loaded = fetch("verses.json")
        .then((r) => r.json())
        .then((data) => (VERSES = data));

    let deck = [],
        shown = 0,
        last = null;

    const next = () => {
        // Whole deck is used before any verse repeats.
        if (!deck.length) {
            deck = shuffle(VERSES);
            // Avoid the same verse twice in a row across a reshuffle.
            if (last && deck.length > 1 && deck[deck.length - 1] === last) deck.unshift(deck.pop());
        }
        last = deck.pop();
        shown++;
        $("ref").textContent = last[0];
        $("en").textContent = last[1];
        $("zh").textContent = last[2];
        $("count").textContent = shown;
        $("left").textContent = deck.length;
    };

    const unlock = async () => {
        try {
            await loaded;
        } catch {
            $("gateErr").textContent =
                "Could not load verses.json. Serve over http. 无法加载 verses.json";
            $("gateErr").hidden = false;
            return;
        }
        $("gate").hidden = true;
        $("game").hidden = false;
        deck = [];
        shown = 0;
        last = null;
        $("ref").textContent = "";
        $("en").textContent = "Tap “Next verse” to begin";
        $("zh").textContent = "点“下一节”开始";
        $("count").textContent = 0;
        $("left").textContent = VERSES.length;
    };
    const lock = () => {
        sessionStorage.removeItem(KEY);
        $("game").hidden = true;
        $("gate").hidden = false;
        $("pw").value = "";
    };

    $("gateForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const err = $("gateErr");
        if (!window.crypto || !crypto.subtle) {
            err.textContent = "Open this page over https or localhost. 请使用 https 或 localhost 打开。";
            err.hidden = false;
            return;
        }
        if ((await sha256($("pw").value)) === PASSWORD_SHA256) {
            sessionStorage.setItem(KEY, "1");
            err.hidden = true;
            unlock();
        } else {
            err.textContent = "Wrong password 密码错误";
            err.hidden = false;
            $("pw").select();
        }
    });
    $("next").addEventListener("click", next);
    $("lock").addEventListener("click", (e) => {
        e.preventDefault();
        lock();
    });
    document.addEventListener("keydown", (e) => {
        if (!$("game").hidden && e.code === "Space") {
            e.preventDefault();
            next();
        }
    });

    if (sessionStorage.getItem(KEY) === "1") unlock();
})();
