import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../state/app_state.dart';

/// Staggered entry: fade + 8px rise, 220ms easeOut, 45ms stagger (capped).
/// Reduced-motion safe: collapses to a plain fade when animations are disabled.
class StaggerItem extends StatefulWidget {
  final int index;
  final Widget child;
  const StaggerItem({super.key, required this.index, required this.child});

  @override
  State<StaggerItem> createState() => _StaggerItemState();
}

class _StaggerItemState extends State<StaggerItem>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;
  late final Animation<double> _fade;
  late final Animation<Offset> _slide;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 220),
    );
    final curve = CurvedAnimation(
      parent: _controller,
      curve: Curves.easeOutCubic,
    );
    _fade = Tween<double>(begin: 0, end: 1).animate(curve);
    _slide = Tween<Offset>(
      begin: const Offset(0, 0.06),
      end: Offset.zero,
    ).animate(curve);
    final delay = Duration(milliseconds: (widget.index.clamp(0, 8)) * 45);
    Future.delayed(delay, () {
      if (mounted) _controller.forward();
    });
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (MediaQuery.of(context).disableAnimations) {
      return widget.child;
    }
    return FadeTransition(
      opacity: _fade,
      child: SlideTransition(position: _slide, child: widget.child),
    );
  }
}

class BrandBar extends StatelessWidget implements PreferredSizeWidget {
  final String? title;
  final List<Widget>? actions;
  const BrandBar({super.key, this.title, this.actions});

  @override
  Size get preferredSize => const Size.fromHeight(64);

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return AppBar(
      elevation: 0,
      backgroundColor: theme.colorScheme.surface,
      foregroundColor: theme.colorScheme.onSurface,
      titleSpacing: 12,
      title: Row(
        children: [
          Image.asset(
            'assets/logo.png',
            height: 34,
            semanticLabel: 'MEMA Holdings',
          ),
          if (title != null) ...[
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                title!,
                style: theme.textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
                overflow: TextOverflow.ellipsis,
              ),
            ),
          ],
        ],
      ),
      actions: actions,
      bottom: PreferredSize(
        preferredSize: const Size.fromHeight(1),
        child: Container(height: 1, color: theme.colorScheme.outlineVariant),
      ),
    );
  }
}

class SectionTitle extends StatelessWidget {
  final String text;
  final Widget? trailing;
  const SectionTitle(this.text, {super.key, this.trailing});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.fromLTRB(4, 18, 4, 8),
      child: Row(
        children: [
          Expanded(
            child: Text(
              text,
              style: theme.textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.w800,
              ),
            ),
          ),
          ?trailing,
        ],
      ),
    );
  }
}

class EmptyState extends StatelessWidget {
  final IconData icon;
  final String title;
  final String? subtitle;
  const EmptyState({
    super.key,
    required this.icon,
    required this.title,
    this.subtitle,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.all(28),
      child: Column(
        children: [
          Container(
            width: 64,
            height: 64,
            decoration: BoxDecoration(
              color: theme.colorScheme.primaryContainer,
              borderRadius: BorderRadius.circular(20),
            ),
            child: Icon(icon, size: 30, color: theme.colorScheme.primary),
          ),
          const SizedBox(height: 14),
          const SizedBox(height: 12),
          Text(
            title,
            textAlign: TextAlign.center,
            style: theme.textTheme.titleSmall?.copyWith(
              fontWeight: FontWeight.w700,
            ),
          ),
          if (subtitle != null) ...[
            const SizedBox(height: 6),
            Text(
              subtitle!,
              textAlign: TextAlign.center,
              style: theme.textTheme.bodySmall?.copyWith(
                color: theme.colorScheme.onSurfaceVariant,
              ),
            ),
          ],
        ],
      ),
    );
  }
}

/// Resolves a server photo path against the API base URL (null-safe).
String? resolvePhotoUrl(String baseUrl, String? path) {
  if (path == null || path.isEmpty) return null;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  final base = baseUrl.endsWith('/')
      ? baseUrl.substring(0, baseUrl.length - 1)
      : baseUrl;
  return '$base$path';
}

/// Shared design tokens (premium curved system).
const double kCardRadius = 24;
const double kSheetRadius = 28;
const double kPagePad = 16;

/// Colored curved page header: full-bleed gradient block with a smooth
/// curved lower edge, title/subtitle, optional actions and bottom content.
class PageHeader extends StatelessWidget {
  final String title;
  final String? subtitle;
  final List<Color> gradientColors;
  final Color? foreground;
  final Widget? child;
  final List<Widget>? actions;

