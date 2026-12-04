use tauri::{App, AppHandle};
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons};
use tauri_plugin_updater::{Update, UpdaterExt};

pub fn check_in_background(app: &App) -> tauri::Result<()> {
  app.handle().plugin(tauri_plugin_updater::Builder::new().build())?;
  let handle = app.handle().clone();
  tauri::async_runtime::spawn(async move {
    if let Err(error) = offer_available_update(handle).await {
      log::warn!("update check failed: {error}");
    }
  });
  Ok(())
}

async fn offer_available_update(app: AppHandle) -> tauri_plugin_updater::Result<()> {
  if let Some(update) = app.updater()?.check().await? {
    ask_to_install(app, update);
  }
  Ok(())
}

fn ask_to_install(app: AppHandle, update: Update) {
  let message = format!("Sprintos {} is ready to install. The app will restart when it finishes.", update.version);
  let buttons = MessageDialogButtons::OkCancelCustom("Install and restart".into(), "Later".into());
  app.dialog().message(message).title("Update available").buttons(buttons).show(move |accepted| {
    if accepted {
      install_and_restart(app, update);
    }
  });
}

fn install_and_restart(app: AppHandle, update: Update) {
  tauri::async_runtime::spawn(async move {
    match update.download_and_install(|_, _| {}, || {}).await {
      Ok(()) => app.restart(),
      Err(error) => log::error!("update install failed: {error}"),
    }
  });
}
