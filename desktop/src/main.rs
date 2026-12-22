#![windows_subsystem = "windows"]
//! Wicklings: Skrutt and Pyssla live in a transparent, click-through overlay above the desktop. This side
//! reports the cursor and window edges; overlay.html does the behaviour and drawing.
//! Window positions only: titles and contents are never read, windows never changed.
//! For automatic calm mode it also reads how long ago the mouse or keyboard was used, not what was typed.
use std::{
    fmt::Write,
    fs, mem,
    path::{Path, PathBuf},
    ptr,
    sync::{
        atomic::{AtomicBool, Ordering::Relaxed},
        Arc,
    },
    time::{Duration, Instant},
};
use tao::{
    dpi::{PhysicalPosition, PhysicalSize},
    event::{Event, StartCause, WindowEvent},
    event_loop::{ControlFlow, EventLoopBuilder},
    platform::windows::{WindowBuilderExtWindows, WindowExtWindows},
    window::WindowBuilder,
};
use tray_icon::{
    menu::{CheckMenuItem, ContextMenu, Menu, MenuEvent, MenuItem, PredefinedMenuItem, Submenu},
    Icon, TrayIconBuilder,
};
use windows_sys::Win32::{
    Foundation::{GetLastError, ERROR_ALREADY_EXISTS, HWND, LPARAM, POINT, RECT},
    Graphics::{
        Dwm::{DwmGetWindowAttribute, DWMWA_CLOAKED, DWMWA_EXTENDED_FRAME_BOUNDS},
        Gdi::{EnumDisplayMonitors, GetMonitorInfoW, HDC, HMONITOR, MONITORINFO},
    },
    System::{
        Registry::{RegDeleteKeyValueW, RegGetValueW, RegSetKeyValueW, HKEY_CURRENT_USER, REG_SZ, RRF_RT_REG_SZ},
        SystemInformation::GetTickCount,
        Threading::{CreateMutexW, GetCurrentProcessId},
    },
    UI::{
        Accessibility::{SetWinEventHook, HWINEVENTHOOK},
        Input::KeyboardAndMouse::{GetAsyncKeyState, GetLastInputInfo, LASTINPUTINFO, VK_LBUTTON, VK_RBUTTON},
        WindowsAndMessaging::*,
    },
};
use wry::{WebContext, WebViewBuilder};

enum Msg {
    Page(String),
    Menu(MenuEvent),
}

/// What the page saves is numbers only: trust, the tin and the finds in state.txt, and in diary.txt
/// four numbers for each thing the goblins did in a day.
fn numbers(s: &str, most: usize) -> Vec<u32> {
    s.split_whitespace().filter_map(|n| n.parse().ok()).take(most).collect()
}
const STATE: usize = 64;
const DIARY: usize = 12000;

/// Written beside the real file first, so a crash cannot lose the hoard.
fn keep(file: &Path, s: &str, most: usize) {
    let s: Vec<String> = numbers(s, most).iter().map(u32::to_string).collect();
    let tmp = file.with_extension("tmp");
    if fs::write(&tmp, s.join(" ")).is_ok() {
        let _ = fs::rename(&tmp, file);
    }
}

const COATS: [&str; 4] = ["Beet", "Lagoon", "Plum", "Soot"];
const FURS: [&str; 4] = ["Marigold", "Bluebell", "Rose", "Mint"];
/// The numbers saved and sent to the page. Automatic is 0 and medium is 1, so older settings still fit.
const MINUTES: [u32; 4] = [15, 25, 45, 60];
/// Saved by number: 0 and 1 were off and on before there was more than one season.
const SEASONS: [&str; 5] = ["None", "By the calendar", "Always spring", "Always Halloween", "Always December"];
const MOODS: [&str; 3] = ["Automatic", "Calm", "Lively"];
const VOLUMES: [(&str, usize); 4] = [("Off", 0), ("Quiet", 2), ("Medium", 1), ("Loud", 3)];

fn wide(s: &str) -> Vec<u16> {
    s.encode_utf16().chain([0]).collect()
}

/// Start with Windows: one value in the user's own Run key, only there while the menu item is ticked.
const RUN: &str = r"Software\Microsoft\Windows\CurrentVersion\Run";

fn run_command() -> String {
    format!("\"{}\"", std::env::current_exe().unwrap_or_default().display())
}

