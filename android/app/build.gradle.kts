plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val syncReactAssets by tasks.registering(Sync::class) {
    description = "Syncs the React Vite production build (frontend/dist) into Android assets/www"
    from(file("../../frontend/dist"))
    into(file("src/main/assets/www"))
    doFirst {
        val distDir = file("../../frontend/dist")
        if (!distDir.exists() || distDir.listFiles()?.isEmpty() != false) {
            throw GradleException("frontend/dist is missing or empty. Run 'npm run build' in frontend/ first.")
        }
    }
}

tasks.named("preBuild") {
    dependsOn(syncReactAssets)
}

android {
    namespace = "com.ziv.assistant"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.ziv.assistant"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "0.2.0-phase2"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        buildConfig = true
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("com.google.android.material:material:1.12.0")
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("androidx.security:security-crypto:1.1.0-alpha06")

    testImplementation("junit:junit:4.13.2")
}
