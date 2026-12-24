(() => {
    const KEY = "xmas-bingo-v1";
    const SIZE = 5,
        CENTER = 12;
    const $ = (id) => document.getElementById(id);
    const board = $("board"),
        dlg = $("dlg"),
        input = $("nameInput"),
        err = $("err");

    const shuffle = (a) => {
        a = a.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    };

    // Edit tiles.json to customise the bingo. Each card uses 24 random tiles + a FREE centre.
    let TILES = [];

    function newState() {
        const picked = shuffle(TILES)
            .slice(0, 24)
            .map(([en, zh]) => ({ en, zh, name: "" }));
        picked.splice(CENTER, 0, { en: "FREE", zh: "免费格", name: "", free: true });
        return { tiles: picked, won: false };
    }
    let state;
    try {
        state = JSON.parse(localStorage.getItem(KEY));
    } catch {
        state = null;
    }
    const save = () => localStorage.setItem(KEY, JSON.stringify(state));

    const filled = (t) => t.free || !!t.name;
    const LINES = (() => {
        const L = [];
        for (let i = 0; i < SIZE; i++) {
            L.push([...Array(SIZE)].map((_, j) => i * SIZE + j));
            L.push([...Array(SIZE)].map((_, j) => j * SIZE + i));
        }
        L.push([...Array(SIZE)].map((_, i) => i * SIZE + i));
        L.push([...Array(SIZE)].map((_, i) => i * SIZE + (SIZE - 1 - i)));
        return L;
    })();
    const winningLines = () => LINES.filter((l) => l.every((i) => filled(state.tiles[i])));

    // Zero-width spaces between Chinese words, so lines never break mid-word.
    const segmenter = window.Intl?.Segmenter && new Intl.Segmenter("zh", { granularity: "word" });
    function breakable(text) {
        if (!segmenter) {
            return text;
        }
        let out = "",
            prevWord = false;
        for (const { segment, isWordLike } of segmenter.segment(text)) {
            out += (prevWord && isWordLike ? "\u200b" : "") + segment;
            prevWord = isWordLike;
        }
        return out;
    }

    function render() {
        const lines = winningLines(),
            inLine = new Set(lines.flat());
        board.innerHTML = "";
        state.tiles.forEach((t, i) => {
            const b = document.createElement("button");
            b.className =
                "tile" +
                (t.free ? " free" : "") +
                (t.name ? " done" : "") +
                (inLine.has(i) ? " line" : "");
            const en = document.createElement("div");
            en.className = "en";
            en.textContent = t.en;
            const zh = document.createElement("div");
            zh.className = "zh";
            zh.textContent = breakable(t.zh);
            b.append(en, zh);
            if (t.name) {
                const w = document.createElement("div");
                w.className = "who";
                w.textContent = t.name;
                b.append(w);
            }
            if (!t.free) b.addEventListener("click", () => openDialog(i));
            board.append(b);
        });
        const count = state.tiles.filter((t) => t.name).length;
        $("progress").textContent =
            `${count}/24 · ${lines.length} line${lines.length === 1 ? "" : "s"} 行`;
        if (lines.length && !state.won) {
            state.won = true;
            save();
            $("win").hidden = false;
        }
        if (!lines.length && state.won) {
            state.won = false;
            save();
        }
    }

    let current = -1;
    function openDialog(i) {
        current = i;
        const t = state.tiles[i];
        $("dlgText").innerHTML = "";
        $("dlgText").append(
            t.en,
            Object.assign(document.createElement("small"), { textContent: t.zh }),
        );
        input.value = t.name;
        err.textContent = "";
        $("clearBtn").style.display = t.name ? "" : "none";
        dlg.showModal();
        input.focus();
    }
    function commit() {
        const name = input.value.trim();
        if (!name) {
            err.textContent = "Enter a name 请输入姓名";
            return;
        }
        const dup = state.tiles.findIndex(
            (t, i) => i !== current && t.name.toLowerCase() === name.toLowerCase(),
        );
        if (dup !== -1) {
            err.textContent = `${name} is already used 已经用过了`;
            return;
        }
        state.tiles[current].name = name;
        save();
        dlg.close();
        render();
    }
    $("form").addEventListener("submit", (e) => {
        e.preventDefault();
        commit();
    });
    $("saveBtn").addEventListener("click", (e) => {
        e.preventDefault();
        commit();
    });
    $("cancelBtn").addEventListener("click", () => dlg.close());
    $("clearBtn").addEventListener("click", () => {
        state.tiles[current].name = "";
        save();
        dlg.close();
        render();
    });
    $("winClose").addEventListener("click", () => ($("win").hidden = true));
    $("newCard").addEventListener("click", () => {
        if (
            confirm("Start a new card? Current names will be lost.\n换一张新卡？当前姓名将清空。")
        ) {
            state = newState();
            save();
            render();
        }
    });
    fetch("tiles.json")
        .then((r) => r.json())
        .then((data) => {
            TILES = data;
            if (!state || !Array.isArray(state.tiles) || state.tiles.length !== 25)
                state = newState();
            render();
        })
        .catch(() => {
            board.textContent =
                "Could not load tiles.json. Serve this folder over http. 无法加载 tiles.json，请通过 http 打开。";
        });
})();
