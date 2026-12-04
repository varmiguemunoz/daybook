mod external_links;
mod main_window;
#[cfg(desktop)]
mod updates;

use tauri::App;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_opener::init())
    .plugin(tauri_plugin_dialog::init())
    .setup(|app| {
      enable_debug_logs(app)?;
      main_window::create(app)?;
      #[cfg(desktop)]
      updates::check_in_background(app)?;
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while running Sprintos");
}

fn enable_debug_logs(app: &App) -> tauri::Result<()> {
  if cfg!(debug_assertions) {
    let logger = tauri_plugin_log::Builder::default().level(log::LevelFilter::Info).build();
    app.handle().plugin(logger)?;
  }
  Ok(())
}
