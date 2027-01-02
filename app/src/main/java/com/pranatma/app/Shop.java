package com.pranatma.app;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.net.Uri;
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
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Two ways to buy the same things: a yearly plan, or one payment for life. Google Play takes the payment and remembers the owner.
 * The app talks only to the Play Store app on the same phone. It first asks when someone opens the paths.
 * From then on it checks quietly at each visit, so a slow payment or an unconfirmed purchase is never lost.
 */
final class Shop {
    /** The product to create in Play Console. It can never be renamed there. */
    static final String LIFETIME = "lifetime_paths";
    /** The subscription and its one base plan. Play Console fixes both names as well. */
    static final String YEARLY = "premium_yearly", YEARLY_PLAN = "yearly";
    /** Plan is "life", "year", "both" when a yearly plan still renews beside a lifetime one, or empty. */
    interface News { void tell(boolean owned, String plan, String price, String yearPrice, String note); }
    private interface Found { void tell(int code, List<Purchase> purchases); }

    private final Activity activity;
    private final SharedPreferences kept;
    private final News news;
    private BillingClient play;
    private ProductDetails product, yearProduct;
    private String price = "", yearPrice = "", yearOffer = "";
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
    /** Before there was a yearly plan only "owned" was kept, so "owned" alone always means for life. */
    static String plan(SharedPreferences kept) {
        if (!kept.getBoolean("owned", false)) return "";
        return kept.getBoolean("yearly", false) ? "year" : kept.getBoolean("renews", false) ? "both" : "life";
    }

