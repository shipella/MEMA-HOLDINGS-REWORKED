class AppUser {
  final int id;
  final String email;
  final String name;
  final String role;
  final String? photoUrl;
  const AppUser({
    required this.id,
    required this.email,
    required this.name,
    required this.role,
    this.photoUrl,
  });

  factory AppUser.fromJson(Map<String, dynamic> j) => AppUser(
    id: (j['id'] as num).toInt(),
    email: j['email'] as String? ?? '',
    name: j['name'] as String? ?? '',
    role: j['role'] as String? ?? '',
    photoUrl: j['photoUrl'] as String?,
  );

  Map<String, dynamic> toJson() => {
    'id': id,
    'email': email,
    'name': name,
    'role': role,
    'photoUrl': photoUrl,
  };

  AppUser copyWith({String? photoUrl}) => AppUser(
    id: id,
    email: email,
    name: name,
    role: role,
    photoUrl: photoUrl ?? this.photoUrl,
  );
}

class Outlet {
  final int id;
  final String name;
  final String type;
  final String? phone;
  final String? region;
  final String? city;
  final String? address;
  final double? lat;
  final double? lng;
  final String? merchantCode;
  final String? tillNumber;
  final String? visitedByOtherAgentName;
  final DateTime? visitedByOtherAgentAt;

  const Outlet({
    required this.id,
    required this.name,
    this.type = 'SHOP',
    this.phone,
    this.region,
    this.city,
    this.address,
    this.lat,
    this.lng,
    this.merchantCode,
    this.tillNumber,
    this.visitedByOtherAgentName,
    this.visitedByOtherAgentAt,
  });

  String get locationLabel {
    final parts = <String>[];
    for (final s in [city, region]) {
      if (s != null &&
          s.isNotEmpty &&
          !parts.any((p) => p.toLowerCase() == s.toLowerCase())) {
        parts.add(s);
      }
    }
    return parts.join(' · ');
  }

  String get displayType => switch (type.toUpperCase()) {
    'SHOP' => 'Shop',
    'SME' => 'SME business',
    'LIPA_AGENT' => 'Lipa agent',
    'INSTITUTION' => 'Institution',
    _ => type,
  };

  factory Outlet.fromJson(Map<String, dynamic> j) => Outlet(
    id: (j['id'] as num).toInt(),
    name: j['name'] as String? ?? 'Outlet',
    type: j['type'] as String? ?? 'SHOP',
    phone: j['phone'] as String?,
    region: j['region'] as String?,
    city: j['city'] as String?,
    address: j['address'] as String?,
    lat: (j['lat'] as num?)?.toDouble(),
    lng: (j['lng'] as num?)?.toDouble(),
    merchantCode: j['merchantCode'] as String?,
    tillNumber: j['tillNumber'] as String?,
    visitedByOtherAgentName:
        (j['visitedByOtherAgent'] as Map<String, dynamic>?)?['name'] as String?,
    visitedByOtherAgentAt:
        (j['visitedByOtherAgent'] as Map<String, dynamic>?)?['at'] == null
        ? null
        : DateTime.tryParse(
            (j['visitedByOtherAgent'] as Map<String, dynamic>)['at'].toString(),
          ),
  );

  Map<String, dynamic> toJson() => {
    'id': id,
    'name': name,
    'type': type,
    'phone': phone,
    'region': region,
    'city': city,
    'address': address,
    'lat': lat,
    'lng': lng,
    'merchantCode': merchantCode,
    'tillNumber': tillNumber,
    if (visitedByOtherAgentName != null)
      'visitedByOtherAgent': {
        'name': visitedByOtherAgentName,
        'at': visitedByOtherAgentAt?.toIso8601String(),
      },
  };
}

class VisitRecord {
  final String syncId;
  final int? outletId;
  final String? outletName;
  final DateTime checkInAt;
  final DateTime? checkOutAt;
  final double? lat;
  final double? lng;
  final String outcome;
  final String productLine; // FWA | SME | LIPA | GENERAL
  final String? packageRef;
  final String? packageName;
  final double? saleAmount;
  final String? notes;
  final String? photoPath;
  final List<String> photoPaths;
  final List<String> uploadedPhotoPaths;
  final String? serialNumber;
  final bool synced;

