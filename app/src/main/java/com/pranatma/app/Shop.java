package com.pranatma.app;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.os.Handler;
import android.os.Looper;
import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClient.BillingResponseCode;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * One purchase, made once: every path, for life. Google Play takes the payment and remembers the owner.
 * The app talks only to the Play Store app on the same phone. It first asks when someone opens the paths.
 * From then on it checks quietly at each visit, so a slow payment or an unconfirmed purchase is never lost.
 */
final class Shop {
    /** The product to create in Play Console. It can never be renamed there. */
    static final String LIFETIME = "lifetime_paths";
    interface News { void tell(boolean owned, String price, String note); }

    private final Activity activity;
    private final SharedPreferences kept;
    private final News news;
    private BillingClient play;
    private ProductDetails product;
    private String price = "";
    private boolean connecting, closed;
    private String next = "";
    private int answer;
    private final Set<String> confirming = new HashSet<>();
    private final Handler later = new Handler(Looper.getMainLooper());

    Shop(Activity activity, News news) {
        this.activity = activity;
        this.news = news;
        kept = activity.getSharedPreferences("shop", Context.MODE_PRIVATE);
    }

    boolean owned() { return kept.getBoolean("owned", false); }

    /** Call on the main thread. "look" asks quietly, "restore" says what it found, "buy" opens Google Play's own sheet, "check" only speaks up about news. */
    void act(String action) {
        if (closed || !List.of("look", "buy", "restore", "check").contains(action)) return;
        boolean checking = "check".equals(action);
        if (checking && !kept.getBoolean("visited", false) && !owned()) return;
        // Google Play cannot sell to the preview build, so there the button only opens and closes the paths.
        if ((activity.getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            if (checking) return;
            if ("buy".equals(action)) kept.edit().putBoolean("owned", true).apply();
            else if ("restore".equals(action)) kept.edit().putBoolean("owned", false).apply();
            price = "test build, no charge";
            say("preview");
            return;
        }
        if (!checking && !kept.getBoolean("visited", false)) kept.edit().putBoolean("visited", true).apply();
        if (play == null) play = BillingClient.newBuilder(activity)
                .setListener((result, purchases) -> onUi(() -> bought(result, purchases)))
                .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                .enableAutoServiceReconnection()
                .build();
        if (play.isReady()) { proceed(action); return; }
        // A tap while Google Play is still answering waits its turn. A quiet check never replaces it.
        if (!checking || next.isEmpty()) next = action;
        if (connecting) return;
        connecting = true;
        play.startConnection(new BillingClientStateListener() {
            @Override public void onBillingSetupFinished(BillingResult result) {
                onUi(() -> {
                    connecting = false;
                    String wish = next;
                    next = "";
                    if (wish.isEmpty()) return;
                    if (result.getResponseCode() == BillingResponseCode.OK) proceed(wish);
                    else if (!"check".equals(wish)) say("offline");
                });
            }
            @Override public void onBillingServiceDisconnected() { onUi(() -> connecting = false); }
        });
    }

    private void proceed(String action) {
        if ("buy".equals(action) && product != null) { buy(); return; }
        boolean checking = "check".equals(action);
        int asked = answer;
        play.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(),
                (result, purchases) -> onUi(() -> {
                    // A purchase finished while this was on its way is newer than this answer.
                    if (asked != answer) { if (!checking) find(""); return; }
                    if (checking && result.getResponseCode() != BillingResponseCode.OK) return;
                    boolean before = owned();
                    // Without a clear answer the last known one stands, so a purchase works on a plane.
                    if (result.getResponseCode() != BillingResponseCode.OK) { say("offline"); return; }
                    String note = settle(purchases, true);
                    if (checking) { if (before != owned() || !note.isEmpty()) say(note); return; }
                    if (note.isEmpty() && !owned() && "restore".equals(action)) note = "empty";
                    find(note);
                }));
    }

    private void find(String note) {
        if (product != null) { say(note); return; }
        play.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(List.of(
                QueryProductDetailsParams.Product.newBuilder().setProductId(LIFETIME)
                        .setProductType(BillingClient.ProductType.INAPP).build())).build(),
                (result, found) -> onUi(() -> {
                    for (ProductDetails item : found.getProductDetailsList()) {
                        ProductDetails.OneTimePurchaseOfferDetails offer = item.getOneTimePurchaseOfferDetails();
                        if (!LIFETIME.equals(item.getProductId()) || offer == null) continue;
                        product = item;
                        price = offer.getFormattedPrice();
                    }
                    if (!note.isEmpty()) say(note);
                    else if (result.getResponseCode() != BillingResponseCode.OK) say("offline");
                    else say(product == null && !owned() ? "soon" : "");
                }));
    }

    private void buy() {
        BillingFlowParams.ProductDetailsParams.Builder item = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(product);
        ProductDetails.OneTimePurchaseOfferDetails offer = product.getOneTimePurchaseOfferDetails();
        if (offer != null && offer.getOfferToken() != null) item.setOfferToken(offer.getOfferToken());
        BillingResult opened = play.launchBillingFlow(activity,
                BillingFlowParams.newBuilder().setProductDetailsParamsList(List.of(item.build())).build());
        if (opened.getResponseCode() == BillingResponseCode.ITEM_ALREADY_OWNED) proceed("restore");
        else say(opened.getResponseCode() == BillingResponseCode.OK ? "" : "offline");
    }

    private void bought(BillingResult result, List<Purchase> purchases) {
        int code = result.getResponseCode();
        answer++;
        if (code == BillingResponseCode.OK && purchases != null) say(settle(purchases, false));
        else if (code == BillingResponseCode.ITEM_ALREADY_OWNED) proceed("restore");
        else say(code == BillingResponseCode.USER_CANCELED ? "" : "offline");
    }

    /** Remembers ownership. `complete` means this is everything the account owns, so a refund closes the paths again. */
    private String settle(List<Purchase> purchases, boolean complete) {
        boolean mine = false, waiting = false;
        for (Purchase purchase : purchases) {
            if (!purchase.getProducts().contains(LIFETIME)) continue;
            if (purchase.getPurchaseState() == Purchase.PurchaseState.PENDING) waiting = true;
            if (purchase.getPurchaseState() != Purchase.PurchaseState.PURCHASED) continue;
            mine = true;
            if (!purchase.isAcknowledged() && confirming.add(purchase.getPurchaseToken())) confirm(purchase.getPurchaseToken(), 1);
        }
        if (mine || complete) kept.edit().putBoolean("owned", mine).apply();
        return waiting && !mine ? "pending" : "";
    }

    /** Google refunds a purchase that is not acknowledged within three days. Three tries now, then again at every visit. */
    private void confirm(String token, int attempt) {
        play.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder().setPurchaseToken(token).build(), result -> onUi(() -> {
            if (result.getResponseCode() == BillingResponseCode.OK || attempt == 3) confirming.remove(token);
            else later.postDelayed(() -> confirm(token, attempt + 1), attempt * 4000L);
        }));
    }

    private void say(String note) { if (!closed) news.tell(owned(), price, note); }

    private void onUi(Runnable work) { activity.runOnUiThread(() -> { if (!closed) work.run(); }); }

    void close() {
        closed = true;
        later.removeCallbacksAndMessages(null);
        if (play != null) play.endConnection();
    }
}
