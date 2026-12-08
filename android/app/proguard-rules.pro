# Keep generic type signatures & annotations for Retrofit + Gson + Coroutines
-keepattributes Signature, Exceptions, InnerClasses, EnclosingMethod, *Annotation*, Deprecated, SourceFile, LineNumberTable

# Keep all LaundryKu Retrofit/Gson DTOs & API interfaces intact
-keep class com.umc.laundryku.data.** { *; }

# Gson rules
-keep class com.google.gson.** { *; }
-keep class * extends com.google.gson.TypeAdapter
-keep class * extends com.google.gson.reflect.TypeToken

# Retrofit 2 & OkHttp 4 rules
-keepclassmembers,allowshrinking,allowobfuscation interface * {
    @retrofit2.http.* <methods>;
}
-keep,allowobfuscation,allowshrinking interface retrofit2.Call
-keep,allowobfuscation,allowshrinking class retrofit2.Response
-keep,allowobfuscation,allowshrinking class kotlin.coroutines.Continuation
-dontwarn retrofit2.**
-dontwarn okhttp3.**
-dontwarn okio.**
-dontwarn org.codehaus.mojo.animal_sniffer.IgnoreJRERequirement
-dontwarn javax.annotation.**

# Android Credential Manager + Google Sign-In ID Token
-keep class androidx.credentials.** { *; }
-keep class com.google.android.libraries.identity.googleid.** { *; }
-dontwarn androidx.credentials.**

# ZXing QR generator
-keep class com.google.zxing.** { *; }