fn starts_with_windows(name: &str) -> bool {
    let mut b = [0u16; 1024];
    let mut n = mem::size_of_val(&b) as u32;
    let found = unsafe {
        RegGetValueW(HKEY_CURRENT_USER, wide(RUN).as_ptr(), wide(name).as_ptr(), RRF_RT_REG_SZ, ptr::null_mut(), b.as_mut_ptr() as _, &mut n)
    };
    let text = String::from_utf16_lossy(&b[..(n as usize / 2).min(b.len())]);
    // A copy of the program in another folder does not count as this one.
    found == 0 && text.trim_end_matches('\0').eq_ignore_ascii_case(&run_command())
}

fn start_with_windows(name: &str, on: bool) {
    let (key, name, value) = (wide(RUN), wide(name), wide(&run_command()));
    unsafe {
        if on {
            RegSetKeyValueW(HKEY_CURRENT_USER, key.as_ptr(), name.as_ptr(), REG_SZ, value.as_ptr() as _, value.len() as u32 * 2);
        } else {
            RegDeleteKeyValueW(HKEY_CURRENT_USER, key.as_ptr(), name.as_ptr());
        }
    }
}

/// Seconds since the mouse or keyboard was last used.
fn idle_seconds() -> u32 {
    let mut i = LASTINPUTINFO { cbSize: mem::size_of::<LASTINPUTINFO>() as u32, dwTime: 0 };
    unsafe {
        GetLastInputInfo(&mut i);
        GetTickCount().wrapping_sub(i.dwTime) / 1000
    }
}

/// Leaves the goblins out of screen sharing, recordings and screenshots, while they stay on the screen itself.
fn hide_from_capture(h: HWND, on: bool) {
    unsafe { SetWindowDisplayAffinity(h, if on { WDA_EXCLUDEFROMCAPTURE } else { WDA_NONE }) };
}

/// Set by Windows' own notifications whenever a top-level window changes.
static CHANGED: AtomicBool = AtomicBool::new(true);

unsafe extern "system" fn window_event(_: HWINEVENTHOOK, e: u32, h: HWND, object: i32, child: i32, _: u32, _: u32) {
    // Object 0 is the window itself, which leaves out carets, the cursor and controls.
    if object == 0 && child == 0 && (e != EVENT_OBJECT_LOCATIONCHANGE || GetAncestor(h, GA_ROOT) == h) {
        CHANGED.store(true, Relaxed);
    }
}

fn watch_windows() {
    for (from, to) in [
        (EVENT_SYSTEM_FOREGROUND, EVENT_SYSTEM_FOREGROUND),
        (EVENT_SYSTEM_MINIMIZESTART, EVENT_SYSTEM_MINIMIZEEND),
        (EVENT_OBJECT_DESTROY, EVENT_OBJECT_HIDE),
        (EVENT_OBJECT_LOCATIONCHANGE, EVENT_OBJECT_LOCATIONCHANGE),
        (EVENT_OBJECT_CLOAKED, EVENT_OBJECT_UNCLOAKED),
    ] {
        let flags = WINEVENT_OUTOFCONTEXT | WINEVENT_SKIPOWNPROCESS;
        unsafe { SetWinEventHook(from, to, ptr::null_mut(), Some(window_event), 0, 0, flags) };
    }
}

struct Win {
    id: usize,
    r: RECT,
}

fn is_shell(h: HWND) -> bool {
    let mut b = [0u16; 64];
    let n = unsafe { GetClassNameW(h, b.as_mut_ptr(), 64) };
    matches!(
        String::from_utf16_lossy(&b[..n.max(0) as usize]).as_str(),
        "Progman" | "WorkerW" | "Shell_TrayWnd" | "Shell_SecondaryTrayWnd"
    )
}

fn is_ours(h: HWND) -> bool {
    let mut pid = 0;
    unsafe {
        GetWindowThreadProcessId(h, &mut pid);
        pid == GetCurrentProcessId()
    }
}

unsafe extern "system" fn add_window(h: HWND, out: LPARAM) -> i32 {
    let out = &mut *(out as *mut Vec<Win>);
    if IsWindowVisible(h) == 0 || IsIconic(h) != 0 || GetWindowTextLengthW(h) == 0 {
        return 1;
    }
    let ex = GetWindowLongPtrW(h, GWL_EXSTYLE) as u32;
    if ex & (WS_EX_TRANSPARENT | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE) != 0 {
        return 1;
    }
    let mut cloaked = 0u32;
    DwmGetWindowAttribute(h, DWMWA_CLOAKED as _, &mut cloaked as *mut _ as _, 4);
    if cloaked != 0 || is_ours(h) || is_shell(h) {
        return 1;
    }
    let mut r: RECT = mem::zeroed();
    let size = mem::size_of::<RECT>() as u32;
    if DwmGetWindowAttribute(h, DWMWA_EXTENDED_FRAME_BOUNDS as _, &mut r as *mut _ as _, size) == 0
        && r.right - r.left > 110
        && r.bottom - r.top > 40
    {
        out.push(Win { id: h as usize, r });
    }
    1
}

