# Keep Kotlin JavascriptInterface bridge methods intact in release builds
-keepclassmembers class com.skylinezero.game.MainActivity$SkylineAndroidBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes *Annotation*
