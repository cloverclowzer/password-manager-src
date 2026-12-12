const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const vaultPath = () => path.join(app.getPath("userData"), "silly-vault.json");

function makeWindow() {
    const win = new BrowserWindow({
        width: 760,
        height: 760,
        minWidth: 420,
        minHeight: 560,
        backgroundColor: "#080808",
        webPreferences: {
            preload: path.join(__dirname, "preload.js"),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true
        }
    });

    win.loadFile("index.html");
}

function encryptVault(password, entries) {
    const salt = crypto.randomBytes(16);
    const key = crypto.scryptSync(password, salt, 32);
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
    const encrypted = Buffer.concat([
        cipher.update(JSON.stringify(entries), "utf8"),
        cipher.final()
    ]);

    return {
        version: 1,
        salt: salt.toString("base64"),
        iv: iv.toString("base64"),
        tag: cipher.getAuthTag().toString("base64"),
        data: encrypted.toString("base64")
    };
}

function decryptVault(password, saved) {
    const salt = Buffer.from(saved.salt, "base64");
    const key = crypto.scryptSync(password, salt, 32);
    const decipher = crypto.createDecipheriv(
        "aes-256-gcm",
        key,
        Buffer.from(saved.iv, "base64")
    );
    decipher.setAuthTag(Buffer.from(saved.tag, "base64"));

    const decrypted = Buffer.concat([
        decipher.update(Buffer.from(saved.data, "base64")),
        decipher.final()
    ]);

    return JSON.parse(decrypted.toString("utf8"));
}

ipcMain.handle("vault:open", async (_event, password) => {
    if (typeof password !== "string" || password.length < 1) {
        throw new Error("type your password first");
    }

    const file = vaultPath();

    if (!fs.existsSync(file)) {
        const saved = encryptVault(password, []);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, JSON.stringify(saved, null, 2), { mode: 0o600 });
        return [];
    }

    try {
        const saved = JSON.parse(fs.readFileSync(file, "utf8"));
        return decryptVault(password, saved);
    } catch {
        throw new Error("that password didn't work :c");
    }
});

ipcMain.handle("vault:save", async (_event, password, entries) => {
    if (typeof password !== "string" || !Array.isArray(entries)) {
        throw new Error("couldn't save that :c");
    }

    const saved = encryptVault(password, entries);
    fs.mkdirSync(path.dirname(vaultPath()), { recursive: true });
    fs.writeFileSync(vaultPath(), JSON.stringify(saved, null, 2), { mode: 0o600 });
    return true;
});

app.whenReady().then(makeWindow);

app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
});
