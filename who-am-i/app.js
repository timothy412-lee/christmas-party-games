(() => {
    // Everyone plays at once on their own phone. Change the round length here (seconds).
    const DEFAULT_SECONDS = 300;

    const $ = (id) => document.getElementById(id);
    const sections = ["setup", "count", "play", "result"];
    const show = (id) => sections.forEach((s) => ($(s).hidden = s !== id));
    const shuffle = (a) => {
        a = a.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    };
    const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

    // Edit characters.json to change the characters: [English, Chinese].
    let CHARACTERS = [];
    $("start").disabled = true;
    fetch("characters.json")
        .then((r) => r.json())
        .then((data) => {
            CHARACTERS = data;
            $("start").disabled = false;
        })
        .catch(() => {
            $("start").textContent =
                "Could not load characters.json. Serve over http. 无法加载数据";
        });

    let deck = [],
        cur = null,
        got = [],
        skipped = [],
        left = 0,
        timer = null,
        endAt = 0,
        wakeLock = null,
        playing = false;

    // Keep the screen on during a round (phones sit on foreheads without being touched).
    const keepAwake = async () => {
        try {
            wakeLock = await navigator.wakeLock?.request("screen");
        } catch {
            // Not supported or refused (e.g. low power mode): the round still works.
        }
    };
    const allowSleep = () => {
        wakeLock?.release().catch(() => {});
        wakeLock = null;
    };
    // The lock is dropped whenever the page is hidden, so take it again on return.
    document.addEventListener("visibilitychange", () => {
        if (playing && document.visibilityState === "visible") keepAwake();
    });

    const nextCard = () => {
        cur = deck.pop();
        $("en").textContent = cur[0];
        $("zh").textContent = cur[1];
    };
    // Beeps via Web Audio (no sound files). The context is created on the Start tap,
    // since mobile browsers only allow audio after a user gesture.
    let audio = null;
    const beep = (freq, dur, delay = 0) => {
        if (!audio) return;
        const t = audio.currentTime + delay;
        const o = audio.createOscillator();
        const g = audio.createGain();
        o.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.4, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(audio.destination);
        o.start(t);
        o.stop(t + dur + 0.05);
    };
    function tick() {
        const now = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
        if (now === left) return;
        left = now;
        $("time").textContent = fmt(left);
        $("time").parentElement.classList.toggle("low", left <= 30);
        if (left <= 0) return finish();
        if (left <= 3) beep(660, 0.12);
    }
    function finish() {
        clearInterval(timer);
        playing = false;
        allowSleep();
        beep(880, 0.25);
        beep(880, 0.25, 0.35);
        beep(1100, 0.6, 0.7);
        if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 400]);
        if (cur) skipped.push(cur);
        cur = null;
        $("rscore").textContent = got.length;
        $("rlist").innerHTML = "";
        const add = (c, cls) => {
            const d = document.createElement("div");
            d.className = cls;
            d.textContent = `${c[0]} ${c[1]}`;
            $("rlist").append(d);
        };
        got.forEach((c) => add(c, "ok"));
        skipped.forEach((c) => add(c, "sk"));
        show("result");
    }

    $("start").onclick = () => {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
            audio = audio || new AC();
            if (audio.state === "suspended") audio.resume();
        }
        deck = shuffle(CHARACTERS);
        got = [];
        skipped = [];
        left = null;
        playing = true;
        keepAwake();
        $("score").textContent = 0;
        let n = 3;
        $("countNum").textContent = n;
        show("count");
        const c = setInterval(() => {
            n--;
            if (n > 0) return ($("countNum").textContent = n);
            clearInterval(c);
            nextCard();
            show("play");
            endAt = Date.now() + DEFAULT_SECONDS * 1000;
            tick();
            timer = setInterval(tick, 250);
        }, 1000);
    };
    const advance = () => {
        if (!deck.length) deck = shuffle(CHARACTERS);
        nextCard();
    };
    $("ok").onclick = () => {
        got.push(cur);
        $("score").textContent = got.length;
        advance();
    };
    $("skip").onclick = () => {
        skipped.push(cur);
        advance();
    };
    $("again").onclick = () => show("setup");
})();
