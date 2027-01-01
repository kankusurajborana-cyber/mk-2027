package com.carpedium.livewallpaper;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.os.Handler;
import android.os.Looper;
import android.service.wallpaper.WallpaperService;
import android.view.SurfaceHolder;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

public class CarpediumWallpaperService extends WallpaperService {
    @Override
    public Engine onCreateEngine() {
        return new CarpediumEngine();
    }

    private class CarpediumEngine extends Engine {
        private final Handler handler = new Handler(Looper.getMainLooper());
        private boolean visible = false;
        private Bitmap cachedBg = null;
        private long lastBgCheckMs = 0L;

        private final Runnable drawRunner = new Runnable() {
            @Override
            public void run() {
                drawFrame();
                if (visible) {
                    ClockConfigStore cfg = ClockConfigStore.load(CarpediumWallpaperService.this);
                    handler.postDelayed(this, cfg.showSeconds ? 1000L : 10000L);
                }
            }
        };

        @Override
        public void onVisibilityChanged(boolean isVisible) {
            visible = isVisible;
            handler.removeCallbacks(drawRunner);
            if (visible) {
                cachedBg = null;
                handler.post(drawRunner);
            }
        }

        @Override
        public void onSurfaceChanged(SurfaceHolder holder, int format, int width, int height) {
            super.onSurfaceChanged(holder, format, width, height);
            handler.post(drawRunner);
        }

        @Override
        public void onSurfaceDestroyed(SurfaceHolder holder) {
            super.onSurfaceDestroyed(holder);
            visible = false;
            handler.removeCallbacks(drawRunner);
        }