/// Front to back.
fn all_windows() -> Vec<Win> {
    let mut wins: Vec<Win> = Vec::new();
    unsafe { EnumWindows(Some(add_window), &mut wins as *mut _ as LPARAM) };
    wins
}

/// Visible stretches of each window's top edge, as a JS array in page pixels.
fn edges(wins: &[Win], area: &RECT, scale: f64) -> String {
    let mut s = String::from("[");
    for (i, w) in wins.iter().enumerate() {
        let (l, r, y) = (w.r.left.max(area.left), w.r.right.min(area.right), w.r.top);
        if r <= l || y < area.top || y >= area.bottom {
            continue;
        }
        // EnumWindows goes front to back, so everything before i is on top.
        let mut open = vec![(l, r)];
        for o in wins[..i].iter().map(|o| &o.r).filter(|o| o.top <= y && o.bottom > y) {
            open = open
                .into_iter()
                .flat_map(|(a, b)| [(a, b.min(o.left)), (a.max(o.right), b)])
                .filter(|(a, b)| b > a)
                .collect();
        }
        let x = |v: i32| (v - area.left) as f64 / scale;
        let _ = write!(
            s,
            "{{id:{},x:{:.1},y:{:.1},w:{:.1},h:{:.1},s:[",
            w.id,
            x(w.r.left),
            (y - area.top) as f64 / scale,
            (w.r.right - w.r.left) as f64 / scale,
            (w.r.bottom - w.r.top) as f64 / scale
        );
        for (a, b) in open {
            let _ = write!(s, "[{:.1},{:.1}],", x(a), x(b));
        }
        s.push_str("]},");
    }
    s.push(']');
    s
}

fn monitor_info(m: HMONITOR) -> Option<MONITORINFO> {
    unsafe {
        let mut i: MONITORINFO = mem::zeroed();
        i.cbSize = mem::size_of::<MONITORINFO>() as u32;
        (GetMonitorInfoW(m, &mut i) != 0).then_some(i)
    }
}

unsafe extern "system" fn add_monitor(m: HMONITOR, _: HDC, _: *mut RECT, out: LPARAM) -> i32 {
    (*(out as *mut Vec<MONITORINFO>)).extend(monitor_info(m));
    1
}

/// All screens, the primary one first.
fn screens() -> Vec<MONITORINFO> {
    let mut v: Vec<MONITORINFO> = Vec::new();
    unsafe {
        EnumDisplayMonitors(ptr::null_mut(), ptr::null(), Some(add_monitor), &mut v as *mut _ as LPARAM)
    };
    v.sort_by_key(|m| (m.dwFlags & 1 == 0, m.rcMonitor.left, m.rcMonitor.top));
    v
}

fn same(a: &RECT, b: &RECT) -> bool {
    (a.left, a.top, a.right, a.bottom) == (b.left, b.top, b.right, b.bottom)
}

/// True when a game or film fills this screen, also when you are working on another one.
fn fullscreen(m: &MONITORINFO, wins: &[Win]) -> bool {
    let fills = |h: HWND, r: &RECT| unsafe {
        same(r, &m.rcMonitor) && GetWindowLongPtrW(h, GWL_STYLE) as u32 & WS_CAPTION != WS_CAPTION
    };
    let w = &m.rcWork;
    let front = wins.iter().find(|o| o.r.left <= w.left && o.r.top <= w.top && o.r.right >= w.right && o.r.bottom >= w.bottom);
    if front.is_some_and(|o| fills(o.id as HWND, &o.r)) {
        return true;
    }
    unsafe {
        let h = GetForegroundWindow();
        if h.is_null() || is_shell(h) || is_ours(h) {
            return false;
        }
        let mut r: RECT = mem::zeroed();
        GetWindowRect(h, &mut r);
        fills(h, &r)
    }
}