    /** Call on the main thread. "look" asks quietly, "restore" says what it found, "buy" and "year" open Google Play's own sheet, "manage" its subscriptions page, "check" only speaks up about news. */
    void act(String action) {
        if (closed || !List.of("look", "buy", "year", "restore", "check", "manage").contains(action)) return;
        if ("manage".equals(action)) { manage(); return; }
        boolean checking = "check".equals(action);
        if (checking && !kept.getBoolean("visited", false) && !owned()) return;
        // Google Play cannot sell to the preview build, so there the button only opens and closes the paths.
        if ((activity.getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            if (checking) return;
            if ("buy".equals(action)) remember(true, false, false);
            else if ("year".equals(action)) remember(true, true, true);
            else if ("restore".equals(action)) remember(false, false, false);
            price = yearPrice = "test build, no charge";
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

    private void remember(boolean owned, boolean yearly, boolean renews) {
        kept.edit().putBoolean("owned", owned).putBoolean("yearly", yearly).putBoolean("renews", renews).apply();
    }

    private void proceed(String action) {
        if ("buy".equals(action) && product != null) { buy(product, null); return; }
        if ("year".equals(action) && yearProduct != null) { buy(yearProduct, yearOffer); return; }
        boolean checking = "check".equals(action);
        int asked = answer;
        everything((code, purchases) -> {
            // A purchase finished while this was on its way is newer than this answer.
            if (asked != answer) { if (!checking) find(""); return; }
            boolean clear = code == BillingResponseCode.OK;
            String before = plan(kept);
            String note = settle(purchases, clear);
            // Without a clear answer the last known one stands, so a purchase works on a plane.
            if (!clear) { if (!checking) say("offline"); return; }
            if ("year".equals(before) && !owned()) note = "ended";
            if (checking) { if (!before.equals(plan(kept)) || !note.isEmpty()) say(note); return; }
            if (note.isEmpty() && !owned() && "restore".equals(action)) note = "empty";
            find(note);
        });
    }

    /** One-time purchases and subscriptions are asked for separately. The answer is clear only when both are. */
    private void everything(Found found) {
        ask(BillingClient.ProductType.INAPP, (code, once) -> ask(BillingClient.ProductType.SUBS, (yearCode, yearly) -> {
            List<Purchase> all = new ArrayList<>(once);
            all.addAll(yearly);
            found.tell(code != BillingResponseCode.OK ? code : yearCode, all);
        }));
    }

    private void ask(String type, Found found) {
        play.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(type).build(), (result, purchases) -> onUi(() -> {
            int code = result.getResponseCode();
            // A Play Store too old for subscriptions cannot hold one.
            if (code == BillingResponseCode.FEATURE_NOT_SUPPORTED && BillingClient.ProductType.SUBS.equals(type)) code = BillingResponseCode.OK;
            found.tell(code, purchases == null ? List.of() : purchases);
        }));
    }

    private void find(String note) {
        if (product != null && yearProduct != null) { say(note); return; }
        details(LIFETIME, BillingClient.ProductType.INAPP, () -> details(YEARLY, BillingClient.ProductType.SUBS, () -> {
            if (!note.isEmpty()) say(note);
            else if (product == null && yearProduct == null && unsure) say("offline");
            else say(product == null && yearProduct == null && !owned() ? "soon" : "");
        }));
    }

    private boolean unsure;
    private void details(String id, String type, Runnable then) {
        play.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(List.of(
                QueryProductDetailsParams.Product.newBuilder().setProductId(id).setProductType(type).build())).build(),
                (result, found) -> onUi(() -> {
                    unsure = result.getResponseCode() != BillingResponseCode.OK;
                    for (ProductDetails item : found.getProductDetailsList()) {
                        if (!id.equals(item.getProductId())) continue;
                        if (LIFETIME.equals(id)) once(item);
                        else yearly(item);
                    }
                    then.run();
                }));
    }

    private void once(ProductDetails item) {
        ProductDetails.OneTimePurchaseOfferDetails offer = item.getOneTimePurchaseOfferDetails();
        if (offer == null) return;
        product = item;
        price = offer.getFormattedPrice();
    }

    /** Only the plain base plan is shown. An introductory offer would put a smaller price in front of the real one. */
    private void yearly(ProductDetails item) {
        List<ProductDetails.SubscriptionOfferDetails> offers = item.getSubscriptionOfferDetails();
        if (offers == null) return;
        for (ProductDetails.SubscriptionOfferDetails offer : offers) {
            if (offer.getOfferId() != null || !YEARLY_PLAN.equals(offer.getBasePlanId())) continue;
            List<ProductDetails.PricingPhase> phases = offer.getPricingPhases().getPricingPhaseList();
            if (phases.isEmpty()) continue;
            yearProduct = item;
            yearOffer = offer.getOfferToken();
            yearPrice = phases.get(phases.size() - 1).getFormattedPrice();
        }
    }

    private void buy(ProductDetails what, String token) {
        BillingFlowParams.ProductDetailsParams.Builder item = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(what);
        ProductDetails.OneTimePurchaseOfferDetails offer = token == null ? what.getOneTimePurchaseOfferDetails() : null;
        if (token != null) item.setOfferToken(token);
        else if (offer != null && offer.getOfferToken() != null) item.setOfferToken(offer.getOfferToken());
        BillingResult opened = play.launchBillingFlow(activity,
                BillingFlowParams.newBuilder().setProductDetailsParamsList(List.of(item.build())).build());
        if (opened.getResponseCode() == BillingResponseCode.ITEM_ALREADY_OWNED) proceed("restore");
        else say(opened.getResponseCode() == BillingResponseCode.OK ? "" : "offline");
    }

    /** Google Play's own page to cancel or change the yearly plan. */
    private void manage() {
        try {
            activity.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/account/subscriptions?sku="
                    + YEARLY + "&package=" + activity.getPackageName())));
        } catch (RuntimeException e) { say("manage"); }
    }

    private void bought(BillingResult result, List<Purchase> purchases) {
        int code = result.getResponseCode();
        answer++;
        if (code == BillingResponseCode.OK && purchases != null) say(settle(purchases, false));
        else if (code == BillingResponseCode.ITEM_ALREADY_OWNED) proceed("restore");
        else say(code == BillingResponseCode.USER_CANCELED ? "" : "offline");
    }

    /** Remembers ownership. `complete` means this is everything the account owns, so a refund or an ended plan closes the extras again. */
    private String settle(List<Purchase> purchases, boolean complete) {
        boolean life = false, year = false, renews = false, waiting = false;
        for (Purchase purchase : purchases) {
            boolean once = purchase.getProducts().contains(LIFETIME);
            if (!once && !purchase.getProducts().contains(YEARLY)) continue;
            if (purchase.getPurchaseState() == Purchase.PurchaseState.PENDING) waiting = true;
            if (purchase.getPurchaseState() != Purchase.PurchaseState.PURCHASED) continue;
            if (once) life = true;
            else { year = true; renews = purchase.isAutoRenewing(); }
            if (!purchase.isAcknowledged() && confirming.add(purchase.getPurchaseToken())) confirm(purchase.getPurchaseToken(), 1);
        }
        boolean mine = life || year;
        if (!complete) {
            // Half an answer can add something. It never takes anything away.
            String before = plan(kept);
            life |= before.equals("life") || before.equals("both");
            renews |= !year && kept.getBoolean("renews", false);
        }
        if (mine || complete) remember(mine, mine && !life, renews);
        return waiting && !mine ? "pending" : "";
    }

    /** Google refunds a purchase that is not acknowledged within three days. Three tries now, then again at every visit. */
    private void confirm(String token, int attempt) {
        play.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder().setPurchaseToken(token).build(), result -> onUi(() -> {
            if (result.getResponseCode() == BillingResponseCode.OK || attempt == 3) confirming.remove(token);
            else later.postDelayed(() -> confirm(token, attempt + 1), attempt * 4000L);
        }));
    }

    private void say(String note) { if (!closed) news.tell(owned(), plan(kept), price, yearPrice, note); }

    private void onUi(Runnable work) { activity.runOnUiThread(() -> { if (!closed) work.run(); }); }

    void close() {
        closed = true;
        later.removeCallbacksAndMessages(null);
        if (play != null) play.endConnection();
    }
}