  const PageHeader({
    super.key,
    required this.title,
    this.subtitle,
    required this.gradientColors,
    this.foreground,
    this.child,
    this.actions,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final fg = foreground ?? Colors.white;
    return Container(
      width: double.infinity,
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: gradientColors,
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: const BorderRadius.vertical(bottom: Radius.circular(32)),
      ),
      padding: EdgeInsets.fromLTRB(
        20,
        MediaQuery.of(context).padding.top + 16,
        20,
        20,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: theme.textTheme.headlineSmall?.copyWith(
                        color: fg,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    if (subtitle != null) ...[
                      const SizedBox(height: 4),
                      Text(
                        subtitle!,
                        style: theme.textTheme.bodyMedium?.copyWith(
                          color: fg.withValues(alpha: 0.82),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
              ...?actions,
            ],
          ),
          if (child != null) ...[const SizedBox(height: 14), child!],
        ],
      ),
    );
  }
}

/// Standard floating card: white surface, 24dp radius, soft shadow, hairline.
class AppCard extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry padding;
  final Color? color;
  final GestureTapCallback? onTap;
  final EdgeInsetsGeometry? margin;

  const AppCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(18),
    this.color,
    this.onTap,
    this.margin,
  });

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      margin: margin,
      decoration: BoxDecoration(
        color: color ?? scheme.surface,
        borderRadius: BorderRadius.circular(kCardRadius),
        border: Border.all(
          color: scheme.outlineVariant.withValues(alpha: 0.45),
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.06),
            blurRadius: 16,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: onTap,
          child: Padding(padding: padding, child: child),
        ),
      ),
    );
  }
}

/// Capsule progress bar with a smooth animated fill (reduced-motion safe).
class CapsuleProgress extends StatelessWidget {
  final double value;
  final Color? color;
  final Color? trackColor;
  final double height;

