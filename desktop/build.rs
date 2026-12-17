use std::{env, fs, path::Path};

/// The effects in sounds/ as one script for the page: `PACK = { name: "16-bit samples in base64" }`.
fn pack_sounds() {
    println!("cargo:rerun-if-changed=sounds");
    let mut files: Vec<_> = fs::read_dir("sounds").expect("sounds").map(|f| f.unwrap().path()).collect();
    files.retain(|f| f.extension().is_some_and(|e| e == "wav"));
    files.sort();
    let mut js = String::from("window.PACK={");
    for f in files {
        let wav = fs::read(&f).unwrap();
        // Plain WAV only: mono, 22050 Hz, 16 bits, with the samples last in the file.
        assert!(&wav[20..24] == [1, 0, 1, 0] && wav[24..28] == 22050u32.to_le_bytes() && wav[34] == 16, "{f:?}");
        let start = wav.windows(4).position(|w| w == b"data").expect("data") + 8;
        js += &format!("{}:\"{}\",", f.file_stem().unwrap().to_str().unwrap(), base64(&wav[start..]));
    }
    js += "};";
    fs::write(Path::new(&env::var("OUT_DIR").unwrap()).join("sounds.js"), js).unwrap();
}

fn base64(data: &[u8]) -> String {
    const DIGITS: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut s = String::new();
    for c in data.chunks(3) {
        let n = (c[0] as u32) << 16 | (*c.get(1).unwrap_or(&0) as u32) << 8 | *c.get(2).unwrap_or(&0) as u32;
        for i in 0..4 {
            s.push(if i <= c.len() { DIGITS[(n >> (18 - 6 * i) & 63) as usize] as char } else { '=' });
        }
    }
    s
}

fn main() {
    pack_sounds();
    println!("cargo:rerun-if-changed=icon.ico");
    winresource::WindowsResource::new()
        .set_icon_with_id("icon.ico", "1")
        .set("ProductName", "Wicklings")
        .set("FileDescription", "Wicklings")
        .compile()
        .expect("resource");
}
