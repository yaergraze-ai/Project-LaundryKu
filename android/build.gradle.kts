plugins {
    id("com.android.application") version "8.7.3" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.0.21" apply false
}

val extBuild = System.getenv("LAUNDRYKU_BUILD_DIR")
if (!extBuild.isNullOrBlank()) {
    allprojects {
        layout.buildDirectory.set(file("$extBuild/${project.name}"))
    }
}
