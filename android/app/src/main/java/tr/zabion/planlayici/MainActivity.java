package tr.zabion.planlayici;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.*;
import java.io.IOException;

public class MainActivity extends Activity {
    private ValueCallback<Uri[]> dosya;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (Build.VERSION.SDK_INT >= 33)
            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 1);
        final String host = BuildConfig.SAHIP + ".github.io";
        WebView w = new WebView(this);
        w.setFitsSystemWindows(true);
        w.getSettings().setJavaScriptEnabled(true);
        w.getSettings().setDomStorageEnabled(true);
        w.addJavascriptInterface(new Object() {
            @JavascriptInterface
            public void kur(String liste) { Zamanlayici.kaydet(getApplicationContext(), liste); }
        }, "ZB");
        w.setWebViewClient(new WebViewClient() {
            // Panel dosyaları uygulamanın içinden verilir, internetsiz açılır
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                String yol = u.getPath();
                if (!host.equals(u.getHost()) || yol == null || !yol.startsWith("/planlayici/")) return null;
                try {
                    String tur = yol.endsWith(".js") ? "text/javascript" : "text/html";
                    return new WebResourceResponse(tur, "utf-8", getAssets().open(yol.substring(1)));
                } catch (IOException e) { return null; }
            }
            // Uygulamanın içinde yalnız panel açılır
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !host.equals(r.getUrl().getHost());
            }
        });
        w.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> c, FileChooserParams p) {
                if (dosya != null) dosya.onReceiveValue(null);
                dosya = c;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE);
                try { startActivityForResult(i, 2); }
                catch (Exception e) { dosya = null; return false; }
                return true;
            }
        });
        setContentView(w);
        w.loadUrl("https://" + host + "/planlayici/panel.html");
    }

    @Override
    protected void onActivityResult(int kod, int sonuc, Intent d) {
        if (kod == 2 && dosya != null) {
            dosya.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(sonuc, d));
            dosya = null;
        }
    }
}