  const CapsuleProgress({
    super.key,
    required this.value,
    this.color,
    this.trackColor,
    this.height = 10,
  });

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final reduceMotion = MediaQuery.of(context).disableAnimations;
    final target = value.clamp(0.0, 1.0);
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: target),
      duration: reduceMotion
          ? Duration.zero
          : const Duration(milliseconds: 600),
      curve: Curves.easeOutCubic,
      builder: (context, v, _) => ClipRRect(
        borderRadius: BorderRadius.circular(999),
        child: Stack(
          children: [
            Container(
              height: height,
              decoration: BoxDecoration(
                color: trackColor ?? scheme.surfaceContainerHighest,
                borderRadius: BorderRadius.circular(999),
              ),
            ),
            FractionallySizedBox(
              alignment: Alignment.centerLeft,
              widthFactor: v,
              child: Container(
                height: height,
                decoration: BoxDecoration(
                  color: color ?? scheme.primary,
                  borderRadius: BorderRadius.circular(999),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Premium iOS-style bottom sheet: rounded top corners, drag handle,
/// title row with close button and comfortable padding.
Future<T?> showDesignBottomSheet<T>(
  BuildContext context, {
  required String title,
  required Widget child,
}) {
  final scheme = Theme.of(context).colorScheme;
  return showModalBottomSheet<T>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (ctx) => Container(
      decoration: BoxDecoration(
        color: scheme.surface,
        borderRadius: const BorderRadius.vertical(
          top: Radius.circular(kSheetRadius),
        ),
      ),
      padding: EdgeInsets.fromLTRB(
        20,
        10,
        20,
        MediaQuery.of(ctx).padding.bottom + 20,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Center(
            child: Container(
              width: 44,
              height: 4,
              decoration: BoxDecoration(
                color: scheme.outlineVariant,
                borderRadius: BorderRadius.circular(999),
              ),
            ),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: Text(
                  title,
                  style: Theme.of(
                    ctx,
                  ).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w700),
                ),
              ),
              IconButton(
                tooltip: 'Close',
                icon: const Icon(Icons.close),
                onPressed: () => Navigator.of(ctx).pop(),
              ),
            ],
          ),
          const SizedBox(height: 8),
          child,
        ],
      ),
    ),
  );
}

/// Agent avatar that loads the uploaded CRM profile photo with the mobile
/// Bearer token, falling back to initials while loading or on error.
class MobileAvatar extends ConsumerStatefulWidget {
  final String? photoUrl;
  final String initials;
  final double radius;
  final Color? backgroundColor;
  final Color? foregroundColor;

  const MobileAvatar({
    super.key,
    this.photoUrl,
    required this.initials,
    this.radius = 21,
    this.backgroundColor,
    this.foregroundColor,
  });

  @override
  ConsumerState<MobileAvatar> createState() => _MobileAvatarState();
}

class _MobileAvatarState extends ConsumerState<MobileAvatar> {
  String? _url;
  Map<String, String>? _headers;
  bool _failed = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void didUpdateWidget(MobileAvatar oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.photoUrl != widget.photoUrl) {
      _failed = false;
      _load();
    }
  }

  Future<void> _load() async {
    final path = widget.photoUrl;
    if (path == null || path.isEmpty) {
      if (mounted) {
        setState(() {
          _url = null;
          _headers = null;
        });
      }
      return;
    }
    final api = ref.read(apiProvider);
    // Stored photoUrl points at the CRM web route (cookie auth); the app
    // must load it through the mobile Bearer-authenticated route instead.
    var normalized = path;
    if (normalized.startsWith('/api/crm/profile/photo')) {
      normalized = '/api/mobile/profile/photo';
    }
    final resolved = resolvePhotoUrl(
      api.dio.options.baseUrl,
      normalized.split('?').first,
    );
    final token = await api.accessToken;
    if (!mounted) return;
    setState(() {
      _url = resolved;
      _headers = token == null ? null : {'Authorization': 'Bearer $token'};
      _failed = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final showInitials = _url == null || _failed;
    return CircleAvatar(
      radius: widget.radius,
      backgroundColor: widget.backgroundColor ?? scheme.primary,
      backgroundImage: showInitials
          ? null
          : NetworkImage(_url!, headers: _headers),
      onBackgroundImageError: showInitials
          ? null
          : (_, _) {
              if (mounted) setState(() => _failed = true);
            },
      child: showInitials
          ? Text(
              widget.initials,
              style: TextStyle(
                color: widget.foregroundColor ?? scheme.onPrimary,
                fontWeight: FontWeight.w800,
                fontSize: widget.radius * 0.62,
              ),
            )
          : null,
    );
  }
}

/// Floating pill dock (reference design): frosted white pill bar floating
/// above the system gesture area; the selected destination expands into a
/// filled pill with icon + label, the rest show icons only. Labels are
/// exposed to screen readers for every destination.
class FloatingDock extends ConsumerWidget {
  final int currentIndex;
  final ValueChanged<int> onDestinationSelected;
  const FloatingDock({
    super.key,
    required this.currentIndex,
    required this.onDestinationSelected,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(rtmControllerProvider);
    final scheme = Theme.of(context).colorScheme;
    final reduceMotion = MediaQuery.of(context).disableAnimations;
    final bottomInset = MediaQuery.of(context).viewPadding.bottom;
    final items = <({IconData icon, IconData selectedIcon, String label})>[
      (
        icon: Icons.home_outlined,
        selectedIcon: Icons.home,
        label: state.tr('Home', 'Nyumbani'),
      ),
      (
        icon: Icons.route_outlined,
        selectedIcon: Icons.route,
        label: state.tr('Work Plan', 'Mpango wa kazi'),
      ),
      (
        icon: Icons.receipt_long_outlined,
        selectedIcon: Icons.receipt_long,
        label: state.tr('Reports', 'Ripoti'),
      ),
      (
        icon: Icons.account_balance_wallet_outlined,
        selectedIcon: Icons.account_balance_wallet,
        label: state.tr('Earnings', 'Mapato'),
      ),
      (
        icon: Icons.person_outline,
        selectedIcon: Icons.person,
        label: state.tr('Profile', 'Profaili'),
      ),
    ];

    return Padding(
      padding: EdgeInsets.fromLTRB(14, 0, 14, bottomInset + 10),
      child: Material(
        color: scheme.surface,
        elevation: 6,
        shadowColor: Colors.black.withValues(alpha: 0.18),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(36),
          side: BorderSide(color: scheme.outlineVariant.withValues(alpha: 0.7)),
        ),
        clipBehavior: Clip.antiAlias,
        child: Padding(
          padding: const EdgeInsets.all(6),
          child: LayoutBuilder(
            builder: (context, constraints) {
              const gap = 6.0;
              final available = constraints.maxWidth;
              final selectedWidth = (available * 0.36).clamp(92.0, 150.0);
              final otherWidth =
                  ((available - selectedWidth - gap * (items.length - 1)) /
                          (items.length - 1))
                      .clamp(38.0, 56.0);
              return Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  for (var i = 0; i < items.length; i++) ...[
                    if (i > 0) const SizedBox(width: gap),
                    Semantics(
                      button: true,
                      selected: i == currentIndex,
                      label: items[i].label,
                      child: InkWell(
                        borderRadius: BorderRadius.circular(999),
                        onTap: () => onDestinationSelected(i),
                        child: AnimatedContainer(
                          duration: reduceMotion
                              ? Duration.zero
                              : const Duration(milliseconds: 200),
                          curve: Curves.easeOutCubic,
                          width: i == currentIndex ? selectedWidth : otherWidth,
                          height: 48,
                          decoration: BoxDecoration(
                            color: i == currentIndex
                                ? scheme.primary
                                : Colors.transparent,
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                i == currentIndex
                                    ? items[i].selectedIcon
                                    : items[i].icon,
                                size: 24,
                                color: i == currentIndex
                                    ? scheme.onPrimary
                                    : scheme.onSurfaceVariant,
                              ),
                              if (i == currentIndex) ...[
                                const SizedBox(width: 6),
                                Flexible(
                                  child: Text(
                                    items[i].label,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: TextStyle(
                                      color: scheme.onPrimary,
                                      fontSize: 13,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ),
                      ),
                    ),
                  ],
                ],
              );
            },
          ),
        ),
      ),
    );
  }
}
