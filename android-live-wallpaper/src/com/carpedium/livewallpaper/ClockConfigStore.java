package com.carpedium.livewallpaper;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;
import org.json.JSONObject;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

public class ClockConfigStore {
    private static final String PREFS = "carpedium_clock_prefs";
    public static final String CUSTOM_BG_FILE = "custom_wallpaper_bg.jpg";

    public String templateId = "auto-lime-carbon";
    public String timeFormat = "24h";
    public boolean showSeconds = true;
    public boolean showDate = true;
    public String timezone = "local";
    public float timeX = 50f;
    public float timeY = 22f;
    public float dateX = 50f;
    public float dateY = 13f;
    public float timeFontSize = 56f;
    public float dateFontSize = 13f;
    public String color = "#F8FAFC";
    public String secondaryColor = "#A3E635";
    public boolean shadow = true;
    public float vignette = 0.40f;

    public static ClockConfigStore load(Context ctx) {
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        ClockConfigStore cfg = new ClockConfigStore();
        cfg.templateId = sp.getString("templateId", cfg.templateId);
        cfg.timeFormat = sp.getString("timeFormat", cfg.timeFormat);
        cfg.showSeconds = sp.getBoolean("showSeconds", cfg.showSeconds);
        cfg.showDate = sp.getBoolean("showDate", cfg.showDate);
        cfg.timezone = sp.getString("timezone", cfg.timezone);
        cfg.timeX = sp.getFloat("timeX", cfg.timeX);
        cfg.timeY = sp.getFloat("timeY", cfg.timeY);
        cfg.dateX = sp.getFloat("dateX", cfg.dateX);
        cfg.dateY = sp.getFloat("dateY", cfg.dateY);
        cfg.timeFontSize = sp.getFloat("timeFontSize", cfg.timeFontSize);
        cfg.dateFontSize = sp.getFloat("dateFontSize", cfg.dateFontSize);
        cfg.color = sp.getString("color", cfg.color);
        cfg.secondaryColor = sp.getString("secondaryColor", cfg.secondaryColor);
        cfg.shadow = sp.getBoolean("shadow", cfg.shadow);
        cfg.vignette = sp.getFloat("vignette", cfg.vignette);
        return cfg;
    }

    public void save(Context ctx) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit()
            .putString("templateId", templateId)
            .putString("timeFormat", timeFormat)
            .putBoolean("showSeconds", showSeconds)
            .putBoolean("showDate", showDate)
            .putString("timezone", timezone)
            .putFloat("timeX", timeX)
            .putFloat("timeY", timeY)
            .putFloat("dateX", dateX)
            .putFloat("dateY", dateY)
            .putFloat("timeFontSize", timeFontSize)
            .putFloat("dateFontSize", dateFontSize)
            .putString("color", color)
            .putString("secondaryColor", secondaryColor)
            .putBoolean("shadow", shadow)
            .putFloat("vignette", vignette)
            .apply();
    }

    public static boolean applyFromJsonString(Context ctx, String rawJson) {
        try {
            JSONObject root = new JSONObject(rawJson);
            JSONObject design = root.has("design") ? root.getJSONObject("design") : root;
            JSONObject clock = design.has("clock") ? design.getJSONObject("clock") : design;

            ClockConfigStore cfg = load(ctx);
            if (clock.has("templateId")) cfg.templateId = clock.getString("templateId");
            if (clock.has("timeFormat")) cfg.timeFormat = clock.getString("timeFormat");
            if (clock.has("showSeconds")) cfg.showSeconds = clock.getBoolean("showSeconds");
            if (clock.has("showDate")) cfg.showDate = clock.getBoolean("showDate");
            if (clock.has("timezone")) cfg.timezone = clock.getString("timezone");
            if (clock.has("timeX")) cfg.timeX = (float) clock.getDouble("timeX");
            if (clock.has("timeY")) cfg.timeY = (float) clock.getDouble("timeY");
            if (clock.has("dateX")) cfg.dateX = (float) clock.getDouble("dateX");
            if (clock.has("dateY")) cfg.dateY = (float) clock.getDouble("dateY");
            if (clock.has("timeFontSize")) cfg.timeFontSize = (float) clock.getDouble("timeFontSize");
            if (clock.has("dateFontSize")) cfg.dateFontSize = (float) clock.getDouble("dateFontSize");
            if (clock.has("color")) cfg.color = clock.getString("color");
            if (clock.has("secondaryColor")) cfg.secondaryColor = clock.getString("secondaryColor");
            if (clock.has("shadow")) cfg.shadow = clock.getBoolean("shadow");
            if (design.has("vignette")) cfg.vignette = (float) design.getDouble("vignette");
            cfg.save(ctx);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    public static boolean applyFromBase64(Context ctx, String b64) {
        try {
            byte[] decoded = Base64.decode(b64, Base64.URL_SAFE | Base64.NO_WRAP);
            return applyFromJsonString(ctx, new String(decoded, StandardCharsets.UTF_8));
        } catch (Exception e) {
            return false;
        }
    }

    public static void saveCustomBackground(Context ctx, InputStream in) throws Exception {
        File outFile = new File(ctx.getFilesDir(), CUSTOM_BG_FILE);
        try (FileOutputStream fos = new FileOutputStream(outFile)) {
            byte[] buf = new byte[8192];
            int len;
            while ((len = in.read(buf)) > 0) {
                fos.write(buf, 0, len);
            }
        }
    }

    public static void clearCustomBackground(Context ctx) {
        File f = new File(ctx.getFilesDir(), CUSTOM_BG_FILE);
        if (f.exists()) f.delete();
    }

    public static Bitmap loadBackgroundBitmap(Context ctx) {
        File f = new File(ctx.getFilesDir(), CUSTOM_BG_FILE);
        if (f.exists()) {
            Bitmap custom = BitmapFactory.decodeFile(f.getAbsolutePath());
            if (custom != null) return custom;
        }
        return BitmapFactory.decodeResource(ctx.getResources(), R.drawable.bmw_m4_lime);
    }
}
