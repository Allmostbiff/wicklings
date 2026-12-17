fn main() {
    println!("cargo:rerun-if-changed=icon.ico");
    winresource::WindowsResource::new()
        .set_icon_with_id("icon.ico", "1")
        .set("ProductName", "Wicklings")
        .set("FileDescription", "Wicklings")
        .compile()
        .expect("resource");
}
