(() => {
    // Everyone plays at once on their own phone. Change the round length here (seconds).
    // 所有人同时用各自手机玩。在此修改每轮时长（秒）。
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

    let deck = [],
        cur = null,
        got = [],
        skipped = [],
        left = 0,
        timer = null;

    const nextCard = () => {
        cur = deck.pop();
        $("en").textContent = cur[0];
        $("zh").textContent = cur[1];
    };
    function tick() {
        $("time").textContent = fmt(left);
        $("time").parentElement.classList.toggle("low", left <= 30);
        if (left <= 0) return finish();
        left--;
    }
    function finish() {
        clearInterval(timer);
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
        deck = shuffle(window.CHARACTERS);
        got = [];
        skipped = [];
        left = DEFAULT_SECONDS;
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
            tick();
            timer = setInterval(tick, 1000);
        }, 1000);
    };
    const advance = () => {
        if (!deck.length) deck = shuffle(window.CHARACTERS);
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
