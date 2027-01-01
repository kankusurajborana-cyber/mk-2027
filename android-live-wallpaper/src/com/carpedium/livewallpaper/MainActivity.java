package com.carpedium.livewallpaper;

import android.app.Activity;
import android.app.WallpaperManager;
import android.content.ComponentName;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;
import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;

public class MainActivity extends Activity {
    private static final int REQ_PICK_IMAGE = 101;
    private static final int REQ_IMPORT_CONFIG = 102;
    private TextView statusView;
    private ClockConfigStore cfg;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        cfg = ClockConfigStore.load(this);
        handleDeepLink(getIntent());
        buildUI();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        handleDeepLink(intent);
        refreshStatus();
    }

    private void handleDeepLink(Intent intent) {
        if (intent == null || intent.getData() == null) return;
        Uri uri = intent.getData();
        String b64 = uri.getQueryParameter("c");
        if (b64 != null && !b64.isEmpty()) {
            if (ClockConfigStore.applyFromBase64(this, b64)) {
                cfg = ClockConfigStore.load(this);
                Toast.makeText(this, "Synced design from CARPEDIUM Web!", Toast.LENGTH_SHORT).show();
            }
        }
    }

    private void buildUI() {
        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(Color.parseColor("#090B14"));

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(52, 84, 52, 72);
        scroll.addView(root);

        TextView eyebrow = new TextView(this);
        eyebrow.setText("CARPEDIUM · ANDROID LIVE WALLPAPER");
        eyebrow.setTextColor(Color.parseColor("#A3E635"));
        eyebrow.setTextSize(11f);
        eyebrow.setTypeface(Typeface.MONOSPACE, Typeface.BOLD);
        root.addView(eyebrow);

        TextView title = new TextView(this);
        title.setText("Live Clock Wallpaper");
        title.setTextColor(Color.WHITE);
        title.setTextSize(28f);
        title.setTypeface(Typeface.SANS_SERIF, Typeface.BOLD);
        title.setPadding(0, 12, 0, 8);
        root.addView(title);

        TextView sub = new TextView(this);
        sub.setText("Set your live ticking CARPEDIUM clock directly onto your Android Lock Screen and Home Screen.");
        sub.setTextColor(Color.parseColor("#CBD5E1"));
        sub.setTextSize(13f);
        sub.setPadding(0, 0, 0, 32);
        root.addView(sub);

        // Primary 1-Tap Apply Button
        Button applyBtn = makeButton("SET ON LOCK SCREEN / HOME SCREEN", "#A3E635", "#090B14");
        applyBtn.setOnClickListener(v -> openAndroidLiveWallpaperPicker());
        root.addView(applyBtn);

        statusView = new TextView(this);
        statusView.setTextColor(Color.parseColor("#38BDF8"));
        statusView.setTextSize(12f);
        statusView.setTypeface(Typeface.MONOSPACE);
        statusView.setPadding(0, 24, 0, 28);
        refreshStatus();
        root.addView(statusView);

        // Quick Template Selector
        root.addView(sectionLabel("CLOCK STYLE"));
        String[][] templates = new String[][]{
            {"Lime Carbon M4", "auto-lime-carbon"},
            {"M4 Motorsport Gauge", "auto-m4-tachometer"},
            {"Classic Digital", "digital-classic"},
            {"Stacked Kinetic", "digital-stacked"},
            {"Analogue Minimal", "analogue-minimal"},
            {"Cyberpunk Neon", "neon-cyber"}
        };
        for (String[] t : templates) {
            Button b = makeButton(t[0], "#161B2E", "#F8FAFC");
            b.setOnClickListener(v -> {
                cfg.templateId = t[1];
                cfg.save(this);
                refreshStatus();
                Toast.makeText(this, "Selected: " + t[0], Toast.LENGTH_SHORT).show();
            });
            root.addView(b);
            addSpacer(root, 14);
        }

        // Quick Toggles
        root.addView(sectionLabel("FORMAT & ACCENT"));
        Button fmtBtn = makeButton("Toggle 12h / 24h Format", "#1E293B", "#38BDF8");
        fmtBtn.setOnClickListener(v -> {
            cfg.timeFormat = "24h".equals(cfg.timeFormat) ? "12h" : "24h";
            cfg.save(this);
            refreshStatus();
        });
        root.addView(fmtBtn);
        addSpacer(root, 14);

        Button secBtn = makeButton("Toggle Seconds Display", "#1E293B", "#C084FC");
        secBtn.setOnClickListener(v -> {
            cfg.showSeconds = !cfg.showSeconds;
            cfg.save(this);
            refreshStatus();
        });
        root.addView(secBtn);
        addSpacer(root, 24);

        // Photo & Config Import
        root.addView(sectionLabel("BACKGROUND & CARPEDIUM WEB SYNC"));
        Button pickPhotoBtn = makeButton("Pick Custom Photo from Gallery", "#162420", "#34D399");
        pickPhotoBtn.setOnClickListener(v -> {
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType("image/*");
            startActivityForResult(i, REQ_PICK_IMAGE);
        });
        root.addView(pickPhotoBtn);
        addSpacer(root, 14);

        Button resetBgBtn = makeButton("Use Built-in BMW M4 Lime Green", "#161B2E", "#A3E635");
        resetBgBtn.setOnClickListener(v -> {
            ClockConfigStore.clearCustomBackground(this);
            Toast.makeText(this, "Restored Lime Green BMW M4 background.", Toast.LENGTH_SHORT).show();
        });
        root.addView(resetBgBtn);
        addSpacer(root, 14);

        Button importCfgBtn = makeButton("Import carpedium-clock-config.json", "#1E162B", "#E879F9");
        importCfgBtn.setOnClickListener(v -> {
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType("*/*");
            startActivityForResult(i, REQ_IMPORT_CONFIG);
        });
        root.addView(importCfgBtn);

        setContentView(scroll);
    }

    private void openAndroidLiveWallpaperPicker() {
        try {
            Intent intent = new Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER);
            intent.putExtra(
                WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT,
                new ComponentName(this, CarpediumWallpaperService.class)
            );
            startActivity(intent);
        } catch (Exception e) {
            try {
                startActivity(new Intent(WallpaperManager.ACTION_LIVE_WALLPAPER_CHOOSER));
            } catch (Exception ex) {
                Toast.makeText(this, "Open Android Settings -> Wallpaper -> Live Wallpapers -> CARPEDIUM", Toast.LENGTH_LONG).show();
            }
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (resultCode != RESULT_OK || data == null || data.getData() == null) return;
        Uri uri = data.getData();

        if (requestCode == REQ_PICK_IMAGE) {
            try (InputStream in = getContentResolver().openInputStream(uri)) {
                if (in != null) {
                    ClockConfigStore.saveCustomBackground(this, in);
                    Toast.makeText(this, "Background updated! Tap Set on Lock/Home Screen.", Toast.LENGTH_SHORT).show();
                }
            } catch (Exception e) {
                Toast.makeText(this, "Could not load selected image.", Toast.LENGTH_SHORT).show();
            }
        } else if (requestCode == REQ_IMPORT_CONFIG) {
            try (InputStream in = getContentResolver().openInputStream(uri);
                 BufferedReader br = new BufferedReader(new InputStreamReader(in))) {
                StringBuilder sb = new StringBuilder();
                String line;
                while ((line = br.readLine()) != null) sb.append(line);
                if (ClockConfigStore.applyFromJsonString(this, sb.toString())) {
                    cfg = ClockConfigStore.load(this);
                    refreshStatus();
                    Toast.makeText(this, "Imported CARPEDIUM clock design!", Toast.LENGTH_SHORT).show();
                } else {
                    Toast.makeText(this, "Invalid config JSON.", Toast.LENGTH_SHORT).show();
                }
            } catch (Exception e) {
                Toast.makeText(this, "Failed to read config file.", Toast.LENGTH_SHORT).show();
            }
        }
    }

    private void refreshStatus() {
        if (statusView == null) return;
        statusView.setText("Active: " + cfg.templateId + " · " + cfg.timeFormat + " · Seconds: " + (cfg.showSeconds ? "ON" : "OFF"));
    }

    private TextView sectionLabel(String text) {
        TextView tv = new TextView(this);
        tv.setText(text);
        tv.setTextColor(Color.parseColor("#94A3B8"));
        tv.setTextSize(11f);
        tv.setTypeface(Typeface.MONOSPACE, Typeface.BOLD);
        tv.setPadding(0, 12, 0, 14);
        return tv;
    }

    private Button makeButton(String label, String bgHex, String fgHex) {
        Button b = new Button(this);
        b.setText(label);
        b.setTextColor(Color.parseColor(fgHex));
        b.setTextSize(13f);
        b.setAllCaps(false);
        b.setTypeface(Typeface.SANS_SERIF, Typeface.BOLD);
        b.setGravity(Gravity.CENTER);
        b.setPadding(32, 32, 32, 32);
        GradientDrawable gd = new GradientDrawable();
        gd.setColor(Color.parseColor(bgHex));
        gd.setCornerRadius(28f);
        gd.setStroke(2, Color.argb(40, 255, 255, 255));
        b.setBackground(gd);
        return b;
    }

    private void addSpacer(LinearLayout parent, int px) {
        View v = new View(this);
        v.setLayoutParams(new LinearLayout.LayoutParams(1, px));
        parent.addView(v);
    }
}
