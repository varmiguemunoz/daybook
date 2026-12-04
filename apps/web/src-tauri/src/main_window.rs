use tauri::webview::DownloadEvent;
use tauri::{App, Manager, Runtime, Webview, WebviewWindowBuilder};

use crate::external_links;

pub fn create(app: &App) -> tauri::Result<()> {
  let config = &app.config().app.windows[0];
  let builder = WebviewWindowBuilder::from_config(app.handle(), config)?
    .on_new_window(external_links::open_in_browser(app.handle().clone()))
    .on_download(save_to_downloads_folder);
  with_browser_user_agent(builder).build()?;
  Ok(())
}

fn save_to_downloads_folder<R: Runtime>(_webview: Webview<R>, _event: DownloadEvent<'_>) -> bool {
  true
}

#[cfg(target_os = "macos")]
const SAFARI_USER_AGENT: &str =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Safari/605.1.15";

#[cfg(target_os = "macos")]
fn with_browser_user_agent<'a, R: Runtime, M: Manager<R>>(
  builder: WebviewWindowBuilder<'a, R, M>,
) -> WebviewWindowBuilder<'a, R, M> {
  builder.user_agent(SAFARI_USER_AGENT)
}

#[cfg(not(target_os = "macos"))]
fn with_browser_user_agent<'a, R: Runtime, M: Manager<R>>(
  builder: WebviewWindowBuilder<'a, R, M>,
) -> WebviewWindowBuilder<'a, R, M> {
  builder
}