        private void drawFrame() {
            SurfaceHolder holder = getSurfaceHolder();
            Canvas canvas = null;
            try {
                canvas = holder.lockCanvas();
                if (canvas == null) return;

                int w = canvas.getWidth();
                int h = canvas.getHeight();
                ClockConfigStore cfg = ClockConfigStore.load(CarpediumWallpaperService.this);

                long nowMs = System.currentTimeMillis();
                if (cachedBg == null || nowMs - lastBgCheckMs > 5000L) {
                    cachedBg = ClockConfigStore.loadBackgroundBitmap(CarpediumWallpaperService.this);
                    lastBgCheckMs = nowMs;
                }

                // 1. Background cover-crop
                canvas.drawColor(Color.parseColor("#090B14"));
                if (cachedBg != null) {
                    float scaleX = (float) w / cachedBg.getWidth();
                    float scaleY = (float) h / cachedBg.getHeight();
                    float scale = Math.max(scaleX, scaleY);
                    float dx = (w - cachedBg.getWidth() * scale) * 0.5f;
                    float dy = (h - cachedBg.getHeight() * scale) * 0.5f;
                    Matrix m = new Matrix();
                    m.setScale(scale, scale);
                    m.postTranslate(dx, dy);
                    Paint bgPaint = new Paint(Paint.FILTER_BITMAP_FLAG);
                    canvas.drawBitmap(cachedBg, m, bgPaint);
                }

                // 2. Vignette for readability
                if (cfg.vignette > 0.01f) {
                    int edgeAlpha = Math.min(230, Math.round(cfg.vignette * 255f));
                    Paint vigPaint = new Paint();
                    vigPaint.setShader(new RadialGradient(
                        w * 0.5f,
                        h * 0.5f,
                        h * 0.72f,
                        new int[]{Color.TRANSPARENT, Color.argb(edgeAlpha, 0, 0, 0)},
                        new float[]{0.35f, 1.0f},
                        Shader.TileMode.CLAMP
                    ));
                    canvas.drawRect(0, 0, w, h, vigPaint);
                }

                // 3. Time & Date Calculations
                TimeZone tz = (!"local".equals(cfg.timezone) && cfg.timezone != null && !cfg.timezone.isEmpty())
                    ? TimeZone.getTimeZone(cfg.timezone)
                    : TimeZone.getDefault();
                Calendar cal = Calendar.getInstance(tz);
                Date now = cal.getTime();

                int h24 = cal.get(Calendar.HOUR_OF_DAY);
                int h12 = h24 % 12 == 0 ? 12 : h24 % 12;
                int mins = cal.get(Calendar.MINUTE);
                int secs = cal.get(Calendar.SECOND);

                String hh = String.format(Locale.US, "%02d", "12h".equals(cfg.timeFormat) ? h12 : h24);
                String mm = String.format(Locale.US, "%02d", mins);
                String ss = String.format(Locale.US, "%02d", secs);
                String period = "12h".equals(cfg.timeFormat) ? (h24 >= 12 ? "PM" : "AM") : "";

                int primaryCol = safeColor(cfg.color, Color.WHITE);
                int accentCol = safeColor(cfg.secondaryColor, Color.parseColor("#A3E635"));
                float scale = w / 320f;
                float tx = (cfg.timeX / 100f) * w;
                float ty = (cfg.timeY / 100f) * h;
                float dx = (cfg.dateX / 100f) * w;
                float dy = (cfg.dateY / 100f) * h;
                float tSize = cfg.timeFontSize * scale;
                float dSize = cfg.dateFontSize * scale;

                Paint timePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
                timePaint.setColor(primaryCol);
                timePaint.setTextAlign(Paint.Align.CENTER);
                timePaint.setTypeface(Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD));
                if (cfg.shadow) {
                    int shadowCol = cfg.templateId.startsWith("neon") ? accentCol : Color.argb(200, 0, 0, 0);
                    timePaint.setShadowLayer(18f * scale * 0.25f, 0f, 4f * scale * 0.25f, shadowCol);
                }

                // 4. Draw Template
                if ("analogue-minimal".equals(cfg.templateId) || "analogue-chronograph".equals(cfg.templateId)) {
                    float rad = 64f * scale;
                    Paint circleFill = new Paint(Paint.ANTI_ALIAS_FLAG);
                    circleFill.setColor(Color.argb(140, 9, 11, 20));
                    canvas.drawCircle(tx, ty, rad, circleFill);

                    Paint bezel = new Paint(Paint.ANTI_ALIAS_FLAG);
                    bezel.setStyle(Paint.Style.STROKE);
                    bezel.setStrokeWidth(2.5f * scale);
                    bezel.setColor(accentCol);
                    canvas.drawCircle(tx, ty, rad, bezel);

                    Paint tickPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
                    for (int i = 0; i < 12; i++) {
                        double ang = Math.toRadians(i * 30.0 - 90.0);
                        tickPaint.setColor(primaryCol);
                        tickPaint.setStrokeWidth(2.2f * scale);
                        canvas.drawLine(
                            (float) (tx + Math.cos(ang) * rad * 0.78),
                            (float) (ty + Math.sin(ang) * rad * 0.78),
                            (float) (tx + Math.cos(ang) * rad * 0.93),
                            (float) (ty + Math.sin(ang) * rad * 0.93),
                            tickPaint
                        );
                    }

                    Paint handPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
                    handPaint.setStrokeCap(Paint.Cap.ROUND);

                    double hAng = Math.toRadians(((h12 % 12) + mins / 60.0) * 30.0 - 90.0);
                    handPaint.setColor(primaryCol);
                    handPaint.setStrokeWidth(4f * scale);
                    canvas.drawLine(tx, ty, (float) (tx + Math.cos(hAng) * rad * 0.5), (float) (ty + Math.sin(hAng) * rad * 0.5), handPaint);

                    double mAng = Math.toRadians((mins + secs / 60.0) * 6.0 - 90.0);
                    handPaint.setStrokeWidth(2.5f * scale);
                    canvas.drawLine(tx, ty, (float) (tx + Math.cos(mAng) * rad * 0.72), (float) (ty + Math.sin(mAng) * rad * 0.72), handPaint);

                    if (cfg.showSeconds) {
                        double sAng = Math.toRadians(secs * 6.0 - 90.0);
                        handPaint.setColor(accentCol);
                        handPaint.setStrokeWidth(1.5f * scale);
                        canvas.drawLine(tx, ty, (float) (tx + Math.cos(sAng) * rad * 0.8), (float) (ty + Math.sin(sAng) * rad * 0.8), handPaint);
                    }
                } else if ("auto-m4-tachometer".equals(cfg.templateId) || "neon-hud-ring".equals(cfg.templateId)) {
                    boolean isAuto = "auto-m4-tachometer".equals(cfg.templateId);
                    float rad = 68f * scale;
                    Paint bgCirc = new Paint(Paint.ANTI_ALIAS_FLAG);
                    bgCirc.setColor(Color.argb(165, 7, 10, 18));
                    canvas.drawCircle(tx, ty, rad, bgCirc);

                    Paint track = new Paint(Paint.ANTI_ALIAS_FLAG);
                    track.setStyle(Paint.Style.STROKE);
                    track.setStrokeCap(Paint.Cap.ROUND);
                    track.setStrokeWidth(5f * scale);
                    track.setColor(Color.argb(45, 255, 255, 255));
                    RectF oval = new RectF(tx - rad * 0.9f, ty - rad * 0.9f, tx + rad * 0.9f, ty + rad * 0.9f);
                    float startA = isAuto ? 135f : -90f;
                    float sweepA = isAuto ? 270f : 360f;
                    canvas.drawArc(oval, startA, sweepA, false, track);

                    track.setColor(accentCol);
                    float frac = cfg.showSeconds ? (secs / 60f) : (mins / 60f);
                    canvas.drawArc(oval, startA, sweepA * Math.max(0.05f, frac), false, track);

                    if (isAuto) {
                        float bw = 14f * scale;
                        float bh = 2.5f * scale;
                        Paint mPaint = new Paint();
                        mPaint.setColor(Color.parseColor("#38BDF8"));
                        canvas.drawRect(tx - bw * 1.5f, ty - rad * 0.48f, tx - bw * 0.5f, ty - rad * 0.48f + bh, mPaint);
                        mPaint.setColor(Color.parseColor("#1D4ED8"));
                        canvas.drawRect(tx - bw * 0.5f, ty - rad * 0.48f, tx + bw * 0.5f, ty - rad * 0.48f + bh, mPaint);
                        mPaint.setColor(Color.parseColor("#FB7185"));
                        canvas.drawRect(tx + bw * 0.5f, ty - rad * 0.48f, tx + bw * 1.5f, ty - rad * 0.48f + bh, mPaint);
                    }

                    timePaint.setTextSize(tSize * 0.72f);
                    canvas.drawText(hh + ":" + mm, tx, ty + tSize * 0.18f, timePaint);
                    if (cfg.showSeconds || !period.isEmpty()) {
                        Paint subP = new Paint(Paint.ANTI_ALIAS_FLAG);
                        subP.setColor(accentCol);
                        subP.setTextAlign(Paint.Align.CENTER);
                        subP.setTextSize(12f * scale);
                        String sub = (cfg.showSeconds ? ":" + ss : "") + (period.isEmpty() ? "" : " " + period);
                        canvas.drawText(sub.trim(), tx, ty + 28f * scale, subP);
                    }
                } else if ("digital-stacked".equals(cfg.templateId)) {
                    timePaint.setTextSize(tSize);
                    float lineH = tSize * 0.9f;
                    canvas.drawText(hh, tx, ty - lineH * 0.25f, timePaint);
                    canvas.drawText(mm, tx, ty + lineH * 0.75f, timePaint);
                } else {
                    String main = hh + ":" + mm + (cfg.showSeconds ? ":" + ss : "") + (period.isEmpty() ? "" : " " + period);
                    timePaint.setTextSize(tSize);
                    canvas.drawText(main, tx, ty, timePaint);

                    if ("auto-lime-carbon".equals(cfg.templateId)) {
                        Paint bar = new Paint(Paint.ANTI_ALIAS_FLAG);
                        bar.setColor(accentCol);
                        float bw = Math.max(timePaint.measureText(main), 140f * scale);
                        canvas.drawRect(tx - bw * 0.5f, ty + tSize * 0.22f, tx + bw * 0.5f, ty + tSize * 0.22f + 3f * scale, bar);
                    }
                }

                // 5. Draw Independent Date
                if (cfg.showDate) {
                    SimpleDateFormat dateFmt = new SimpleDateFormat("EEEE · MMM dd · yyyy", Locale.US);
                    dateFmt.setTimeZone(tz);
                    Paint datePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
                    datePaint.setColor(accentCol);
                    datePaint.setTextAlign(Paint.Align.CENTER);
                    datePaint.setTextSize(dSize);
                    datePaint.setTypeface(Typeface.create(Typeface.MONOSPACE, Typeface.BOLD));
                    if (cfg.shadow) {
                        datePaint.setShadowLayer(12f * scale * 0.25f, 0f, 2f * scale * 0.25f, Color.BLACK);
                    }
                    canvas.drawText(dateFmt.format(now).toUpperCase(Locale.US), dx, dy, datePaint);
                }
            } finally {
                if (canvas != null) {
                    holder.unlockCanvasAndPost(canvas);
                }
            }
        }

        private int safeColor(String hex, int fallback) {
            try {
                return Color.parseColor(hex);
            } catch (Exception e) {
                return fallback;
            }
        }
    }
}