  const VisitRecord({
    required this.syncId,
    this.outletId,
    this.outletName,
    required this.checkInAt,
    this.checkOutAt,
    this.lat,
    this.lng,
    required this.outcome,
    this.productLine = 'GENERAL',
    this.packageRef,
    this.packageName,
    this.saleAmount,
    this.notes,
    this.photoPath,
    this.photoPaths = const [],
    this.uploadedPhotoPaths = const [],
    this.serialNumber,
    this.synced = false,
  });

  bool get isSale => (saleAmount ?? 0) > 0;

  /// All local photo files for this visit (new multi-photo list, with the
  /// legacy single photoPath folded in when present).
  List<String> get allPhotoPaths => [
    ...photoPaths,
    if (photoPath != null && !photoPaths.contains(photoPath)) photoPath!,
  ];

  List<String> get pendingPhotoPaths =>
      allPhotoPaths.where((p) => !uploadedPhotoPaths.contains(p)).toList();

  Map<String, dynamic> toJson() => {
    'syncId': syncId,
    'outletId': outletId,
    'outletName': outletName,
    'checkInAt': checkInAt.toIso8601String(),
    'checkOutAt': checkOutAt?.toIso8601String(),
    'lat': lat,
    'lng': lng,
    'outcome': outcome,
    'productLine': productLine,
    'packageRef': packageRef,
    'packageName': packageName,
    'saleAmount': saleAmount,
    'notes': notes,
    'photoPath': photoPath,
    'photoPaths': photoPaths,
    'uploadedPhotoPaths': uploadedPhotoPaths,
    'serialNumber': serialNumber,
    'synced': synced,
  };

  factory VisitRecord.fromJson(Map<String, dynamic> j) => VisitRecord(
    syncId: j['syncId'] as String,
    outletId: (j['outletId'] as num?)?.toInt(),
    outletName: j['outletName'] as String?,
    checkInAt: DateTime.parse(j['checkInAt'] as String),
    checkOutAt: j['checkOutAt'] == null
        ? null
        : DateTime.tryParse(j['checkOutAt'] as String),
    lat: (j['lat'] as num?)?.toDouble(),
    lng: (j['lng'] as num?)?.toDouble(),
    outcome: j['outcome'] as String? ?? 'VISITED',
    productLine: j['productLine'] as String? ?? 'GENERAL',
    packageRef: j['packageRef'] as String?,
    packageName: j['packageName'] as String?,
    saleAmount: (j['saleAmount'] as num?)?.toDouble(),
    notes: j['notes'] as String?,
    photoPath: j['photoPath'] as String?,
    photoPaths: ((j['photoPaths'] as List?) ?? const [])
        .whereType<String>()
        .toList(),
    uploadedPhotoPaths: ((j['uploadedPhotoPaths'] as List?) ?? const [])
        .whereType<String>()
        .toList(),
    serialNumber: j['serialNumber'] as String?,
    synced: j['synced'] as bool? ?? false,
  );

  VisitRecord copyWith({bool? synced, List<String>? uploadedPhotoPaths}) =>
      VisitRecord(
        syncId: syncId,
        outletId: outletId,
        outletName: outletName,
        checkInAt: checkInAt,
        checkOutAt: checkOutAt,
        lat: lat,
        lng: lng,
        outcome: outcome,
        productLine: productLine,
        packageRef: packageRef,
        packageName: packageName,
        saleAmount: saleAmount,
        notes: notes,
        photoPath: photoPath,
        photoPaths: photoPaths,
        uploadedPhotoPaths: uploadedPhotoPaths ?? this.uploadedPhotoPaths,
        serialNumber: serialNumber,
        synced: synced ?? this.synced,
      );