/// The smallest rectangle around the work areas of these screens.
fn around(list: &[(usize, MONITORINFO)]) -> RECT {
    let mut a = list[0].1.rcWork;
    for (_, m) in list {
        let w = &m.rcWork;
        a = RECT { left: a.left.min(w.left), top: a.top.min(w.top), right: a.right.max(w.right), bottom: a.bottom.max(w.bottom) };
    }
    a
}

/// `screens(...)` for the page: where the overlay starts, then each screen in page pixels.
fn layout(list: &[(usize, MONITORINFO)], area: &RECT, scale: f64) -> String {
    let mut s = format!("screens({:.1},{:.1},[", area.left as f64 / scale, area.top as f64 / scale);
    for (n, m) in list {
        let w = &m.rcWork;
        // One pixel short at the bottom, like the overlay itself.
        let bottom = w.bottom.min(area.bottom - 1);
        let p = |v: i32| v as f64 / scale;
        let _ = write!(s, "{{n:{n},x:{:.1},y:{:.1},w:{:.1},h:{:.1}}},", p(w.left - area.left), p(w.top - area.top), p(w.right - w.left), p(bottom - w.top));
    }
    s.push_str("]);");
    s
}

/// Tick one item of a group and clear the rest.
fn pick(group: &[CheckMenuItem], i: usize) {
    group.iter().enumerate().for_each(|(j, k)| k.set_checked(j == i));
}

/// A submenu where one item is ticked.
fn choices<'a>(title: &str, names: impl Iterator<Item = &'a str>, on: usize) -> (Submenu, Vec<CheckMenuItem>) {
    let items: Vec<_> = names.enumerate().map(|(i, n)| CheckMenuItem::new(n, true, i == on, None)).collect();
    let menu = Submenu::new(title, true);
    for k in &items {
        let _ = menu.append(k);
    }
    (menu, items)
}

