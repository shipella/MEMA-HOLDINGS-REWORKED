import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';
import 'package:uuid/uuid.dart';

import '../core/commission.dart';
import '../core/models.dart';
import '../main.dart' show finTeal, finTealDark, finMint, finGold;
import '../state/app_state.dart';
import 'common.dart';

class VisitFormScreen extends ConsumerStatefulWidget {
  final Outlet outlet;
  const VisitFormScreen({super.key, required this.outlet});

  @override
  ConsumerState<VisitFormScreen> createState() => _VisitFormScreenState();
}

class _VisitFormScreenState extends ConsumerState<VisitFormScreen> {
  String _line = 'FWA';
  String _outcome = 'SALE';
  PackageOption? _package;
  final _amount = TextEditingController();
  final _notes = TextEditingController();
  final _serial = TextEditingController();
  final List<String> _photoPaths = [];
  int _selectedPhoto = 0;
  double? _lat;
  double? _lng;
  late final DateTime _checkInAt;
  bool _saving = false;
  bool _saved = false;
  bool _synced = false;

  static const _outcomesByLine = <String, List<String>>{
    'FWA': [
      'SALE',
      'FOLLOW_UP',
      'NOT_INTERESTED',
      'NO_COVERAGE',
      'DEVICE_UNAVAILABLE',
    ],
    'SME': ['SALE', 'FOLLOW_UP', 'NOT_INTERESTED', 'PRICE_TOO_HIGH'],
    'LIPA': [
      'ONBOARDING_COMPLETED',
      'DOCUMENTS_PENDING',
      'FOLLOW_UP',
      'NOT_INTERESTED',
    ],
    'GENERAL': ['VISITED', 'FOLLOW_UP', 'NOT_INTERESTED'],
  };

  @override
  void initState() {
    super.initState();
    _checkInAt = DateTime.now();
    _capturePosition();
    _amount.addListener(() => setState(() {}));
  }

