# SILLY.

a tiny, local-only password vault for windows.

## run it

1. install node.js (the LTS version)
2. open a terminal in this folder
3. run:

```cmd
npm install
npm start
```

## build the windows installer

```cmd
npm run dist
```

the installer will be created in the `dist` folder.

## important

- your vault is stored on this computer in electron's app data folder.
- the vault contents are encrypted with aes-256-gcm.
- a key is derived from your password using scrypt.
- if you forget your password, the vault cannot be opened.
- keep a secure backup of your vault file if you want to protect against data loss.
- passwordhasher makes a sha-256 hash. hashing is one-way and is not encryption.
- this is a personal starter project, not an independently audited password manager.
