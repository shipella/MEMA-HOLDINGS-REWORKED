<?php
/** MEMA Admin — login (fragment inside base layout). Vars: $title, $error. */
declare(strict_types=1);
$error = $error ?? null;
?>
<div style="max-width:400px;margin:48px auto;padding:0 16px;font-family:inherit">
  <div style="background:#fff;border:1px solid #EDEDED;border-radius:18px;overflow:hidden;box-shadow:0 18px 48px rgba(0,0,0,0.12)">
    <div style="background:#E40000;padding:24px 24px 20px;text-align:center">
      <span style="display:inline-flex;align-items:center;background:#fff;padding:8px 16px;border-radius:999px">
        <img src="/assets/img/mema-logo.png" alt="MEMA logo" style="height:36px;width:auto;display:block">
      </span>
      <div style="margin-top:12px">
        <span style="display:inline-flex;align-items:center;padding:4px 12px;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#fff;border:1px solid rgba(255,255,255,.6);border-radius:999px">Vodacom Partner</span>
      </div>
      <h1 style="margin:12px 0 0;color:#fff;font-size:20px;font-weight:600"><?= e((string) ($title ?? 'Admin login')) ?></h1>
      <p style="margin:4px 0 0;color:rgba(255,255,255,.85);font-size:13px">Staff accounts with the <strong>admin</strong> role only.</p>
    </div>
    <div style="padding:24px">
      <?php if (is_string($error) && $error !== ''): ?>
        <p role="alert" style="background:#FDECEC;color:#B42318;border:1px solid #F5C6C2;padding:11px 14px;border-radius:10px;font-size:14px;margin:0 0 16px"><?= e($error) ?></p>
      <?php endif; ?>
      <form action="<?= e(mema_url('/admin/login')) ?>" method="post" autocomplete="off">
        <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>">
        <label for="a-email" style="display:block;font-size:14px;font-weight:500;color:#222">Email</label>
        <input id="a-email" name="email" type="email" required autocomplete="username" placeholder="admin@mema.co.tz" style="width:100%;box-sizing:border-box;height:44px;padding:0 12px;border:1px solid #E2E2E2;border-radius:10px;margin-top:6px;font-size:14px">
        <label for="a-pass" style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;font-size:14px;font-weight:500;color:#222">Password <a href="/forgot-password" style="font-size:12px;font-weight:600;color:#E40000;text-decoration:none">Forgot password?</a></label>
        <input id="a-pass" name="password" type="password" required autocomplete="current-password" placeholder="Enter your password" style="width:100%;box-sizing:border-box;height:44px;padding:0 12px;border:1px solid #E2E2E2;border-radius:10px;margin-top:6px;font-size:14px">
        <button type="submit" style="margin-top:18px;width:100%;height:48px;border-radius:999px;background:#E40000;color:#fff;border:0;font-size:14px;font-weight:600;cursor:pointer">Sign in</button>
      </form>
      <p style="margin:14px 0 0;text-align:center;font-size:14px;color:#666">Don&apos;t have an account? <a href="/register" style="color:#E40000;font-weight:600;text-decoration:none">Register</a></p>
      <p style="margin:10px 0 0;text-align:center;font-size:14px;color:#888"><a href="/" style="color:#888;text-decoration:underline">Back to website</a></p>
      <p style="margin:14px 0 0;text-align:center;font-size:11px;line-height:1.5;color:#aaa">MEMA is an independent Vodacom Partner. Not Vodacom Group.</p>
    </div>
  </div>
</div>
