<?php
/** MEMA Admin — hero banners list. Vars: $rows (hero_slides, DB-driven). */
declare(strict_types=1);
require __DIR__ . '/_nav.php';
?>
<h1>Hero banners</h1>
<p><a class="btn" href="<?= e(mema_url('/admin/banners/new')) ?>">+ New banner</a></p>
<table><thead><tr><th>Headline</th><th>Eyebrow</th><th>CTAs</th><th>Active</th><th></th></tr></thead><tbody>
<?php foreach (($rows ?? []) as $b): ?>
<tr>
  <td><strong><?= e((string) $b['headline']) ?></strong><br><span class="muted"><?= e((string) ($b['background_image'] ?? '')) ?></span></td>
  <td><?= e((string) ($b['eyebrow'] ?? '')) ?></td>
  <td class="muted"><?= e((string) ($b['primary_label'] ?? '')) ?> → <?= e((string) ($b['primary_url'] ?? '')) ?></td>
  <td><?= !empty($b['is_active']) ? 'Yes' : 'No' ?></td>
  <td><a href="<?= e(mema_url('/admin/banners/edit/' . (int) $b['id'])) ?>">Edit</a></td>
</tr>
<?php endforeach; ?>
<?php if (empty($rows)): ?><tr><td colspan="5" class="muted">No banners yet.</td></tr><?php endif; ?>
</tbody></table>
</div></div>
