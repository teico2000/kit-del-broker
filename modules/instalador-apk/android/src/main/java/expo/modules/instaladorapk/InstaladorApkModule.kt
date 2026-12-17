package expo.modules.instaladorapk

import android.content.Intent
import android.net.Uri
import androidx.core.content.FileProvider
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

/**
 * Abre el instalador de Android con un APK bajado a la caché de la app.
 * Fuera de Play Store, Android siempre pide que la persona toque "Instalar";
 * la primera vez, además, que permita instalar apps desde el Kit.
 */
class InstaladorApkModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("InstaladorApk")

    Function("instalar") { ruta: String ->
      val contexto = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      val archivo = File(Uri.parse(ruta).path ?: ruta)
      if (!archivo.exists()) throw IllegalArgumentException("No se encontró el archivo de la actualización.")
      val uri = FileProvider.getUriForFile(contexto, contexto.packageName + ".InstaladorApkProvider", archivo)
      val intent = Intent(Intent.ACTION_VIEW).apply {
        setDataAndType(uri, "application/vnd.android.package-archive")
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      contexto.startActivity(intent)
    }
  }
}
