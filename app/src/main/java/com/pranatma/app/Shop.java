package com.pranatma.app;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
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
import java.util.List;

/**
 * One purchase, made once: every path, for life. Google Play takes the payment and remembers the owner.
 * The app talks only to the Play Store app on the same phone, and only after someone opens the paths.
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

    Shop(Activity activity, News news) {
        this.activity = activity;
        this.news = news;
        kept = activity.getSharedPreferences("shop", Context.MODE_PRIVATE);
    }

    boolean owned() { return kept.getBoolean("owned", false); }

    /** Call on the main thread. "look" asks quietly, "restore" says what it found, "buy" opens Google Play's own sheet. */
    void act(String action) {
        if (closed || !List.of("look", "buy", "restore").contains(action)) return;
        // Google Play cannot sell to the preview build, so there the button only opens and closes the paths.
        if ((activity.getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            if ("buy".equals(action)) kept.edit().putBoolean("owned", true).apply();
            else if ("restore".equals(action)) kept.edit().putBoolean("owned", false).apply();
            price = "test build, no charge";
            say("preview");
            return;
        }
        if (play == null) play = BillingClient.newBuilder(activity)
                .setListener((result, purchases) -> onUi(() -> bought(result, purchases)))
                .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                .enableAutoServiceReconnection()
                .build();
        if (play.isReady()) { proceed(action); return; }
        if (connecting) return;
        connecting = true;
        play.startConnection(new BillingClientStateListener() {
            @Override public void onBillingSetupFinished(BillingResult result) {
                onUi(() -> {
                    connecting = false;
                    if (result.getResponseCode() == BillingResponseCode.OK) proceed(action);
                    else say("offline");
                });
            }
            @Override public void onBillingServiceDisconnected() { onUi(() -> connecting = false); }
        });
    }

    private void proceed(String action) {
        if ("buy".equals(action) && product != null) { buy(); return; }
        play.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(),
                (result, purchases) -> onUi(() -> {
                    // Without a clear answer the last known one stands, so a purchase works on a plane.
                    if (result.getResponseCode() != BillingResponseCode.OK) { say("offline"); return; }
                    String note = settle(purchases, true);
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
            // Google refunds a purchase that is not acknowledged within three days. The next look tries again.
            if (!purchase.isAcknowledged()) play.acknowledgePurchase(
                    AcknowledgePurchaseParams.newBuilder().setPurchaseToken(purchase.getPurchaseToken()).build(), done -> { });
        }
        if (mine || complete) kept.edit().putBoolean("owned", mine).apply();
        return waiting && !mine ? "pending" : "";
    }

    private void say(String note) { if (!closed) news.tell(owned(), price, note); }

    private void onUi(Runnable work) { activity.runOnUiThread(() -> { if (!closed) work.run(); }); }

    void close() {
        closed = true;
        if (play != null) play.endConnection();
    }
}