  Future<void> _capturePosition() async {
    try {
      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.denied ||
          permission == LocationPermission.deniedForever) {
        return;
      }
      if (!await Geolocator.isLocationServiceEnabled()) return;
      final pos = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.medium,
          timeLimit: Duration(seconds: 8),
        ),
      );
      if (!mounted) return;
      setState(() {
        _lat = pos.latitude;
        _lng = pos.longitude;
      });
    } catch (_) {
      // Visit proceeds without GPS; the sync payload stores null coords.
    }
  }

  @override
  void dispose() {
    _amount.dispose();
    _notes.dispose();
    _serial.dispose();
    super.dispose();
  }

  List<PackageOption> _packagesFor(RtmState state) {
    return switch (_line) {
      'FWA' => state.fwaPackages,
      'SME' => state.smePackages,
      _ => const [],
    };
  }

  double? get _parsedAmount {
    final v = double.tryParse(_amount.text.replaceAll(',', ''));
    return v != null && v > 0 ? v : null;
  }

  int? get _estimatedCommission {
    final amount = _parsedAmount;
    if (amount == null) return null;
    if (_line == 'FWA') {
      return fwaCommission(
        amount,
        1,
        ref.read(rtmControllerProvider).gaCount + 1,
      );
    }
    if (_line == 'SME') return smeCommissionOf(amount);
    return null;
  }

  Future<void> _pickPhoto(ImageSource source) async {
    try {
      final picked = await ImagePicker().pickImage(
        source: source,
        maxWidth: 1024,
        imageQuality: 70,
      );
      if (picked != null && mounted && !_photoPaths.contains(picked.path)) {
        setState(() {
          _photoPaths.add(picked.path);
          _selectedPhoto = _photoPaths.length - 1;
        });
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text(
              'Could not open photos. You can continue without a photo.',
            ),
          ),
        );
      }
    }
  }

  Future<void> _pickPackage(
    BuildContext context,
    List<PackageOption> packages,
  ) async {
    final picked = await showDesignBottomSheet<PackageOption>(
      context,
      title: 'Package sold',
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          for (final pkg in packages)
            ListTile(
              leading: Icon(
                _package?.id == pkg.id
                    ? Icons.radio_button_checked
                    : Icons.radio_button_unchecked,
                color: finTeal,
              ),
              title: Text('${pkg.name} · ${formatTzs(pkg.priceTzs)}'),
              subtitle: Text(pkg.detail),
              trailing: _package?.id == pkg.id
                  ? const Icon(Icons.check, color: finTeal)
                  : null,
              onTap: () => Navigator.of(context).pop(pkg),
            ),
        ],
      ),
    );
    if (picked != null && mounted) {
      setState(() {
        _package = picked;
        _amount.text = picked.priceTzs.toStringAsFixed(0);
      });
    }
  }

  Future<void> _submit() async {
    if (_saving) return;
    setState(() => _saving = true);
    final outcome = _outcome;
    final isSale = outcome == 'SALE';
    final visit = VisitRecord(
      syncId: const Uuid().v4(),
      outletId: widget.outlet.id,
      outletName: widget.outlet.name,
      checkInAt: _checkInAt,
      checkOutAt: DateTime.now(),
      lat: _lat,
      lng: _lng,
      outcome: outcome,
      productLine: _line,
      packageRef: _package?.id,
      packageName: _package?.name,
      saleAmount: isSale ? _parsedAmount : null,
      serialNumber: _serial.text.trim().isEmpty ? null : _serial.text.trim(),
      notes: _notes.text.trim().isEmpty ? null : _notes.text.trim(),
      photoPath: _photoPaths.isEmpty ? null : _photoPaths.first,
      photoPaths: List.of(_photoPaths),
      synced: false,
    );
    final synced = await ref
        .read(rtmControllerProvider.notifier)
        .submitVisit(visit);
    if (!mounted) return;
    setState(() {
      _saving = false;
      _saved = true;
      _synced = synced;
    });
    // Give the agent time to read the sync result before leaving the form.
    await Future.delayed(Duration(milliseconds: synced ? 1400 : 2000));
    if (mounted) context.pop();
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(rtmControllerProvider);
    final theme = Theme.of(context);
    final packages = _packagesFor(state);
    final estimate = _estimatedCommission;
    final reducedMotion = MediaQuery.of(context).disableAnimations;

    return Scaffold(
      body: AnimatedSwitcher(
        duration: reducedMotion
            ? Duration.zero
            : const Duration(milliseconds: 200),
        child: _saved
            ? _SuccessView(
                key: const ValueKey('saved'),
                reducedMotion: reducedMotion,
                synced: _synced,
              )
            : ListView(
                key: const ValueKey('form'),
                padding: const EdgeInsets.only(bottom: 32),
                children: [
                  PageHeader(
                    title: widget.outlet.name,
                    subtitle:
                        '${widget.outlet.displayType} · ${widget.outlet.locationLabel}',
                    gradientColors: const [finTeal, finTealDark],
                    child: Row(
                      children: [
                        const Icon(Icons.my_location, color: finMint, size: 18),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            _lat == null
                                ? 'GPS…'
                                : '${_lat!.toStringAsFixed(4)}, ${_lng!.toStringAsFixed(4)}',
                            style: theme.textTheme.bodySmall?.copyWith(
                              color: finMint,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Text(
                          'Product line',
                          style: theme.textTheme.titleSmall?.copyWith(
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 8),
                        SegmentedButton<String>(
                          segments: const [
                            ButtonSegment(value: 'FWA', label: Text('FWA')),
                            ButtonSegment(value: 'SME', label: Text('SME')),
                            ButtonSegment(value: 'LIPA', label: Text('Lipa')),
                            ButtonSegment(
                              value: 'GENERAL',
                              label: Text('General'),
                            ),
                          ],
                          selected: {_line},
                          onSelectionChanged: (set) {
                            setState(() {
                              _line = set.first;
                              _outcome =
                                  (_outcomesByLine[_line] ?? ['VISITED']).first;
                              _package = null;
                              _amount.clear();
                            });
                          },
                        ),
                        const SizedBox(height: 16),
                        Text(
                          'Outcome',
                          style: theme.textTheme.titleSmall?.copyWith(
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Wrap(
                          spacing: 8,
                          runSpacing: 8,
                          children:
                              (_outcomesByLine[_line] ?? const ['VISITED']).map(
                                (o) {
                                  final selected = _outcome == o;
                                  return ChoiceChip(
                                    label: Text(_outcomeLabel(o)),
                                    selected: selected,
                                    onSelected: (_) {
                                      setState(() {
                                        _outcome = o;
                                      });
                                    },
                                  );
                                },
                              ).toList(),
                        ),
                        if (packages.isNotEmpty) ...[
                          const SizedBox(height: 16),
                          InkWell(
                            borderRadius: BorderRadius.circular(18),
                            onTap: () => _pickPackage(context, packages),
                            child: InputDecorator(
                              decoration: const InputDecoration(
                                labelText: 'Package sold',
                                border: OutlineInputBorder(),
                              ),
                              child: Row(
                                children: [
                                  Expanded(
                                    child: Text(
                                      _package == null
                                          ? 'Select a package'
                                          : '${_package!.name} · ${formatTzs(_package!.priceTzs)}',
                                    ),
                                  ),
                                  const Icon(Icons.unfold_more),
                                ],
                              ),
                            ),
                          ),
                          if (_package != null)
                            Padding(
                              padding: const EdgeInsets.only(top: 6),
                              child: Text(
                                _package!.detail,
                                style: theme.textTheme.bodySmall?.copyWith(
                                  color: theme.colorScheme.onSurfaceVariant,
                                ),
                              ),
                            ),
                        ],
                        const SizedBox(height: 16),
                        if (_line == 'FWA' || _line == 'SME')
                          TextFormField(
                            controller: _amount,
                            keyboardType: const TextInputType.numberWithOptions(
                              decimal: true,
                            ),
                            decoration: const InputDecoration(
                              labelText: 'Sale amount (TSh)',
                              prefixText: 'TSh ',
                              border: OutlineInputBorder(),
                            ),
                          ),
                        if (estimate != null) ...[
                          const SizedBox(height: 10),
                          Container(
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              color: finMint,
                              borderRadius: BorderRadius.circular(16),
                            ),
                            child: Text(
                              'Estimated commission: ${formatTzs(estimate)}',
                              style: const TextStyle(
                                fontWeight: FontWeight.w800,
                                color: finTealDark,
                              ),
                            ),
                          ),
                        ],
                        if (_line == 'FWA' || _line == 'SME') ...[
                          const SizedBox(height: 16),
                          TextFormField(
                            controller: _serial,
                            textCapitalization: TextCapitalization.characters,
                            autocorrect: false,
                            decoration: const InputDecoration(
                              labelText: 'Device serial / IMEI (optional)',
                              prefixIcon: Icon(Icons.qr_code_scanner_outlined),
                              border: OutlineInputBorder(),
                            ),
                          ),
                        ],
                        const SizedBox(height: 16),
                        TextFormField(
                          controller: _notes,
                          maxLines: 3,
                          decoration: const InputDecoration(
                            labelText: 'Visit notes (optional)',
                            border: OutlineInputBorder(),
                          ),
                        ),
                        const SizedBox(height: 12),
                        if (_photoPaths.isNotEmpty) ...[
                          ClipRRect(
                            borderRadius: BorderRadius.circular(24),
                            child: SizedBox(
                              height: 220,
                              width: double.infinity,
                              child: Stack(
                                fit: StackFit.expand,
                                children: [
                                  Image.file(
                                    File(
                                      _photoPaths[_selectedPhoto.clamp(
                                        0,
                                        _photoPaths.length - 1,
                                      )],
                                    ),
                                    fit: BoxFit.cover,
                                    errorBuilder: (context, error, stack) =>
                                        Container(
                                          color: finMint,
                                          child: const Icon(
                                            Icons.broken_image_outlined,
                                            size: 48,
                                            color: finTeal,
                                          ),
                                        ),
                                  ),
                                  Positioned(
                                    top: 8,
                                    right: 8,
                                    child: IconButton.filledTonal(
                                      tooltip: 'Remove photo',
                                      onPressed: () {
                                        setState(() {
                                          _photoPaths.removeAt(_selectedPhoto);
                                          if (_photoPaths.isEmpty) {
                                            _selectedPhoto = 0;
                                          } else if (_selectedPhoto >=
                                              _photoPaths.length) {
                                            _selectedPhoto =
                                                _photoPaths.length - 1;
                                          }
                                        });
                                      },
                                      icon: const Icon(Icons.delete_outline),
                                    ),
                                  ),
                                  Positioned(
                                    left: 10,
                                    right: 10,
                                    bottom: 10,
                                    child: SingleChildScrollView(
                                      scrollDirection: Axis.horizontal,
                                      child: Row(
                                        children: [
                                          for (
                                            var i = 0;
                                            i < _photoPaths.length;
                                            i++
                                          )
                                            Padding(
                                              padding: const EdgeInsets.only(
                                                right: 8,
                                              ),
                                              child: GestureDetector(
                                                onTap: () => setState(
                                                  () => _selectedPhoto = i,
                                                ),
                                                child: Container(
                                                  decoration: BoxDecoration(
                                                    borderRadius:
                                                        BorderRadius.circular(
                                                          12,
                                                        ),
                                                    border: Border.all(
                                                      color: i == _selectedPhoto
                                                          ? finGold
                                                          : Colors.white,
                                                      width: i == _selectedPhoto
                                                          ? 3
                                                          : 2,
                                                    ),
                                                  ),
                                                  child: ClipRRect(
                                                    borderRadius:
                                                        BorderRadius.circular(
                                                          10,
                                                        ),
                                                    child: Image.file(
                                                      File(_photoPaths[i]),
                                                      width: 56,
                                                      height: 56,
                                                      fit: BoxFit.cover,
                                                      errorBuilder:
                                                          (
                                                            context,
                                                            error,
                                                            stack,
                                                          ) => Container(
                                                            width: 56,
                                                            height: 56,
                                                            color: finMint,
                                                            child: const Icon(
                                                              Icons
                                                                  .broken_image_outlined,
                                                              size: 20,
                                                              color: finTeal,
                                                            ),
                                                          ),
                                                    ),
                                                  ),
                                                ),
                                              ),
                                            ),
                                        ],
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                          const SizedBox(height: 10),
                        ],
                        Row(
                          children: [
                            Expanded(
                              child: OutlinedButton.icon(
                                onPressed: () => _pickPhoto(ImageSource.camera),
                                icon: const Icon(Icons.photo_camera_outlined),
                                label: Text(
                                  _photoPaths.isEmpty
                                      ? 'Add photo (optional)'
                                      : 'Camera',
                                ),
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: OutlinedButton.icon(
                                onPressed: () =>
                                    _pickPhoto(ImageSource.gallery),
                                icon: const Icon(Icons.photo_library_outlined),
                                label: const Text('Gallery'),
                              ),
                            ),
                          ],
                        ),
                        if (_photoPaths.isNotEmpty)
                          Padding(
                            padding: const EdgeInsets.only(top: 6),
                            child: Text(
                              '${_photoPaths.length} photo(s) will upload to MEMA CRM with this visit.',
                              style: theme.textTheme.bodySmall?.copyWith(
                                color: theme.colorScheme.onSurfaceVariant,
                              ),
                            ),
                          ),
                        const SizedBox(height: 20),
                        FilledButton(
                          onPressed: _saving ? null : _submit,
                          style: FilledButton.styleFrom(
                            minimumSize: const Size.fromHeight(52),
                          ),
                          child: _saving
                              ? const SizedBox(
                                  height: 20,
                                  width: 20,
                                  child: CircularProgressIndicator(
                                    color: Colors.white,
                                    strokeWidth: 2,
                                  ),
                                )
                              : const Text('Complete visit & check out'),
                        ),
                        const SizedBox(height: 8),
                        const Text(
                          'Saved on this phone first — syncs to MEMA CRM when you are back online.',
                          textAlign: TextAlign.center,
                          style: TextStyle(fontSize: 12, color: Colors.grey),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
      ),
    );
  }

  String _outcomeLabel(String outcome) {
    return switch (outcome) {
      'SALE' => 'Sale made',
      'FOLLOW_UP' => 'Follow up needed',
      'NOT_INTERESTED' => 'Not interested',
      'NO_COVERAGE' => 'No coverage',
      'DEVICE_UNAVAILABLE' => 'Device unavailable',
      'PRICE_TOO_HIGH' => 'Price too high',
      'QUALIFIED_ACCOUNT' => 'Qualified account',
      'ONBOARDING_COMPLETED' => 'Onboarding completed',
      'DOCUMENTS_PENDING' => 'Documents pending',
      _ => 'Visited',
    };
  }
}

class _SuccessView extends StatelessWidget {
  final bool reducedMotion;
  final bool synced;
  const _SuccessView({
    super.key,
    required this.reducedMotion,
    required this.synced,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final content = Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            color: synced ? finTeal : const Color(0xFFD97706),
            shape: BoxShape.circle,
          ),
          child: Icon(
            synced ? Icons.check : Icons.schedule,
            color: Colors.white,
            size: 34,
          ),
        ),
        const SizedBox(height: 16),
        Text(
          synced ? 'Visit synced' : 'Visit saved',
          style: theme.textTheme.titleLarge?.copyWith(
            fontWeight: FontWeight.w900,
          ),
        ),
        const SizedBox(height: 6),
        Text(
          synced
              ? 'Uploaded to MEMA CRM — your visit is recorded.'
              : 'Saved on this device. It will upload automatically\nwhen you are back online — nothing to do.',
          textAlign: TextAlign.center,
        ),
      ],
    );
    if (reducedMotion) return Center(child: content);
    return Center(
      child: TweenAnimationBuilder<double>(
        tween: Tween(begin: 0.95, end: 1),
        duration: const Duration(milliseconds: 220),
        curve: Curves.easeOutCubic,
        builder: (context, scale, child) => Opacity(
          opacity: scale.clamp(0, 1),
          child: Transform.scale(scale: scale, child: child),
        ),
        child: content,
      ),
    );
  }
}
