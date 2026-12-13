package ir.barcode.billiard;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.view.WindowManager;
import android.webkit.*;
import androidx.webkit.WebViewAssetLoader;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;

public class MainActivity extends Activity {
  private WebView web;
  private String pending = "";

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    web = new WebView(this);
    setContentView(web);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setDatabaseEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
        .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return loader.shouldInterceptRequest(r.getUrl()); }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !"appassets.androidplatform.net".equals(r.getUrl().getHost()); }
    });
    web.setWebChromeClient(new WebChromeClient());
    web.addJavascriptInterface(new Api(), "Android");
    web.loadUrl("https://appassets.androidplatform.net/assets/index.html");
  }

  class Api {
    @JavascriptInterface public String read(String n) {
      try { return new String(Files.readAllBytes(new File(getFilesDir(), n).toPath()), StandardCharsets.UTF_8); } catch (Exception e) { return null; }
    }
    @JavascriptInterface public boolean write(String n, String t) {
      try {
        File tmp = new File(getFilesDir(), n + ".tmp");
        Files.write(tmp.toPath(), t.getBytes(StandardCharsets.UTF_8));
        return tmp.renameTo(new File(getFilesDir(), n));
      } catch (Exception e) { return false; }
    }
    @JavascriptInterface public void save(String name, String type, String text) {
      pending = text;
      startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type).putExtra(Intent.EXTRA_TITLE, name), 1);
    }
    @JavascriptInterface public void open(String type) {
      startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type), 2);
    }
    @JavascriptInterface public void zoom(final int p) { runOnUiThread(() -> web.getSettings().setTextZoom(p)); }
  }

  @Override protected void onActivityResult(int q, int r, Intent d) {
    String out = null;
    if (r == RESULT_OK && d != null && d.getData() != null) {
      Uri u = d.getData();
      try {
        if (q == 1) {
          try (OutputStream o = getContentResolver().openOutputStream(u, "wt")) { o.write(pending.getBytes(StandardCharsets.UTF_8)); }
          out = "ok";
        } else {
          try (InputStream in = getContentResolver().openInputStream(u)) {
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
            out = Base64.encodeToString(bo.toByteArray(), Base64.NO_WRAP);
          }
        }
      } catch (Exception e) { out = null; }
    }
    web.evaluateJavascript("window.__done && window.__done(" + (out == null ? "null" : "'" + out + "'") + ")", null);
  }

  @Override public void onBackPressed() { moveTaskToBack(true); }
}
