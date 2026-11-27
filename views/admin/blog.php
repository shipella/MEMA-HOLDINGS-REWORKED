<?php
/** MEMA Admin — blog list. Vars: $rows, $total, $page, $pages, $categories. */
declare(strict_types=1);
require __DIR__ . '/_nav.php';
?>
<h1>Blog <span class="muted">(<?= (int) ($total ?? 0) ?>)</span></h1>
<p><a class="btn" href="<?= e(mema_url('/admin/blog/new')) ?>">+ New post</a></p>
<p class="muted">Categories (DB): <?php foreach (($categories ?? []) as $c): ?><span><?= e((string) $c['name']) ?></span> · <?php endforeach; ?></p>
<table><thead><tr><th>Title</th><th>Status</th><th>Published</th><th></th></tr></thead><tbody>
<?php foreach (($rows ?? []) as $p): ?>
<tr>
  <td><strong><?= e((string) $p['title']) ?></strong><br><span class="muted"><?= e((string) $p['slug']) ?></span></td>
  <td><?= e((string) $p['status']) ?><?= !empty($p['featured']) ? ' ★' : '' ?></td>
  <td class="muted"><?= e((string) ($p['published_at'] ?? '')) ?></td>
  <td><a href="<?= e(mema_url('/admin/blog/edit/' . (int) $p['id'])) ?>">Edit</a></td>
</tr>
<?php endforeach; ?>
<?php if (empty($rows)): ?><tr><td colspan="4" class="muted">No posts yet.</td></tr><?php endif; ?>
</tbody></table>
</div></div>
