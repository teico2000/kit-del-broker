import { requireNativeModule } from 'expo';

/** Módulo nativo propio (Android): abre el instalador con el APK nuevo. Ver android/. */
type InstaladorApk = { instalar(rutaArchivo: string): void };

export default requireNativeModule<InstaladorApk>('InstaladorApk');