fn main() {
    let name: Vec<u16> = "WicklingsDesktopPet\0".encode_utf16().collect();
    unsafe {
        CreateMutexW(ptr::null(), 0, name.as_ptr());
        if GetLastError() == ERROR_ALREADY_EXISTS {
            return;
        }
    }
    let dir = PathBuf::from(std::env::var_os("LOCALAPPDATA").unwrap_or_default()).join("Wicklings");
    let _ = fs::create_dir_all(&dir);
    let file = dir.join("settings.txt");
    let saved = fs::read_to_string(&file).unwrap_or_default();
    let saved: Vec<usize> = saved.split_whitespace().map(|n| n.parse().unwrap_or(0)).collect();
    let get = |i: usize, default: usize, count: usize| saved.get(i).copied().filter(|v| *v < count).unwrap_or(default);
    let mut coat = get(0, 0, COATS.len());
    let mut volume = VOLUMES.iter().position(|v| v.1 == get(1, 0, 4)).unwrap_or(0);
    let mut mood = get(4, 0, MOODS.len());
    let mut fur = get(5, 0, FURS.len());
    let mut season = get(9, 1, SEASONS.len());
    let (state_file, diary_file) = (dir.join("state.txt"), dir.join("diary.txt"));

    let event_loop = EventLoopBuilder::<Msg>::with_user_event().build();
    // For trying the visitors out without waiting for them.
    let soon = std::env::args().any(|a| a == "--visitors");
    let mut screen = 0usize;
    let mut shown_on = vec![(0, screens()[0])];
    let mut area = around(&shown_on);
    let window = WindowBuilder::new()
        .with_title("Wicklings")
        .with_decorations(false)
        .with_transparent(true)
        .with_resizable(false)
        .with_always_on_top(true)
        .with_focused(false)
        .with_visible(false)
        .with_skip_taskbar(true)
        .with_undecorated_shadow(false)
        .build(&event_loop)
        .expect("overlay window");
    let hwnd = window.hwnd() as HWND;
    // One pixel short, so Windows never mistakes the overlay for a full-screen app.
    window.set_outer_position(PhysicalPosition::new(area.left, area.top));
    window.set_inner_size(PhysicalSize::new(area.right - area.left, area.bottom - area.top - 1));
    hide_from_capture(hwnd, get(7, 1, 2) == 1);

    let proxy = event_loop.create_proxy();
    let mut context = WebContext::new(Some(dir.join("webview")));
    let webview = WebViewBuilder::new_with_web_context(&mut context)
        .with_transparent(true)
        .with_focused(false)
        .with_initialization_script(include_str!(concat!(env!("OUT_DIR"), "/sounds.js")))
        .with_html(include_str!("overlay.html"))
        .with_ipc_handler(move |r| {
            let _ = proxy.send_event(Msg::Page(r.into_body()));
        })
        .build(&window)
        .expect("WebView2 is needed (it ships with Windows 11)");

    let snack = MenuItem::new("Mushroom", true, None);
    let bolt = MenuItem::new("Toss a bolt", true, None);
    let football = MenuItem::new("Football", true, None);
    let tennis = MenuItem::new("Tennis ball", true, None);
    let balls = Submenu::new("Throw a ball", true);
    let _ = balls.append_items(&[&football, &tennis]);
    let crockery = MenuItem::new("Put out teapot and jar", true, None);
    let clear = MenuItem::new("Clear everything away", true, None);
    let fly = CheckMenuItem::new("Firefly on the cursor", true, false, None);
    let goal = CheckMenuItem::new("Football goal", true, false, None);
    let (seek, bowl) = (MenuItem::new("Hide and seek", true, None), MenuItem::new("Bowling", true, None));
    let stop = MenuItem::new("Stop the game", true, None);
    let games = Submenu::new("Play a game", true);
    let works = MINUTES.map(|m| (m, MenuItem::new(format!("{m} minutes"), true, None)));
    let no_timer = MenuItem::new("Stop the timer", true, None);
    let timer = Submenu::new("Break timer", true);
    let quiet = CheckMenuItem::new("Send them home", true, false, None);
    let hoard = MenuItem::new("Show hoard, house and trust", true, None);
    let diary = MenuItem::new("Read their diary", true, None);
    let decorate = MenuItem::new("Decorate the house", true, None);
    let hide = CheckMenuItem::new("Hide the goblins", true, false, None);
    let tour = MenuItem::new("Show me how it works", true, None);
    let quit = MenuItem::new("Quit", true, None);
    let (mood_menu, moods) = choices("Mood", MOODS.into_iter(), mood);
    let (sound_menu, volumes) = choices("Sound", VOLUMES.iter().map(|v| v.0), volume);
    let (colour, coats) = choices("Skrutt's colour", COATS.into_iter(), coat);
    let (fur_menu, furs) = choices("Pyssla's colour", FURS.into_iter(), fur);
    let tricks = CheckMenuItem::new("Cursor tricks", true, get(2, 1, 2) == 1, None);
    let pal = CheckMenuItem::new("Pyssla is here too", true, get(3, 1, 2) == 1, None);
    let every = CheckMenuItem::new("Use every screen", true, get(6, 1, 2) == 1, None);
    let unseen = CheckMenuItem::new("Leave out of screen sharing", true, get(7, 1, 2) == 1, None);
    let house = CheckMenuItem::new("Show their house", true, get(8, 1, 2) == 1, None);
    let (season_menu, seasons) = choices("Season", SEASONS.into_iter(), season);
    let next = MenuItem::new("Move to next screen", !every.is_checked(), None);
    let shift = MenuItem::new("Move the house to next screen", false, None);
    let boot = CheckMenuItem::new("Start with Windows", true, starts_with_windows("Wicklings"), None);
    let line = PredefinedMenuItem::separator;
    let settings = Submenu::new("Settings", true);
    let _ = settings.append_items(&[
        &pal, &colour, &fur_menu, &house, &season_menu, &tricks, &line(), &every, &next, &shift, &line(), &unseen, &boot,
    ]);
    for (_, item) in &works {
        let _ = timer.append(item);
    }
    let _ = timer.append_items(&[&line(), &no_timer]);
    let _ = games.append_items(&[&seek, &bowl, &line(), &stop]);
    let menu = Menu::new();
    let _ = menu.append_items(&[
        &mood_menu, &sound_menu, &timer, &quiet, &hoard, &diary, &decorate, &line(), &games, &snack, &balls, &goal, &bolt, &crockery, &fly, &clear, &line(), &settings, &tour, &hide, &quit,
    ]);
    let proxy = event_loop.create_proxy();
    MenuEvent::set_event_handler(Some(Arc::new(move |e| {
        let _ = proxy.send_event(Msg::Menu(e));
    })));
    let tray = TrayIconBuilder::new()
        .with_tooltip("Wicklings")
        .with_menu(Box::new(menu.clone()))
        .with_icon(Icon::from_resource(1, Some((32, 32))).expect("icon"))
        .build()
        .expect("tray icon");

    let (mut ready, mut shown) = (false, false);
    let long_ago = Instant::now() - Duration::from_secs(60);
    let (mut checked, mut raised, mut looked, mut moved, mut asked) = (long_ago, long_ago, long_ago, long_ago, long_ago);
    watch_windows();
    let (mut pressed, mut near, mut several) = (false, true, false);
    let (mut last_edges, mut last_layout, mut last_mouse) = (String::new(), String::new(), (i32::MIN, 0));
    event_loop.run(move |event, _, flow| {
        let _keep = (&tray, &context);
        let run = |js: &str| {
            let _ = webview.evaluate_script(js);
        };
        // Set directly: tao tracks visibility itself and would hide the window again.
        // The window stays layered, so only the click-through bit ever changes.
        let click_through = |on: bool| unsafe {
            let ex = GetWindowLongPtrW(hwnd, GWL_EXSTYLE) as u32 & !WS_EX_TRANSPARENT & !WS_EX_APPWINDOW;
            let ex = ex | WS_EX_LAYERED | WS_EX_NOACTIVATE | WS_EX_TOOLWINDOW | if on { WS_EX_TRANSPARENT } else { 0 };
            SetWindowLongPtrW(hwnd, GWL_EXSTYLE, ex as isize);
            SetLayeredWindowAttributes(hwnd, 0, 255, LWA_ALPHA);
        };
        match event {
            Event::NewEvents(StartCause::Init | StartCause::ResumeTimeReached { .. }) => {
                // Quick only while the cursor is near a goblin or a window is on the move.
                let now = Instant::now();
                let busy = near || now - moved < Duration::from_millis(600);
                let wait = if !shown { 250 } else if busy { 16 } else { 50 };
                *flow = ControlFlow::WaitUntil(now + Duration::from_millis(wait));
                if !ready {
                    return;
                }
                if now - checked > Duration::from_millis(500) {
                    checked = now;
                    // Follow resolution, taskbar and monitor changes, and keep off a screen with a film or game.
                    let (all, wins) = (screens(), all_windows());
                    let only = if screen < all.len() { screen } else { 0 };
                    let on: Vec<_> = all
                        .into_iter()
                        .enumerate()
                        .filter(|(n, m)| (every.is_checked() || *n == only) && !fullscreen(m, &wins))
                        .collect();
                    if (on.len() > 1) != several {
                        several = on.len() > 1;
                        shift.set_enabled(several);
                    }
                    let want = !hide.is_checked() && !on.is_empty();
                    if !on.is_empty() {
                        shown_on = on;
                        area = around(&shown_on);
                        let (w, h) = (area.right - area.left, area.bottom - area.top - 1);
                        let mut r: RECT = unsafe { mem::zeroed() };
                        unsafe { GetWindowRect(hwnd, &mut r) };
                        if (r.left, r.top, r.right - r.left, r.bottom - r.top) != (area.left, area.top, w, h) {
                            let flags = SWP_NOZORDER | SWP_NOACTIVATE;
                            unsafe { SetWindowPos(hwnd, ptr::null_mut(), area.left, area.top, w, h, flags) };
                        }
                    }
                    if want != shown {
                        shown = want;
                        unsafe { ShowWindow(hwnd, if want { SW_SHOWNOACTIVATE } else { SW_HIDE }) };
                        run(&format!("cmd('awake',{want})"));
                    }
                    if shown && now - raised > Duration::from_secs(2) {
                        raised = now;
                        let flags = SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE;
                        unsafe { SetWindowPos(hwnd, HWND_TOPMOST, 0, 0, 0, 0, flags) };
                    }
                }
                if !shown {
                    return;
                }
                let scale = window.scale_factor();
                let mut p = POINT { x: 0, y: 0 };
                unsafe { GetCursorPos(&mut p) };
                let mut js = String::new();
                let place = layout(&shown_on, &area, scale);
                if place != last_layout {
                    js.push_str(&place);
                    last_layout = place;
                    last_edges.clear();
                    last_mouse = (i32::MIN, 0);
                    looked = long_ago;
                }
                if mood == 0 && now - asked > Duration::from_secs(2) {
                    asked = now;
                    let _ = write!(js, "idle({});", idle_seconds());
                }
                // The one-second look is only a safety net for a missed notification.
                if CHANGED.load(Relaxed) && now - looked > Duration::from_millis(30) || now - looked > Duration::from_secs(1) {
                    CHANGED.store(false, Relaxed);
                    looked = now;
                    let e = edges(&all_windows(), &area, scale);
                    if e != last_edges {
                        let _ = write!(js, "windows({e});");
                        last_edges = e;
                        moved = now;
                    }
                }
                if (p.x, p.y) != last_mouse {
                    last_mouse = (p.x, p.y);
                    let (x, y) = ((p.x - area.left) as f64 / scale, (p.y - area.top) as f64 / scale);
                    let _ = write!(js, "cursor({x:.1},{y:.1});");
                }
                // Only whether a mouse button is down, so they can let go of the cursor and keep out of the way.
                let down = unsafe { GetAsyncKeyState(VK_LBUTTON as i32) < 0 || GetAsyncKeyState(VK_RBUTTON as i32) < 0 };
                if down != pressed {
                    let _ = write!(js, "press({down});");
                }
                pressed = down;
                if !js.is_empty() {
                    run(&js);
                }
            }
            Event::UserEvent(Msg::Page(m)) => match m.as_str() {
                "ready" => {
                    ready = true;
                    click_through(true);
                    // The screens go first: the tin belongs to one of them.
                    let scale = window.scale_factor();
                    last_layout = layout(&shown_on, &area, scale);
                    run(&last_layout);
                    let state = numbers(&fs::read_to_string(&state_file).unwrap_or_default(), STATE);
                    if state.len() > 2 {
                        run(&format!("cmd('state',{state:?})"));
                    } else {
                        run("cmd('first')");
                    }
                    let diary = numbers(&fs::read_to_string(&diary_file).unwrap_or_default(), DIARY);
                    run(&format!("cmd('diary',{diary:?})"));
                    if soon {
                        run("cmd('soon')");
                    }
                    run(&format!(
                        "cmd('coat',{coat});cmd('fur',{fur});cmd('sound',{});cmd('tricks',{});cmd('pal',{});cmd('mode',{mood});cmd('house',{});cmd('season',{season})",
                        VOLUMES[volume].1, tricks.is_checked(), pal.is_checked(), house.is_checked()
                    ));
                }
                "near" => near = true,
                "far" => near = false,
                "hot" => click_through(false),
                "cold" => click_through(true),
                // Lent out from a wish, so the ticks in the menu follow.
                "fly 0" | "fly 1" => fly.set_checked(m.ends_with('1')),
                "net 0" | "net 1" => goal.set_checked(m.ends_with('1')),
                "quiet 0" => quiet.set_checked(false),
                "menu" => unsafe {
                    menu.show_context_menu_for_hwnd(hwnd as isize, None);
                },
                m => {
                    if let Some(s) = m.strip_prefix("save ") {
                        keep(&state_file, s, STATE);
                    } else if let Some(s) = m.strip_prefix("diary ") {
                        keep(&diary_file, s, DIARY);
                    }
                }
            },
            Event::UserEvent(Msg::Menu(e)) => {
                let id = e.id();
                let mut save = false;
                if id == snack.id() {
                    run("cmd('snack')");
                } else if id == bolt.id() {
                    run("cmd('bolt')");
                } else if id == crockery.id() {
                    run("cmd('crockery')");
                } else if id == clear.id() {
                    run("cmd('clear')");
                } else if id == fly.id() {
                    run(&format!("cmd('fly',{})", fly.is_checked()));
                } else if id == goal.id() {
                    run(&format!("cmd('net',{})", goal.is_checked()));
                } else if id == quiet.id() {
                    run(&format!("cmd('quiet',{})", quiet.is_checked()));
                } else if id == boot.id() {
                    start_with_windows("Wicklings", boot.is_checked());
                    boot.set_checked(starts_with_windows("Wicklings"));
                } else if id == tricks.id() {
                    save = true;
                    run(&format!("cmd('tricks',{})", tricks.is_checked()));
                } else if id == pal.id() {
                    save = true;
                    run(&format!("cmd('pal',{})", pal.is_checked()));
                } else if id == house.id() {
                    save = true;
                    run(&format!("cmd('house',{})", house.is_checked()));
                } else if id == seek.id() {
                    run("cmd('game','seek')");
                } else if id == bowl.id() {
                    run("cmd('game','bowl')");
                } else if id == stop.id() {
                    run("cmd('game')");
                } else if let Some((m, _)) = works.iter().find(|w| w.1.id() == id) {
                    run(&format!("cmd('timer',{m})"));
                } else if id == no_timer.id() {
                    run("cmd('timer',0)");
                } else if id == tour.id() {
                    run("cmd('tour')");
                } else if id == shift.id() {
                    run("cmd('shift')");
                } else if id == unseen.id() {
                    save = true;
                    hide_from_capture(hwnd, unseen.is_checked());
                } else if id == every.id() {
                    save = true;
                    next.set_enabled(!every.is_checked());
                } else if id == football.id() {
                    run("cmd('ball','foot')");
                } else if id == tennis.id() {
                    run("cmd('ball','tennis')");
                } else if id == hoard.id() {
                    run("cmd('hoard')");
                } else if id == diary.id() {
                    run("cmd('hoard','diary')");
                } else if id == decorate.id() {
                    run("cmd('hoard','house')");
                } else if id == next.id() {
                    screen = (screen + 1) % screens().len().max(1);
                } else if id == quit.id() {
                    *flow = ControlFlow::Exit;
                } else if let Some(i) = moods.iter().position(|k| k.id() == id) {
                    (mood, save) = (i, true);
                    pick(&moods, i);
                    run(&format!("cmd('mode',{i})"));
                } else if let Some(i) = seasons.iter().position(|k| k.id() == id) {
                    (season, save) = (i, true);
                    pick(&seasons, i);
                    run(&format!("cmd('season',{i})"));
                } else if let Some(i) = volumes.iter().position(|k| k.id() == id) {
                    (volume, save) = (i, true);
                    pick(&volumes, i);
                    run(&format!("cmd('sound',{})", VOLUMES[i].1));
                } else if let Some(i) = coats.iter().position(|k| k.id() == id) {
                    (coat, save) = (i, true);
                    pick(&coats, i);
                    run(&format!("cmd('coat',{i})"));
                } else if let Some(i) = furs.iter().position(|k| k.id() == id) {
                    (fur, save) = (i, true);
                    pick(&furs, i);
                    run(&format!("cmd('fur',{i})"));
                }
                if save {
                    let on = |k: &CheckMenuItem| k.is_checked() as usize;
                    let all = [coat, VOLUMES[volume].1, on(&tricks), on(&pal), mood, fur, on(&every), on(&unseen), on(&house), season];
                    let _ = fs::write(&file, all.map(|n| n.to_string()).join(" "));
                }
            }
            Event::WindowEvent { event: WindowEvent::CloseRequested, .. } => *flow = ControlFlow::Exit,
            _ => {}
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    fn screen(l: i32, t: i32, r: i32, b: i32, bar: i32) -> MONITORINFO {
        let mut m: MONITORINFO = unsafe { mem::zeroed() };
        m.rcMonitor = RECT { left: l, top: t, right: r, bottom: b };
        m.rcWork = RECT { left: l, top: t, right: r, bottom: b - bar };
        m
    }

    #[test]
    fn start_with_windows_can_be_turned_on_and_off() {
        let name = "WicklingsTest";
        start_with_windows(name, true);
        let on = starts_with_windows(name);
        start_with_windows(name, false);
        assert!(on && !starts_with_windows(name));
    }

    #[test]
    fn only_numbers_are_kept() {
        let file = std::env::temp_dir().join(format!("wicklings-test-{}.txt", std::process::id()));
        keep(&file, "20261222 3 0 7 <b>x</b> -4 20261223 1 2 1", 6);
        let text = fs::read_to_string(&file).unwrap();
        let _ = fs::remove_file(&file);
        assert_eq!(text, "20261222 3 0 7 20261223 1");
    }

    #[test]
    fn two_screens_share_one_layout() {
        let list = [(0, screen(0, 0, 2560, 1440, 48)), (1, screen(-2560, 0, 0, 1440, 0))];
        let a = around(&list);
        assert_eq!((a.left, a.top, a.right, a.bottom), (-2560, 0, 2560, 1440));
        assert_eq!(
            layout(&list, &a, 1.0),
            "screens(-2560.0,0.0,[{n:0,x:2560.0,y:0.0,w:2560.0,h:1392.0},{n:1,x:0.0,y:0.0,w:2560.0,h:1439.0},]);"
        );
    }

    #[test]
    fn a_window_in_front_hides_the_edge_behind_it() {
        let w = |id, left, top, right, bottom| Win { id, r: RECT { left, top, right, bottom } };
        let area = RECT { left: -2560, top: 0, right: 2560, bottom: 1440 };
        let s = edges(&[w(1, -100, 100, 100, 900), w(2, -500, 300, 500, 900)], &area, 1.0);
        assert!(s.contains("{id:2,x:2060.0,y:300.0,w:1000.0,h:600.0,s:[[2060.0,2460.0],[2660.0,3060.0],]}"), "{s}");
    }
}
