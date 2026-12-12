const $ = (id) => document.getElementById(id);

let currentPassword = "";
let entries = [];

function show(id) {
    $(id).classList.remove("hidden");
}

function hide(id) {
    $(id).classList.add("hidden");
}

function message(id, text) {
    $(id).textContent = text;
}

function escapeText(value) {
    return String(value ?? "");
}

function lockVault() {
    currentPassword = "";
    entries = [];
    $("masterPassword").value = "";
    $("entries").replaceChildren();
    hide("vaultView");
    show("authView");
    message("authError", "");
}

$("authForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    const password = $("masterPassword").value;
    if (!password) return;

    $("authButton").disabled = true;
    message("authError", "opening...");

    try {
        entries = await window.silly.openVault(password);
        currentPassword = password;
        hide("authView");
        show("vaultView");
        message("authError", "");
        renderEntries();
    } catch (error) {
        message("authError", error.message || "something went wrong :c");
    } finally {
        $("authButton").disabled = false;
    }
});

$("lockButton").addEventListener("click", lockVault);

$("entryForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    const entry = {
        id: crypto.randomUUID(),
        site: $("site").value.trim(),
        username: $("username").value.trim(),
        password: $("entryPassword").value,
        notes: $("notes").value.trim()
    };

    if (!entry.site || !entry.password) return;

    entries.push(entry);

    try {
        await saveEntries();
        $("entryForm").reset();
        message("saveMessage", "saved :3");
        renderEntries();
    } catch {
        entries = entries.filter((item) => item.id !== entry.id);
        message("saveMessage", "couldn't save :c");
    }
});

async function saveEntries() {
    await window.silly.saveVault(currentPassword, entries);
}

function renderEntries() {
    const query = $("search").value.toLowerCase();
    const list = entries.filter((entry) =>
        [entry.site, entry.username, entry.notes]
            .some((value) => String(value || "").toLowerCase().includes(query))
    );

    const container = $("entries");
    container.replaceChildren();

    $("emptyState").classList.toggle("hidden", list.length > 0);

    for (const entry of list) {
        const card = document.createElement("article");
        card.className = "entry";

        const title = document.createElement("h3");
        title.textContent = entry.site;
        card.appendChild(title);

        addLine(card, "username", entry.username);
        addLine(card, "password", entry.password);
        addLine(card, "note", entry.notes);

        const actions = document.createElement("div");
        actions.className = "entry-actions";

        const copyButton = document.createElement("button");
        copyButton.textContent = "copy password";
        copyButton.addEventListener("click", async () => {
            await navigator.clipboard.writeText(entry.password);
            copyButton.textContent = "copied :3";
        });

        const deleteButton = document.createElement("button");
        deleteButton.className = "secondary";
        deleteButton.textContent = "delete";
        deleteButton.addEventListener("click", async () => {
            if (!confirm("delete this one?")) return;
            const oldEntries = entries;
            entries = entries.filter((item) => item.id !== entry.id);
            try {
                await saveEntries();
                renderEntries();
            } catch {
                entries = oldEntries;
                alert("couldn't save that change :c");
            }
        });

        actions.append(copyButton, deleteButton);
        card.appendChild(actions);
        container.appendChild(card);
    }
}

function addLine(parent, label, value) {
    if (!value) return;
    const line = document.createElement("p");
    line.textContent = `${label}: ${value}`;
    parent.appendChild(line);
}

$("search").addEventListener("input", renderEntries);

$("vaultTab").addEventListener("click", () => {
    show("vaultPage");
    hide("hasherPage");
    $("vaultTab").classList.add("active");
    $("hasherTab").classList.remove("active");
});

$("hasherTab").addEventListener("click", () => {
    hide("vaultPage");
    show("hasherPage");
    $("hasherTab").classList.add("active");
    $("vaultTab").classList.remove("active");
});

$("hashButton").addEventListener("click", async () => {
    const input = $("hashInput").value;
    const bytes = new TextEncoder().encode(input);
    const hash = await crypto.subtle.digest("SHA-256", bytes);
    const result = Array.from(new Uint8Array(hash))
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");

    $("hashOutput").value = result;
    $("hashCount").textContent = `${result.length} / 64`;
    $("copyHashButton").disabled = false;
    message("hashMessage", "done :3");
});

$("clearHashButton").addEventListener("click", () => {
    $("hashInput").value = "";
    $("hashOutput").value = "";
    $("hashCount").textContent = "0 / 64";
    $("copyHashButton").disabled = true;
    message("hashMessage", "");
});

$("copyHashButton").addEventListener("click", async () => {
    if (!$("hashOutput").value) return;
    await navigator.clipboard.writeText($("hashOutput").value);
    message("hashMessage", "copied :3");
});
