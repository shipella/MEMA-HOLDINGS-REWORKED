<?php
/** MEMA Admin — service requests + contact messages. Vars: $requests, $messages. */
declare(strict_types=1);
require __DIR__ . '/_nav.php';
?>
<h1>Inquiries</h1>
<h2>Service requests</h2>
<table><thead><tr><th>Name</th><th>Message</th><th>Status</th></tr></thead><tbody>
<?php foreach (($requests ?? []) as $r): ?>
<tr>
  <td><strong><?= e((string) $r['name']) ?></strong><br><span class="muted"><?= e((string) $r['phone']) ?> · <?= e((string) ($r['created_at'] ?? '')) ?></span></td>
  <td class="muted"><?= e(mb_substr((string) ($r['message'] ?? ''), 0, 160)) ?></td>
  <td>
    <form action="<?= e(mema_url('/admin/inquiries')) ?>" method="post" style="display:flex;gap:6px">
      <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>">
      <input type="hidden" name="_kind" value="request">
      <input type="hidden" name="id" value="<?= (int) $r['id'] ?>">
      <select name="status">
        <?php foreach (['New','Contacted','Scheduled','Done','Closed'] as $s): ?>
        <option value="<?= e($s) ?>"<?= ((string) $r['status'] === $s) ? ' selected' : '' ?>><?= e($s) ?></option>
        <?php endforeach; ?>
      </select>
      <button class="btn btn--ghost" type="submit">Save</button>
    </form>
  </td>
</tr>
<?php endforeach; ?>
<?php if (empty($requests)): ?><tr><td colspan="3" class="muted">No requests.</td></tr><?php endif; ?>
</tbody></table>
<h2>Contact messages</h2>
<table><thead><tr><th>Name</th><th>Message</th><th>Status</th></tr></thead><tbody>
<?php foreach (($messages ?? []) as $m): ?>
<tr>
  <td><strong><?= e((string) $m['name']) ?></strong><br><span class="muted"><?= e((string) $m['email']) ?> · <?= e((string) ($m['created_at'] ?? '')) ?></span></td>
  <td class="muted"><?= e(mb_substr((string) ($m['message'] ?? ''), 0, 160)) ?></td>
  <td>
    <form action="<?= e(mema_url('/admin/inquiries')) ?>" method="post" style="display:flex;gap:6px">
      <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>">
      <input type="hidden" name="_kind" value="message">
      <input type="hidden" name="id" value="<?= (int) $m['id'] ?>">
      <select name="status">
        <?php foreach (['New','Read','Replied','Closed'] as $s): ?>
        <option value="<?= e($s) ?>"<?= ((string) $m['status'] === $s) ? ' selected' : '' ?>><?= e($s) ?></option>
        <?php endforeach; ?>
      </select>
      <button class="btn btn--ghost" type="submit">Save</button>
    </form>
  </td>
</tr>
<?php endforeach; ?>
<?php if (empty($messages)): ?><tr><td colspan="3" class="muted">No messages.</td></tr><?php endif; ?>
</tbody></table>
</div></div>
