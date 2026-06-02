const fs = require("fs");
const path = require("path");
const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;

const gambarDir = path.join(__dirname, "gambar");

// ensure folder exists
if (!fs.existsSync(gambarDir)) {
  fs.mkdirSync(gambarDir, { recursive: true });
}

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Expect JSON: { filename: string, dataUrl: string }
app.post("/save-photo", async (req, res) => {
  try {
    const { filename, dataUrl } = req.body || {};
    if (!filename || !dataUrl) {
      return res
        .status(400)
        .json({ ok: false, error: "filename dan dataUrl diperlukan" });
    }

    // dataUrl: data:image/png;base64,....
    const match = /^data:image\/png;base64,(.+)$/.exec(dataUrl);
    if (!match) {
      return res.status(400).json({ ok: false, error: "dataUrl harus PNG" });
    }

    const base64 = match[1];
    const buffer = Buffer.from(base64, "base64");

    const safeName = String(filename).replace(/[^a-zA-Z0-9._-]/g, "_");
    const outPath = path.join(gambarDir, safeName);

    await fs.promises.writeFile(outPath, buffer);

    return res.json({ ok: true, savedTo: path.relative(__dirname, outPath) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ ok: false, error: "Gagal menyimpan foto" });
  }
});

app.use(express.static(__dirname));

app.listen(PORT, () => {
  console.log(`Server berjalan: http://localhost:${PORT}`);
  console.log(`Folder gambar: ${gambarDir}`);
});
