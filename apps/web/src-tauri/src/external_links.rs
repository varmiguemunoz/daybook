use tauri::webview::{NewWindowFeatures, NewWindowResponse};
use tauri::{AppHandle, Runtime, Url};
use tauri_plugin_opener::OpenerExt;

pub fn open_in_browser<R: Runtime>(
  app: AppHandle<R>,
) -> impl Fn(Url, NewWindowFeatures) -> NewWindowResponse<R> + Send + 'static {
  move |url, _features| {
    if let Err(error) = app.opener().open_url(url.as_str(), None::<&str>) {
      log::warn!("could not open {url} in the browser: {error}");
    }
    NewWindowResponse::Deny
  }
}
