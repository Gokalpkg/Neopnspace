package com.kaunos.neonspace;

import android.app.Activity;
import android.content.Intent;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.games.PlayGames;
import com.google.android.gms.games.PlayGamesSdk;

@CapacitorPlugin(name = "PlayGames")
public class PlayGamesPlugin extends Plugin {
    private static final int RC_ACHIEVEMENT_UI = 9003;
    private static final int RC_LEADERBOARD_UI = 9004;

    @Override
    public void load() {
        super.load();
        try {
            if (getContext() != null) {
                PlayGamesSdk.initialize(getContext());
            }
        } catch (Throwable ignored) {
            // Gracefully ignore on devices without Google Play Services
        }
    }

    @PluginMethod
    public void isAuthenticated(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            JSObject ret = new JSObject();
            ret.put("isAuthenticated", false);
            call.resolve(ret);
            return;
        }
        try {
            PlayGames.getGamesSignInClient(activity).isAuthenticated().addOnCompleteListener(task -> {
                boolean authed = task.isSuccessful()
                    && task.getResult() != null
                    && task.getResult().isAuthenticated();
                JSObject ret = new JSObject();
                ret.put("isAuthenticated", authed);
                call.resolve(ret);
            });
        } catch (Throwable e) {
            JSObject ret = new JSObject();
            ret.put("isAuthenticated", false);
            call.resolve(ret);
        }
    }

    @PluginMethod
    public void signIn(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity unavailable");
            return;
        }
        try {
            PlayGames.getGamesSignInClient(activity).signIn().addOnCompleteListener(task -> {
                boolean authed = task.isSuccessful()
                    && task.getResult() != null
                    && task.getResult().isAuthenticated();
                JSObject ret = new JSObject();
                ret.put("isAuthenticated", authed);
                call.resolve(ret);
            });
        } catch (Throwable e) {
            call.reject("PlayGames signIn error: " + e.getMessage());
        }
    }

    @PluginMethod
    public void unlockAchievement(PluginCall call) {
        String achievementId = call.getString("achievementId");
        Activity activity = getActivity();
        if (activity == null || achievementId == null || achievementId.isEmpty()) {
            call.reject("Missing achievementId or activity");
            return;
        }
        try {
            PlayGames.getAchievementsClient(activity).unlock(achievementId);
            JSObject ret = new JSObject();
            ret.put("unlocked", true);
            ret.put("achievementId", achievementId);
            call.resolve(ret);
        } catch (Throwable e) {
            call.reject("PlayGames unlock error: " + e.getMessage());
        }
    }

    @PluginMethod
    public void incrementAchievement(PluginCall call) {
        String achievementId = call.getString("achievementId");
        Integer steps = call.getInt("steps", 1);
        Activity activity = getActivity();
        if (activity == null || achievementId == null || achievementId.isEmpty()) {
            call.reject("Missing achievementId or activity");
            return;
        }
        int safeSteps = Math.max(1, steps != null ? steps : 1);
        try {
            PlayGames.getAchievementsClient(activity).increment(achievementId, safeSteps);
            JSObject ret = new JSObject();
            ret.put("incremented", true);
            ret.put("achievementId", achievementId);
            ret.put("steps", safeSteps);
            call.resolve(ret);
        } catch (Throwable e) {
            call.reject("PlayGames increment error: " + e.getMessage());
        }
    }

    @PluginMethod
    public void showAchievements(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity unavailable");
            return;
        }
        ensureSignedIn(activity, () -> {
            try {
                PlayGames.getAchievementsClient(activity)
                    .getAchievementsIntent()
                    .addOnSuccessListener(intent -> launchIntent(activity, intent, RC_ACHIEVEMENT_UI, call))
                    .addOnFailureListener(e -> call.reject("PlayGames achievements intent failed: " + e.getMessage()));
            } catch (Throwable e) {
                call.reject("PlayGames showAchievements error: " + e.getMessage());
            }
        }, err -> call.reject("PlayGames signIn required: " + err));
    }

    @PluginMethod
    public void submitScore(PluginCall call) {
        String leaderboardId = call.getString("leaderboardId");
        Double rawScore = call.getDouble("score");
        Activity activity = getActivity();
        if (activity == null || leaderboardId == null || leaderboardId.isEmpty() || rawScore == null) {
            call.reject("Missing leaderboardId, score, or activity");
            return;
        }
        long score = Math.max(0L, Math.round(rawScore));
        try {
            PlayGames.getLeaderboardsClient(activity).submitScore(leaderboardId, score);
            JSObject ret = new JSObject();
            ret.put("submitted", true);
            ret.put("leaderboardId", leaderboardId);
            ret.put("score", score);
            call.resolve(ret);
        } catch (Throwable e) {
            call.reject("PlayGames submitScore error: " + e.getMessage());
        }
    }

    @PluginMethod
    public void showLeaderboard(PluginCall call) {
        String leaderboardId = call.getString("leaderboardId");
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity unavailable");
            return;
        }
        ensureSignedIn(activity, () -> {
            try {
                if (leaderboardId != null && !leaderboardId.isEmpty()) {
                    PlayGames.getLeaderboardsClient(activity)
                        .getLeaderboardIntent(leaderboardId)
                        .addOnSuccessListener(intent -> launchIntent(activity, intent, RC_LEADERBOARD_UI, call))
                        .addOnFailureListener(e -> call.reject("PlayGames leaderboard intent failed: " + e.getMessage()));
                } else {
                    PlayGames.getLeaderboardsClient(activity)
                        .getAllLeaderboardsIntent()
                        .addOnSuccessListener(intent -> launchIntent(activity, intent, RC_LEADERBOARD_UI, call))
                        .addOnFailureListener(e -> call.reject("PlayGames leaderboards intent failed: " + e.getMessage()));
                }
            } catch (Throwable e) {
                call.reject("PlayGames showLeaderboard error: " + e.getMessage());
            }
        }, err -> call.reject("PlayGames signIn required: " + err));
    }

    private interface ErrorCallback {
        void onError(String message);
    }

    private void ensureSignedIn(Activity activity, Runnable onAuthed, ErrorCallback onError) {
        try {
            PlayGames.getGamesSignInClient(activity).isAuthenticated().addOnCompleteListener(checkTask -> {
                boolean authed = checkTask.isSuccessful()
                    && checkTask.getResult() != null
                    && checkTask.getResult().isAuthenticated();
                if (authed) {
                    onAuthed.run();
                    return;
                }
                PlayGames.getGamesSignInClient(activity).signIn().addOnCompleteListener(signInTask -> {
                    boolean signedIn = signInTask.isSuccessful()
                        && signInTask.getResult() != null
                        && signInTask.getResult().isAuthenticated();
                    if (signedIn) {
                        onAuthed.run();
                    } else {
                        String msg = signInTask.getException() != null ? signInTask.getException().getMessage() : "not_authenticated";
                        onError.onError(msg);
                    }
                });
            });
        } catch (Throwable t) {
            onError.onError(t.getMessage());
        }
    }

    private void launchIntent(Activity activity, Intent intent, int requestCode, PluginCall call) {
        activity.runOnUiThread(() -> {
            try {
                activity.startActivityForResult(intent, requestCode);
                JSObject ret = new JSObject();
                ret.put("shown", true);
                call.resolve(ret);
            } catch (Throwable t) {
                call.reject("PlayGames UI error: " + t.getMessage());
            }
        });
    }
}