  /// Payload for POST /api/mobile/visits/batch (server contract).
  /// The device serial/IMEI rides in notes until the server gets a dedicated field.
  Map<String, dynamic> toSyncJson() {
    final serial = serialNumber?.trim();
    final mergedNotes = [
      if (notes != null && notes!.isNotEmpty) notes,
      if (serial != null && serial.isNotEmpty) 'Serial: $serial',
    ].join('\n');
    return {
      'syncId': syncId,
      'outletId': outletId,
      'checkInAt': checkInAt.toUtc().toIso8601String(),
      'checkOutAt': checkOutAt?.toUtc().toIso8601String(),
      'lat': lat,
      'lng': lng,
      'outcome': outcome,
      'productLine': productLine,
      'packageRef': packageRef,
      'packageName': packageName,
      'saleAmount': saleAmount,
      'notes': mergedNotes.isEmpty ? null : mergedNotes,
    };
  }
}

class EarningEntry {
  final int id;
  final String type;
  final String line;
  final double amount;
  final String status;
  final String? note;
  final DateTime? createdAt;
  const EarningEntry({
    required this.id,
    required this.type,
    required this.line,
    required this.amount,
    this.status = 'ESTIMATED',
    this.note,
    this.createdAt,
  });

  factory EarningEntry.fromJson(Map<String, dynamic> j) => EarningEntry(
    id: (j['id'] as num?)?.toInt() ?? 0,
    type: j['type'] as String? ?? '',
    line: j['line'] as String? ?? '',
    amount: (j['amount'] as num?)?.toDouble() ?? 0,
    status: j['status'] as String? ?? 'ESTIMATED',
    note: j['note'] as String?,
    createdAt: j['createdAt'] == null
        ? null
        : DateTime.tryParse(j['createdAt'] as String),
  );
}

class PackageOption {
  final String id;
  final String name;
  final double priceTzs;
  final String detail;
  final String line; // FWA | SME
  const PackageOption({
    required this.id,
    required this.name,
    required this.priceTzs,
    required this.detail,
    required this.line,
  });
}

/// One stop in an AI-generated daily work plan (POST /api/mobile/ai-plan).
class AiPlanStop {
  final String name;
  final String type;
  final String? phone;
  final String? address;
  final double lat;
  final double lng;
  final String suggestedProduct; // FWA | SME | LIPA | GENERAL
  final int relevanceScore; // 0..100
  final String reason;
  final String? placeId;
  final String source; // places | gemini | crm-outlets
  final int? outletId;
  final double? distanceKm;

  const AiPlanStop({
    required this.name,
    required this.type,
    this.phone,
    this.address,
    required this.lat,
    required this.lng,
    this.suggestedProduct = 'GENERAL',
    this.relevanceScore = 50,
    this.reason = '',
    this.placeId,
    this.source = 'crm-outlets',
    this.outletId,
    this.distanceKm,
  });

  factory AiPlanStop.fromJson(Map<String, dynamic> j) => AiPlanStop(
    name: j['name'] as String? ?? 'Prospect',
    type: j['type'] as String? ?? 'SHOP',
    phone: j['phone'] as String?,
    address: j['address'] as String?,
    lat: (j['lat'] as num?)?.toDouble() ?? 0,
    lng: (j['lng'] as num?)?.toDouble() ?? 0,
    suggestedProduct: j['suggestedProduct'] as String? ?? 'GENERAL',
    relevanceScore: (j['relevanceScore'] as num?)?.toInt() ?? 50,
    reason: j['reason'] as String? ?? '',
    placeId: j['placeId'] as String?,
    source: j['source'] as String? ?? 'crm-outlets',
    outletId: (j['outletId'] as num?)?.toInt(),
    distanceKm: (j['distanceKm'] as num?)?.toDouble(),
  );

  Outlet toOutlet() => Outlet(
    id: outletId ?? 0,
    name: name,
    type: switch (suggestedProduct) {
      'LIPA' => 'LIPA_AGENT',
      'SME' => 'SME',
      _ => 'SHOP',
    },
    phone: phone,
    address: address,
    lat: lat,
    lng: lng,
  );
}

class TargetInfo {
  final String category;
  final double target;
  final double achieved;
  const TargetInfo({
    required this.category,
    required this.target,
    required this.achieved,
  });
}
